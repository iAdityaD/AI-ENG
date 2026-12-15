/* Subject tracks (#/learn, #/learn/<subject>/<chapter>), quizzes, practice exercises, notes,
   and spaced-recall flashcards (#/recall/<subject|all>). */
(function () {
  const A = window.ATLAS, esc = A.esc;
  const groups = A.subjectGroups = ["Foundations", "Computing & infrastructure", "Core machine learning", "Building with AI", "Engineering & systems", "Java & Spring"];
  const gi = (g) => { const i = groups.indexOf(g); return i < 0 ? groups.length : i; };
  A.subjects.forEach((s) => { if (!s.group) s.group = "More subjects"; if (!groups.includes(s.group)) groups.push(s.group); });
  const sorted = A.subjects.map((s, i) => [s, i]).sort((a, b) => gi(a[0].group) - gi(b[0].group) || a[1] - b[1]).map((x) => x[0]);
  A.subjects.length = 0; sorted.forEach((s) => A.subjects.push(s));

  const doneCh = () => new Set(A.store.get("chapters", []));
  const known = () => new Set(A.store.get("known", []));
  const chKey = (s, c) => s.id + "/" + c.id;
  const cards = (s) => s.chapters.flatMap((c) => [...(c.recall || []), ...(c.why || [])].map(([q, a], i) => ({ id: `${s.id}/${c.id}/${i}`, q, a, s, c })));
  A.cardsOf = cards;
  const obj = (k) => A.store.get(k, {}) || {};

  A.subjectProgress = function (s) {
    const d = doneCh(); const n = s.chapters.filter((c) => d.has(chKey(s, c))).length;
    return [n, s.chapters.length];
  };

  /* ---------- numbers the coach, curriculum and progress pages read ---------- */
  A.learnStats = {
    chapter(s, c, cache = {}) {
      const key = chKey(s, c), quiz = cache.quiz || obj("quiz"), solved = cache.solved || obj("solved"), d = cache.done || doneCh();
      const qs = c.quiz || [], xs = c.exercises || [];
      let answered = 0, correct = 0;
      qs.forEach((q, i) => { const r = quiz[`${key}/${i}`]; if (r) { answered++; if (r.correct) correct++; } });
      return { key, done: d.has(key), quiz: { total: qs.length, answered, correct }, ex: { total: xs.length, solved: xs.filter((x, i) => solved[`${key}/${i}`]).length } };
    },
    subject(s) {
      const cache = { quiz: obj("quiz"), solved: obj("solved"), done: doneCh() }, k = known();
      const r = { chapters: s.chapters.length, done: 0, quizTotal: 0, quizAnswered: 0, quizCorrect: 0, exTotal: 0, exSolved: 0, cardsTotal: 0, cardsKnown: 0 };
      s.chapters.forEach((c) => {
        const x = this.chapter(s, c, cache);
        if (x.done) r.done++;
        r.quizTotal += x.quiz.total; r.quizAnswered += x.quiz.answered; r.quizCorrect += x.quiz.correct;
        r.exTotal += x.ex.total; r.exSolved += x.ex.solved;
      });
      const cs = cards(s); r.cardsTotal = cs.length; r.cardsKnown = cs.filter((c) => k.has(c.id)).length;
      r.accuracy = r.quizAnswered ? Math.round((r.quizCorrect / r.quizAnswered) * 100) : null;
      return r;
    },
    quizOverall() { const q = Object.values(obj("quiz")); const c = q.filter((r) => r && r.correct).length; return { answered: q.length, correct: c, accuracy: q.length ? Math.round((c / q.length) * 100) : null }; },
    exercises() { const out = []; A.subjects.forEach((s) => s.chapters.forEach((c) => (c.exercises || []).forEach((x, i) => out.push({ s, c, x, i, key: `${chKey(s, c)}/${i}` })))); return out; },
  };

  /* ---------- #/learn ---------- */
  function list() {
    const total = A.subjects.reduce((t, s) => t + s.chapters.length, 0);
    const nCards = A.subjects.reduce((t, s) => t + cards(s).length, 0);
    const d = doneCh();
    let h = `<div class="crumbs">Subjects</div><h1>Subjects: every topic an AI engineer needs</h1>
      <p class="lede">The timeline tells the story. These tracks teach the skills, one subject at a time, from Python and the maths underneath to deep learning, generative AI, agents, Rust, and Java with Spring Boot. Each chapter explains the idea in depth, works an example, shows what happens under the hood and when it breaks, and ends with a quiz, practice and recall questions so you can check you still remember it weeks later.</p>
      <div class="stats"><div class="stat"><div class="n">${A.subjects.length}</div><div class="l">subjects</div></div><div class="stat"><div class="n">${total}</div><div class="l">chapters</div></div><div class="stat"><div class="n">${nCards}</div><div class="l">recall cards</div></div><div class="stat"><div class="n">${d.size}</div><div class="l">chapters you finished</div></div></div>
      <div class="meta-row"><a class="chip acc" href="#/recall/all">Practise recall across every subject →</a><a class="chip" href="#/curriculum">Follow a curriculum</a></div>
      <div class="callout"><span class="label">Suggested order</span>Python → Linear algebra → Calculus → Probability & statistics → Optimization → Machine learning → Deep learning → PyTorch & TensorFlow → NLP & transformers → Generative AI → Agentic AI. Learn Rust in parallel from the Deep learning stage, and MLOps once you ship your first model. For backend work, the Java track runs Core Java → Spring Boot, alongside Databases, Servers & APIs and Cloud. The <a href="#/curriculum">curriculum</a> page turns these orders into week-by-week programmes.</div>`;
    groups.forEach((g) => {
      const ss = A.subjects.filter((s) => s.group === g);
      if (!ss.length) return;
      h += `<h2>${esc(g)}</h2><div class="grid2">`;
      ss.forEach((s) => {
        const [n, t] = A.subjectProgress(s);
        h += `<a class="card subj-card" href="#/learn/${s.id}"><div class="subj-ic">${esc(s.icon || "§")}</div><h3>${esc(s.title)}</h3><div class="small muted">${t} chapters · ${cards(s).length} recall cards</div><p class="small">${s.blurb}</p><div class="bar"><span style="width:${t ? Math.round((n / t) * 100) : 0}%"></span></div><div class="small muted">${n}/${t} done</div></a>`;
      });
      h += `</div>`;
    });
    return h;
  }

  const trim = (s) => String(s).replace(/^\n/, "").replace(/\s+$/, "");
  const preCode = (code, lang) => `<pre class="code"><code>${A.highlight(trim(code), lang || "py")}</code></pre>`;
  const factHtml = (html) => `<aside class="callout fact"><span class="label"><span class="bulb" aria-hidden="true">💡</span> Did you know?</span>${html}</aside>`;

  /* One concept: what it is, an example, why it works, the steps underneath, when it breaks, and notes. */
  function section(x) {
    const b = x.breaks;
    let breaks = "";
    if (b) {
      const lang = b.lang || x.lang || "py";
      breaks = `<div class="breaks"><span class="label">When it does not work</span>${b.t ? `<h4>${esc(b.t)}</h4>` : ""}
        ${b.code ? A.codeBlock({ title: "Does not work", [lang]: b.code }) : ""}
        ${b.error ? `<div class="err-out"><span class="label">Error</span><pre><code>${esc(trim(b.error))}</code></pre></div>` : ""}
        ${b.why ? `<div class="why-fail">${b.why}</div>` : ""}
        ${b.fix ? (b.fixHtml ? `<div class="fix-html"><span class="label">Fix</span>${b.fix}</div>` : `<div class="fix"><span class="label">Fix</span>${A.codeBlock({ title: "Fixed", [lang]: b.fix })}</div>`) : ""}</div>`;
    }
    return `<div class="concept"><h3>${esc(x.t)}</h3>${x.body || ""}
      ${x.syntax ? `<div class="syntax"><span class="label">Syntax</span>${preCode(x.syntax, x.lang)}</div>` : ""}
      ${x.diagram ? `<figure class="diagram">${x.diagram}${x.caption ? `<figcaption>${x.caption}</figcaption>` : ""}</figure>` : ""}
      ${x.code ? A.codeBlock(typeof x.code === "string" ? { title: "Example", py: x.code } : x.code) : ""}
      ${x.output ? `<div class="output"><span class="label">Output</span><pre><code>${esc(trim(x.output))}</code></pre></div>` : ""}
      ${x.works ? `<div class="callout works"><span class="label">Why it works</span>${x.works}</div>` : ""}
      ${x.steps && x.steps.length ? `<div class="steps"><span class="label">Under the hood, step by step</span><ol class="step-list">${x.steps.map((st) => `<li>${st}</li>`).join("")}</ol></div>` : ""}
      ${breaks}
      ${x.tip ? `<div class="callout"><span class="label">Remember</span>${x.tip}</div>` : ""}
      ${x.warn ? `<div class="callout break"><span class="label">Watch out</span>${x.warn}</div>` : ""}
      ${x.fact ? factHtml(x.fact) : ""}</div>`;
  }

  /* Sections with the chapter's extra "Did you know?" facts spread through the middle. */
  function sectionsWithFacts(s, c) {
    const secs = (c.sections || []).map(section), facts = A.facts[chKey(s, c)] || [];
    if (!facts.length) return { before: "", body: secs.join("") };
    if (!secs.length) return { before: facts.map(factHtml).join(""), body: "" };
    const at = facts.map((f, j) => Math.max(1, Math.min(secs.length, Math.round(((j + 1) * secs.length) / (facts.length + 1)))));
    let out = "";
    secs.forEach((h, i) => { out += h; facts.forEach((f, j) => { if (at[j] === i + 1) out += factHtml(f); }); });
    return { before: "", body: out };
  }

  /* ---------- quiz ---------- */
  const LETTERS = "ABCDEFGHIJ";
  const scoreText = (q) => q.answered ? `Score: ${q.correct} of ${q.total}${q.answered < q.total ? ` (${q.total - q.answered} to go)` : ""}` : `${q.total} question${q.total === 1 ? "" : "s"}`;
  const explainHtml = (q, choice) => `<p><b>${choice === q.answer ? "Correct." : `Not quite. The answer is ${LETTERS[q.answer]}.`}</b></p>${q.explain ? `<div>${q.explain}</div>` : ""}`;
  function quizHtml(s, c) {
    const qs = c.quiz || []; if (!qs.length) return "";
    const key = chKey(s, c), store = obj("quiz");
    const st = A.learnStats.chapter(s, c);
    let h = `<div class="quiz" data-quiz="${key}"><div class="quiz-head"><h4>Check your understanding</h4><span class="quiz-score" aria-live="polite">${scoreText(st.quiz)}</span></div>`;
    qs.forEach((q, i) => {
      const r = store[`${key}/${i}`];
      h += `<div class="qz ${r ? (r.correct ? "right" : "wrong") : ""}" data-i="${i}"><div class="qz-q"><span class="qz-n">${i + 1}</span><div>${q.q}</div></div>
        ${q.code ? preCode(q.code, q.lang) : ""}
        <div class="qz-choices" role="group" aria-label="Answers for question ${i + 1}">${(q.choices || []).map((ch, j) => {
          let cls = "";
          if (r) { if (j === q.answer) cls = "is-right"; else if (j === r.choice) cls = "is-wrong"; }
          return `<button type="button" class="qz-c ${cls}" data-qz="${i}" data-choice="${j}" ${r ? "disabled" : ""}><span class="qz-letter">${LETTERS[j]}</span><span class="qz-t">${esc(ch)}</span></button>`;
        }).join("")}</div>
        <div class="qz-explain" ${r ? "" : "hidden"}>${r ? explainHtml(q, r.choice) : ""}</div></div>`;
    });
    h += `<div class="quiz-foot"><button type="button" class="btn ghost" data-qz-retry>Retry the quiz</button><span class="small muted">Correct first answers earn 10 XP each.</span></div></div>`;
    return h;
  }

  /* ---------- practice exercises ---------- */
  function exercisesHtml(s, c) {
    const xs = c.exercises || []; if (!xs.length) return "";
    const key = chKey(s, c), att = obj("attempts"), solved = obj("solved");
    return `<div class="practice"><h4>Practice</h4><p class="small muted">Write the code, press <b>Run</b> to try it, then <b>Check</b> to run the automatic tests. Your attempt is saved in this browser. Shortcut: Ctrl or Cmd + Enter runs the code.</p>` + xs.map((x, i) => {
      const k = `${key}/${i}`, done = !!solved[k], code = att[k] != null ? att[k] : trim(x.starter || "");
      return `<div class="exercise ${done ? "solved" : ""}" data-ex="${k}"><div class="ex-head"><span class="label">Exercise ${i + 1}</span><h5>${esc(x.t)}</h5><span class="ex-badge" ${done ? "" : "hidden"}>✓ Solved</span></div>
        <div class="ex-prompt">${x.prompt}</div>
        ${A.play.editorHtml(code, `data-ex-code="${k}" aria-label="Your code for ${esc(x.t)}" rows="${Math.min(30, Math.max(5, code.split("\n").length + 1))}"`)}
        <div class="ex-btns"><button type="button" class="btn js-run" data-ex-act="run">▶ Run</button><button type="button" class="btn" data-ex-act="check">Check</button>${x.hint ? `<button type="button" class="btn ghost" data-ex-act="hint" aria-expanded="false">Hint</button>` : ""}<button type="button" class="btn ghost" data-ex-act="solution" aria-expanded="false">Show solution</button><button type="button" class="btn ghost" data-ex-act="reset">Reset</button></div>
        <div class="ex-result" aria-live="polite">${done ? `<span class="ok-text">You solved this on ${esc(solved[k])}.</span>` : ""}</div>
        ${x.hint ? `<div class="callout ex-hint" hidden><span class="label">Hint</span>${x.hint}</div>` : ""}
        <div class="ex-solution" hidden></div></div>`;
    }).join("") + `</div>`;
  }
  const findEx = (k) => { const [sid, cid, i] = k.split("/"); const s = A.subj(sid); const c = s && s.chapters.find((x) => x.id === cid); return c && c.exercises && c.exercises[+i] ? { s, c, x: c.exercises[+i], i: +i } : null; };

  function notesHtml(s, c) {
    const key = chKey(s, c), note = obj("notes")[key] || "", id = "note-" + key.replace(/[^\w-]/g, "_");
    return `<details class="notes" ${note ? "open" : ""}><summary>My notes${note ? "" : " (saved in this browser)"}</summary><label class="sr-only" for="${id}">My notes for ${esc(c.title)}</label><textarea id="${id}" class="note-ta" data-note="${esc(key)}" rows="5" placeholder="Write what you learned in your own words. Explaining it is the fastest way to remember it.">${esc(note)}</textarea><div class="small muted note-status" aria-live="polite"></div></details>`;
  }

  const tocBadges = (s, c) => {
    const st = A.learnStats.chapter(s, c);
    return (st.quiz.total ? `<span class="toc-b ${st.quiz.answered === st.quiz.total ? (st.quiz.correct === st.quiz.total ? "good" : "") : "dim"}" title="Quiz: ${st.quiz.correct} of ${st.quiz.total} correct">Q ${st.quiz.correct}/${st.quiz.total}</span>` : "")
      + (st.ex.total ? `<span class="toc-b ${st.ex.solved === st.ex.total ? "good" : "dim"}" title="Exercises: ${st.ex.solved} of ${st.ex.total} solved">Ex ${st.ex.solved}/${st.ex.total}</span>` : "");
  };
  function refreshToc(s, c) { const a = document.querySelector(`.toc a[href="#/learn/${chKey(s, c)}"]`); if (!a) return; a.querySelectorAll(".toc-b").forEach((b) => b.remove()); a.insertAdjacentHTML("beforeend", tocBadges(s, c)); }

  /* ---------- #/learn/<id> ---------- */
  function subject(s) {
    const d = doneCh(), dates = obj("chapterDates");
    const [n, t] = A.subjectProgress(s);
    const i = A.subjects.indexOf(s), prev = A.subjects[i - 1], next = A.subjects[i + 1];
    let h = `<div class="crumbs"><a href="#/learn">Subjects</a> › ${esc(s.group)}</div><h1>${esc(s.title)}</h1>
      <p class="lede">${s.blurb}</p>
      ${s.whyLearn ? `<div class="callout"><span class="label">Why an AI engineer needs this</span>${s.whyLearn}</div>` : ""}
      ${s.outcomes ? `<h3>By the end you can</h3><ul class="outcomes">${s.outcomes.map((o) => `<li>${o}</li>`).join("")}</ul>` : ""}
      <div class="meta-row"><span class="chip">${n}/${t} chapters done</span><a class="chip acc" href="#/recall/${s.id}">Flashcards for ${esc(s.title)} →</a>${s.cheats ? `<a class="chip" href="#/learn/${s.id}/cheatsheet">Cheat sheet</a>` : ""}</div>
      <nav class="toc" aria-label="Chapters">${s.chapters.map((c, k) => `<a href="#/learn/${s.id}/${c.id}" class="${d.has(chKey(s, c)) ? "done" : ""}"><span>${k + 1}</span>${esc(c.title)}${tocBadges(s, c)}</a>`).join("")}</nav>`;
    s.chapters.forEach((c, k) => {
      const key = chKey(s, c), isDone = d.has(key);
      const secs = sectionsWithFacts(s, c);
      h += `<section class="chapter" id="c-${c.id}"><div class="ch-num">Chapter ${k + 1}</div><h2>${esc(c.title)}</h2>${c.lead ? `<p class="lede small-lede">${c.lead}</p>` : ""}
        ${c.body || ""}${secs.before}
        ${(c.diagrams || []).map((dg) => `<figure class="diagram">${dg.svg}<figcaption>${dg.caption || ""}</figcaption></figure>`).join("")}
        ${secs.body}
        ${[].concat(c.code || []).map((cb) => `${cb.intro ? `<h4>${esc(cb.title)}</h4><p>${cb.intro}</p>` : ""}${A.codeBlock(cb)}`).join("")}
        ${c.scenario ? `<div class="scenario"><span class="label">Example scenario</span>${c.scenario}</div>` : ""}
        ${c.pitfalls ? `<div class="callout break"><span class="label">Common mistakes</span><ul>${c.pitfalls.map((p) => `<li>${p}</li>`).join("")}</ul></div>` : ""}
        ${c.why && c.why.length ? `<h4>Why?</h4>${c.why.map(([q, a]) => `<details class="why"><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")}` : ""}
        ${c.recall && c.recall.length ? `<h4>Test yourself</h4><div class="recall">${c.recall.map(([q, a]) => `<details><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")}</div>` : ""}
        ${quizHtml(s, c)}
        ${exercisesHtml(s, c)}
        ${c.next ? `<p class="small muted">Go deeper in the timeline: ${c.next.map((id) => { const m = A.byId(id); return m ? `<a href="#/m/${id}">${esc(m.title)}</a>` : ""; }).join(" · ")}</p>` : ""}
        ${notesHtml(s, c)}
        <div class="ch-foot"><button type="button" class="done-btn ch-done ${isDone ? "on" : ""}" data-ch="${key}" aria-pressed="${isDone}">${isDone ? "✓ Chapter done" : "Mark chapter done"}</button><span class="small muted ch-date">${isDone && dates[key] ? `Finished on ${esc(dates[key])}` : ""}</span></div></section>`;
    });
    if (s.cheats) h += `<section class="chapter" id="c-cheatsheet"><div class="ch-num">Recollect</div><h2>Cheat sheet</h2><p class="muted small">Everything in this subject on one screen. Cover the right column and say it out loud.</p><div class="table-wrap"><table class="cheat"><tbody>${s.cheats.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div></section>`;
    if (s.projects) h += `<h2>Practice projects</h2><div class="grid2">${s.projects.map((p) => `<div class="card"><h4>${p[0]}</h4><div class="small">${p[1]}</div></div>`).join("")}</div>`;
    if (s.resources) h += `<h2>Best resources</h2><ul>${s.resources.map((r) => `<li><a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])} ↗</a>${r[2] ? ` <span class="muted small">${r[2]}</span>` : ""}</li>`).join("")}</ul>`;
    h += `<div class="nav-foot">${prev ? `<a href="#/learn/${prev.id}"><small>← Previous subject</small>${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="next" href="#/learn/${next.id}"><small>Next subject →</small>${esc(next.title)}</a>` : `<a class="next" href="#/recall/all"><small>Next →</small>Recall everything</a>`}</div>`;
    return h;
  }

  A.page("learn", {
    render(arg) { const s = arg && A.subj(arg); document.title = (s ? s.title : "Subjects") + " · AI Engineer Atlas"; return s ? subject(s) : list(); },
    mount(root, arg, sub) {
      if (A.play) root.querySelectorAll("textarea.code-editor").forEach(A.play.autosize);
      if (sub) { const el = document.getElementById("c-" + sub); if (el) setTimeout(() => el.scrollIntoView(), 0); }
    },
    index: [],
  });

  /* ---------- #/recall ---------- */
  let deck = [], pos = 0, shown = false, scope = "all";
  function build(sc) {
    scope = sc;
    const ss = sc === "all" ? A.subjects : [A.subj(sc)].filter(Boolean);
    const k = known();
    const all = ss.flatMap(cards);
    const fresh = all.filter((c) => !k.has(c.id)), old = all.filter((c) => k.has(c.id));
    const shuf = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    deck = [...shuf(fresh), ...shuf(old)]; pos = 0; shown = false;
  }
  function cardHtml() {
    const k = known();
    const total = deck.length, nk = deck.filter((c) => k.has(c.id)).length;
    if (!total) return `<p>No cards here yet.</p>`;
    if (pos >= total) return `<div class="flash"><h3>Round finished</h3><p>You know ${nk} of ${total} cards. Cards you marked "review again" come first next round.</p><button class="btn" data-fc="restart">Start a new round</button></div>`;
    const c = deck[pos];
    return `<div class="fc-meta small muted">Card ${pos + 1} of ${total} · ${nk} known · <a href="#/learn/${c.s.id}/${c.c.id}">${esc(c.s.title)} › ${esc(c.c.title)}</a></div>
      <div class="flash"><div class="q">${c.q}</div>${shown ? `<div class="a">${c.a}</div><div class="fc-btns"><button class="btn ghost" data-fc="again">Review again</button><button class="btn" data-fc="knew">I knew it</button></div>` : `<div class="fc-btns"><button class="btn" data-fc="show">Show answer (space)</button></div>`}</div>
      <div class="bar"><span style="width:${Math.round((pos / total) * 100)}%"></span></div>`;
  }
  A.page("recall", {
    render(arg) {
      document.title = "Recall · AI Engineer Atlas";
      build(arg && (arg === "all" || A.subj(arg)) ? arg : "all");
      return `<div class="crumbs"><a href="#/learn">Subjects</a> › Recall</div><h1>Recall practice</h1>
        <p class="lede">Reading feels like learning; recalling is learning. Say your answer out loud before you reveal it, then be honest. Cards you know are saved in this browser and move to the back of the deck. Each card you answer earns 2 XP.</p>
        <div class="tl-filters"><a href="#/recall/all" class="${scope === "all" ? "active" : ""}">All subjects</a>${A.subjects.map((s) => `<a href="#/recall/${s.id}" class="${scope === s.id ? "active" : ""}">${esc(s.title)}</a>`).join("")}</div>
        <div id="fc">${cardHtml()}</div>
        <p class="small muted"><button class="linkbtn" data-fc="reset">Reset what I know for ${scope === "all" ? "all subjects" : esc(A.subj(scope).title)}</button></p>`;
    },
    mount() {},
  });
  function fc(action) {
    const k = known();
    if (action === "show") shown = true;
    else if (action === "knew" || action === "again") {
      const c = deck[pos]; if (!c) return;
      action === "knew" ? k.add(c.id) : k.delete(c.id); A.store.set("known", [...k]); pos++; shown = false;
      A.track("card", 1, { label: "Recall cards: " + (scope === "all" ? "all subjects" : A.subj(scope).title), href: "#/recall/" + scope });
    }
    else if (action === "restart") build(scope);
    else if (action === "reset") { deck.forEach((c) => k.delete(c.id)); A.store.set("known", [...k]); build(scope); }
    const el = document.getElementById("fc"); if (el) el.innerHTML = cardHtml();
  }

  /* ---------- delegated events: flashcards, chapter done, quiz, exercises, notes ---------- */
  const today = () => A.dayKey();
  const chapterOf = (key) => { const [sid, cid] = key.split("/"); const s = A.subj(sid); const c = s && s.chapters.find((x) => x.id === cid); return c ? { s, c } : null; };
  function answer(btn) {
    const box = btn.closest(".quiz"), key = box.dataset.quiz, f = chapterOf(key); if (!f) return;
    const { s, c } = f;
    const i = +btn.dataset.qz, j = +btn.dataset.choice, q = c.quiz[i], qk = `${key}/${i}`;
    const store = obj("quiz"); if (store[qk]) return;
    const correct = j === q.answer;
    store[qk] = { choice: j, correct, date: today() }; A.store.set("quiz", store);
    const seen = obj("quizSeen");
    if (!(qk in seen)) { seen[qk] = correct; A.store.set("quizSeen", seen); if (correct) A.track("quiz", 1, { label: `Quiz: ${c.title}`, href: `#/learn/${key}` }); }
    const qz = btn.closest(".qz");
    qz.classList.add(correct ? "right" : "wrong");
    qz.querySelectorAll(".qz-c").forEach((b) => { const bj = +b.dataset.choice; b.disabled = true; if (bj === q.answer) b.classList.add("is-right"); else if (bj === j) b.classList.add("is-wrong"); });
    const ex = qz.querySelector(".qz-explain"); ex.innerHTML = explainHtml(q, j); ex.hidden = false; ex.setAttribute("tabindex", "-1"); ex.focus({ preventScroll: true });
    box.querySelector(".quiz-score").textContent = scoreText(A.learnStats.chapter(s, c).quiz);
    refreshToc(s, c);
  }
  function retry(btn) {
    const box = btn.closest(".quiz"), key = box.dataset.quiz, f = chapterOf(key); if (!f) return;
    const store = obj("quiz"); Object.keys(store).forEach((k) => { if (k.startsWith(key + "/")) delete store[k]; }); A.store.set("quiz", store);
    box.outerHTML = quizHtml(f.s, f.c);
    refreshToc(f.s, f.c);
    const nb = document.querySelector(`.quiz[data-quiz="${key}"] .qz-c`); if (nb) nb.focus();
  }
  async function exercise(btn) {
    const box = btn.closest(".exercise"), k = box.dataset.ex, f = findEx(k); if (!f) return;
    const act = btn.dataset.exAct, ta = box.querySelector("textarea.code-editor"), res = box.querySelector(".ex-result");
    if (act === "hint") { const h = box.querySelector(".ex-hint"); h.hidden = !h.hidden; btn.setAttribute("aria-expanded", String(!h.hidden)); return; }
    if (act === "solution") {
      const sol = box.querySelector(".ex-solution");
      if (sol.hidden && !sol.innerHTML) sol.innerHTML = `<p class="small muted">Try it yourself first: you learn far more from a failed attempt than from reading an answer.</p>${A.codeBlock({ title: "Solution", py: f.x.solution })}`;
      sol.hidden = !sol.hidden; btn.setAttribute("aria-expanded", String(!sol.hidden)); btn.textContent = sol.hidden ? "Show solution" : "Hide solution";
      return;
    }
    if (act === "reset") {
      ta.value = trim(f.x.starter || ""); A.play.autosize(ta);
      const att = obj("attempts"); delete att[k]; A.store.set("attempts", att);
      res.innerHTML = box.classList.contains("solved") ? `<span class="ok-text">Starter code restored. This exercise stays marked as solved.</span>` : "Starter code restored.";
      return;
    }
    if (act === "run" || act === "check") {
      const att = obj("attempts"); att[k] = ta.value; A.store.set("attempts", att);
      const btns = box.querySelectorAll(".ex-btns button"); btns.forEach((b) => (b.disabled = true));
      const panel = A.play.panelAfter(box.querySelector(".ex-btns"), "ex-" + k);
      res.textContent = act === "check" ? "Checking…" : "";
      try {
        const r = await A.play.run(ta.value, panel, { tests: act === "check" ? f.x.tests : undefined, label: `Practice: ${f.x.t}`, href: `#/learn/${f.s.id}/${f.c.id}` });
        if (act === "check") {
          if (r.ok && r.testsPassed) {
            const solved = obj("solved"), first = !solved[k];
            if (first) { solved[k] = today(); A.store.set("solved", solved); A.track("exercise", 1, { label: `Solved: ${f.x.t}`, href: `#/learn/${f.s.id}/${f.c.id}` }); }
            box.classList.add("solved"); box.querySelector(".ex-badge").hidden = false;
            res.innerHTML = `<span class="ok-text">✓ All checks passed. ${first ? "Nice work, that is +30 XP." : "Still solved."}</span>`;
            refreshToc(f.s, f.c);
          } else res.innerHTML = `<span class="bad-text">Not yet. ${esc(r.summary || "The code stopped with an error.")}</span> <span class="small muted">Read the output below, change one thing, and check again.</span>`;
        }
      } finally { btns.forEach((b) => (b.disabled = false)); }
    }
  }
  function toggleDone(ch) {
    const d = doneCh(), key = ch.dataset.ch, dates = obj("chapterDates"), f = chapterOf(key);
    if (d.has(key)) { d.delete(key); delete dates[key]; }
    else { d.add(key); dates[key] = today(); A.track("chapter", 1, { label: f ? `Finished ${f.c.title}` : "Finished a chapter", href: `#/learn/${key}` }); }
    A.store.set("chapters", [...d]); A.store.set("chapterDates", dates);
    const on = d.has(key);
    ch.classList.toggle("on", on); ch.setAttribute("aria-pressed", String(on)); ch.textContent = on ? "✓ Chapter done" : "Mark chapter done";
    const dt = ch.parentElement.querySelector(".ch-date"); if (dt) dt.textContent = on ? `Finished on ${dates[key]}. +50 XP` : "";
    const link = document.querySelector(`.toc a[href="#/learn/${key}"]`); if (link) link.classList.toggle("done", on);
    document.dispatchEvent(new CustomEvent("atlas:progress"));
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fc]"); if (b) { fc(b.dataset.fc); return; }
    const ch = e.target.closest("button.ch-done"); if (ch) { toggleDone(ch); return; }
    const qc = e.target.closest("button.qz-c"); if (qc) { answer(qc); return; }
    const qr = e.target.closest("[data-qz-retry]"); if (qr) { retry(qr); return; }
    const ex = e.target.closest("[data-ex-act]"); if (ex) { exercise(ex); return; }
  });
  const timers = {};
  document.addEventListener("input", (e) => {
    const t = e.target;
    if (t.matches && t.matches("textarea[data-note]")) {
      const key = t.dataset.note, st = t.parentElement.querySelector(".note-status");
      clearTimeout(timers[key]); if (st) st.textContent = "Saving…";
      timers[key] = setTimeout(() => { const n = obj("notes"); if (t.value.trim()) n[key] = t.value; else delete n[key]; A.store.set("notes", n); if (st) st.textContent = "Saved."; }, 400);
    } else if (t.matches && t.matches("textarea[data-ex-code]")) {
      const k = t.dataset.exCode;
      clearTimeout(timers[k]); timers[k] = setTimeout(() => { const att = obj("attempts"); att[k] = t.value; A.store.set("attempts", att); }, 400);
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("fc") || e.target.matches("input,textarea,select")) return;
    if (e.key === " ") { if (e.target.matches("button,a")) return; e.preventDefault(); if (!shown) fc("show"); }
    else if (shown && (e.key === "ArrowRight" || e.key === "k")) fc("knew");
    else if (shown && (e.key === "ArrowLeft" || e.key === "a")) fc("again");
  });

  /* search entries for every chapter */
  const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  A.subjects.forEach((s) => s.chapters.forEach((c) => A.pages.learn.index.push({ t: c.title, s: `${s.title} · chapter`, href: `#/learn/${s.id}/${c.id}`, body: strip((c.lead || "") + " " + (c.body || "") + " " + (c.sections || []).map((x) => x.t).join(" ")).slice(0, 4000) })));
})();
