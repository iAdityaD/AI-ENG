/* Subjects and the step-by-step lesson player.

   The learning hierarchy is   programme › term › subject › chapter › step.
   A chapter is never shown as one long page. It is split into short steps that the learner moves
   through one screen at a time:

     #/learn                         every subject, grouped
     #/learn/<subject>               the subject: chapter list, about, cheat sheet, projects, resources
     #/learn/<subject>/<chapter>     the chapter overview: what is inside and where you stopped
     #/learn/<subject>/<chapter>/<step>
                                     one step: an introduction, one concept (itself split into short
                                     parts: the idea, an example, why it works, under the hood, when it
                                     breaks), a code walkthrough, "put it to work", the quiz (one
                                     question at a time), one practice exercise, "explain it back",
                                     and the wrap-up where the chapter is marked done.

   Progress is kept per step ("seen"), per chapter ("chapters", unchanged) and the place you stopped
   ("modPos" per chapter, "pos" per subject), so every page can offer "continue where you left off".
   Also here: quizzes, practice exercises, notes and spaced-recall flashcards (#/recall/<subject|all>). */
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
  const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/&[a-z#0-9]+;/gi, " ").replace(/\s+/g, " ").trim();
  const plural = (n, w, ws) => `${n} ${n === 1 ? w : ws || w + "s"}`;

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

  /* =====================================================================================
     Lesson structure: how a chapter is cut into steps
     ===================================================================================== */
  const trim = (s) => String(s).replace(/^\n/, "").replace(/\s+$/, "");
  const preCode = (code, lang) => `<pre class="code"><code>${A.highlight(trim(code), lang || "py")}</code></pre>`;
  const factHtml = (html) => `<aside class="callout fact"><span class="label"><span class="bulb" aria-hidden="true">💡</span> Did you know?</span>${html}</aside>`;

  /* A long chapter introduction (older chapters have no concept list) is cut at paragraph
     boundaries into screens of roughly 900 characters. A paragraph that opens with a short bold
     phrase ("<p><b>Notebooks vs scripts.</b> …") gives its screen a title. */
  function splitBody(html) {
    const total = strip(html).length;
    if (total < 1100 || typeof document === "undefined") return [{ title: "The core idea", html }];
    const t = document.createElement("template"); t.innerHTML = html;
    const blocks = [...t.content.childNodes].map((n) => (n.nodeType === 1 ? n.outerHTML : n.nodeType === 3 ? n.textContent : "")).filter((h) => h.trim());
    const n = Math.min(3, Math.ceil(total / 900)), target = total / n, chunks = [];
    let cur = [], len = 0;
    blocks.forEach((b) => {
      const l = strip(b).length;
      if (cur.length && len + l / 2 > target && chunks.length < n - 1) { chunks.push(cur); cur = []; len = 0; }
      cur.push(b); len += l;
    });
    if (cur.length) chunks.push(cur);
    const names = ["The core idea", "Going deeper", "The details"];
    return chunks.map((bs, i) => {
      const m = /^\s*<p>\s*<(?:b|strong)>([^<]{3,60}?)[.:]?\s*<\/(?:b|strong)>/i.exec(bs[0]);
      return { title: i && m ? m[1].trim() : names[i] || "Going deeper", html: bs.join("\n") };
    });
  }

  const stepCache = new Map();
  /* Every step has an id that is stable in the URL: start, intro1.., picture, k1.. (concepts),
     code1.., apply, quiz, ex1.., review, finish. */
  function buildSteps(s, c) {
    const key = chKey(s, c), secs = c.sections || [], steps = [{ id: "start", kind: "start", title: "Overview" }], content = [];
    const push = (st, isContent) => { steps.push(st); if (isContent) content.push(st); return st; };
    if (c.body && (!secs.length || strip(c.body).length > 450)) {
      const parts = secs.length ? [{ title: "Introduction", html: c.body }] : splitBody(c.body);
      parts.forEach((p, i) => push({ id: "intro" + (i + 1), kind: "intro", title: p.title, html: p.html }, true));
    }
    if ((c.diagrams || []).length) {
      const first = steps.find((x) => x.kind === "intro");
      if (first) first.diagrams = c.diagrams; else push({ id: "picture", kind: "intro", title: "The big picture", html: "", diagrams: c.diagrams }, true);
    }
    secs.forEach((x, i) => push({ id: "k" + (i + 1), kind: "concept", title: x.t, sec: x, n: i + 1, of: secs.length }, true));
    [].concat(c.code || []).forEach((cb, i) => push({ id: "code" + (i + 1), kind: "code", title: cb.title || "See it in code", cb }, true));
    if (c.scenario || (c.pitfalls || []).length) push({ id: "apply", kind: "apply", title: c.scenario ? "Put it to work" : "Common mistakes" });
    if ((c.quiz || []).length) push({ id: "quiz", kind: "quiz", title: "Check your understanding" });
    (c.exercises || []).forEach((x, i) => push({ id: "ex" + (i + 1), kind: "exercise", title: x.t, i, n: i + 1, of: c.exercises.length }));
    if ((c.why || []).length || (c.recall || []).length) push({ id: "review", kind: "review", title: "Explain it back" });
    const fin = push({ id: "finish", kind: "finish", title: "Wrap up" });
    /* "Did you know?" facts registered for the chapter are spread evenly through the content steps. */
    const facts = A.facts[key] || [];
    if (facts.length) {
      if (!content.length) fin.facts = facts.slice();
      else facts.forEach((f, j) => { const at = Math.max(0, Math.min(content.length - 1, Math.round(((j + 1) * content.length) / (facts.length + 1)) - 1)); (content[at].facts = content[at].facts || []).push(f); });
    }
    return steps;
  }

  const L = (A.lesson = {
    steps(s, c) { const k = chKey(s, c); if (!stepCache.has(k)) stepCache.set(k, buildSteps(s, c)); return stepCache.get(k); },
    href(s, c, stepId) { return `#/learn/${s.id}/${c.id}` + (stepId && stepId !== "start" ? "/" + stepId : ""); },
    find(sid, cid) { const s = A.subj(sid); const c = s && s.chapters.find((x) => x.id === cid); return c ? { s, c } : null; },
    cache() { return { seen: obj("seen"), quiz: obj("quiz"), solved: obj("solved"), done: doneCh() }; },
    stepDone(s, c, st, cache = L.cache()) {
      const key = chKey(s, c);
      if (st.kind === "start") return false;
      if (st.kind === "quiz") return (c.quiz || []).every((q, i) => cache.quiz[`${key}/${i}`]);
      if (st.kind === "exercise") return !!cache.solved[`${key}/${st.i}`];
      if (st.kind === "finish") return cache.done.has(key);
      return !!cache.seen[`${key}/${st.id}`];
    },
    /* Steps done out of the steps that count (the overview does not). A chapter marked done counts as 100%. */
    progress(s, c, cache = L.cache()) {
      const steps = L.steps(s, c).filter((x) => x.kind !== "start");
      const n = steps.filter((x) => L.stepDone(s, c, x, cache)).length, done = cache.done.has(chKey(s, c));
      return { done: n, total: steps.length, pct: done ? 100 : steps.length ? Math.round((n / steps.length) * 100) : 0, finished: done, started: done || n > 0 || !!obj("modPos")[chKey(s, c)] };
    },
    /* The step to open when the learner comes back to a chapter. */
    resume(s, c) {
      const steps = L.steps(s, c), at = obj("modPos")[chKey(s, c)];
      if (at && at !== "start" && steps.some((x) => x.id === at)) return at;
      const cache = L.cache(), open = steps.find((x) => x.kind !== "start" && x.kind !== "finish" && !L.stepDone(s, c, x, cache));
      return open ? open.id : steps.length > 1 ? steps[1].id : "start";
    },
    /* Where to continue a subject: the chapter opened last, unless it is finished, then the next unfinished one. */
    subjectResume(s) {
      const d = doneCh(), last = obj("pos")[s.id];
      let c = last && s.chapters.find((x) => x.id === last);
      if (!c || d.has(chKey(s, c))) c = s.chapters.find((x) => !d.has(chKey(s, x))) || null;
      if (!c) return null;
      const started = !!obj("modPos")[chKey(s, c)];
      return { s, c, step: started ? L.resume(s, c) : "start", started, href: started ? L.href(s, c, L.resume(s, c)) : L.href(s, c) };
    },
    /* Human description of a lesson link, for "Continue" cards. */
    describe(href) {
      const m = /^#\/learn\/([^/]+)(?:\/([^/]+))?(?:\/([^/]+))?$/.exec(String(href || ""));
      if (!m) return null;
      const s = A.subj(m[1]); if (!s) return null;
      const c = m[2] && s.chapters.find((x) => x.id === m[2]);
      if (!c) return { s, href, title: s.title, sub: "Subject overview" };
      const steps = L.steps(s, c), st = steps.find((x) => x.id === (m[3] || "start")) || steps[0], i = steps.indexOf(st);
      return { s, c, st, href, title: c.title, sub: `${s.title} · chapter ${s.chapters.indexOf(c) + 1} · ${st.kind === "start" ? "overview" : `step ${i} of ${steps.length - 1}: ${strip(st.title)}`}`, progress: L.progress(s, c) };
    },
  });

  /* =====================================================================================
     Rendering pieces
     ===================================================================================== */
  const KIND_IC = { start: "◎", intro: "¶", concept: "◆", code: "</>", apply: "⚙", quiz: "?", exercise: "⌨", review: "↻", finish: "✓" };
  const kindLabel = (st, steps) => {
    if (st.kind === "concept") return `Concept ${st.n} of ${st.of}`;
    if (st.kind === "exercise") return `Practice ${st.n} of ${st.of}`;
    if (st.kind === "intro") { const intros = steps.filter((x) => x.kind === "intro"); return intros.length > 1 ? `Introduction ${intros.indexOf(st) + 1} of ${intros.length}` : "Introduction"; }
    return { code: "In code", apply: "Apply it", quiz: "Quiz", review: "Recall", finish: "Wrap up", start: "Overview" }[st.kind] || "";
  };

  /* part: "all", or "problem" (the broken code, the error and why) and "fix" when a long example is split in two. */
  function breaksHtml(x, part = "all") {
    const b = x.breaks; if (!b) return "";
    const lang = b.lang || x.lang || "py";
    const fix = b.fix ? (b.fixHtml ? `<div class="fix-html"><span class="label">Fix</span>${b.fix}</div>` : `<div class="fix"><span class="label">Fix</span>${A.codeBlock({ title: "Fixed", [lang]: b.fix })}</div>`) : "";
    if (part === "fix") return `<div class="breaks is-fix"><span class="label">The fix</span>${b.t ? `<h4>${esc(b.t)}</h4>` : ""}${fix}</div>`;
    return `<div class="breaks"><span class="label">When it does not work</span>${b.t ? `<h4>${esc(b.t)}</h4>` : ""}
      ${b.code ? A.codeBlock({ title: "Does not work", [lang]: b.code }) : ""}
      ${b.error ? `<div class="err-out"><span class="label">Error</span><pre><code>${esc(trim(b.error))}</code></pre></div>` : ""}
      ${b.why ? `<div class="why-fail">${b.why}</div>` : ""}
      ${part === "all" ? fix : ""}</div>`;
  }

  /* A concept is cut into parts (the idea, an example, why it works, under the hood, when it breaks)
     when it is long enough to need scrolling. Short concepts stay on one screen. */
  function conceptParts(x, facts) {
    const pieces = [
      ["The idea", `${x.body || ""}${x.syntax ? `<div class="syntax"><span class="label">Syntax</span>${preCode(x.syntax, x.lang)}</div>` : ""}${x.diagram ? `<figure class="diagram">${x.diagram}${x.caption ? `<figcaption>${x.caption}</figcaption>` : ""}</figure>` : ""}`],
      ["Example", `${x.code ? A.codeBlock(typeof x.code === "string" ? { title: "Example", py: x.code } : x.code) : ""}${x.output ? `<div class="output"><span class="label">Output</span><pre><code>${esc(trim(x.output))}</code></pre></div>` : ""}`],
      ["Why it works", x.works ? `<div class="callout works"><span class="label">Why it works</span>${x.works}</div>` : ""],
      ["Under the hood", x.steps && x.steps.length ? `<div class="steps"><span class="label">Under the hood, step by step</span><ol class="step-list">${x.steps.map((st) => `<li>${st}</li>`).join("")}</ol></div>` : ""],
      ...(x.breaks && x.breaks.fix && strip(breaksHtml(x)).length + (breaksHtml(x).match(/\n/g) || []).length * 30 > 1800
        /* a long "when it breaks" example (broken code, error, why, fixed code) becomes two parts */
        ? [["When it breaks", breaksHtml(x, "problem")], ["The fix", breaksHtml(x, "fix")]]
        : [["When it breaks", breaksHtml(x)]]),
    ].filter((p) => strip(p[1]) || /<svg|<pre/.test(p[1]));
    const notes = `${x.tip ? `<div class="callout"><span class="label">Remember</span>${x.tip}</div>` : ""}${x.warn ? `<div class="callout break"><span class="label">Watch out</span>${x.warn}</div>` : ""}${x.fact ? factHtml(x.fact) : ""}${(facts || []).map(factHtml).join("")}`;
    const size = (h) => strip(h).length + (h.match(/<svg/g) || []).length * 400;
    const total = pieces.reduce((t, p) => t + size(p[1]), 0);
    if (pieces.length < 2 || total < 1300) return [{ title: "", html: pieces.map((p) => p[1]).join("") + notes }];
    const parts = [];
    pieces.forEach(([t, h]) => {
      const prev = parts[parts.length - 1];
      if (prev && prev.title === "The idea" && t === "Example" && size(prev.html) < 500) { prev.title = "Idea and example"; prev.html += h; }
      else if (prev && prev.title === "Why it works" && t === "Under the hood" && size(prev.html) + size(h) < 900) prev.html += h;
      else parts.push({ title: t, html: h });
    });
    parts[parts.length - 1].html += notes;
    return parts;
  }

  /* ---------- quiz: one question at a time ---------- */
  const LETTERS = "ABCDEFGHIJ";
  const scoreText = (q) => q.answered ? `Score: ${q.correct} of ${q.total}${q.answered < q.total ? ` (${q.total - q.answered} to go)` : ""}` : `${q.total} question${q.total === 1 ? "" : "s"}`;
  const explainHtml = (q, choice) => `<p><b>${choice === q.answer ? "Correct." : `Not quite. The answer is ${LETTERS[q.answer]}.`}</b></p>${q.explain ? `<div>${q.explain}</div>` : ""}`;
  function quizHtml(s, c, at) {
    const qs = c.quiz || []; if (!qs.length) return "";
    const key = chKey(s, c), store = obj("quiz");
    const st = A.learnStats.chapter(s, c);
    if (at == null) { at = qs.findIndex((q, i) => !store[`${key}/${i}`]); if (at < 0) at = 0; }
    let h = `<div class="quiz" data-quiz="${key}" data-at="${at}"><div class="quiz-head"><div class="qz-dots" role="group" aria-label="Questions">${qs.map((q, i) => { const r = store[`${key}/${i}`]; return `<button type="button" class="qz-dot ${r ? (r.correct ? "right" : "wrong") : ""} ${i === at ? "cur" : ""}" data-qz-go="${i}" aria-label="Question ${i + 1}${r ? (r.correct ? ", correct" : ", wrong") : ""}" ${i === at ? 'aria-current="step"' : ""}>${i + 1}</button>`; }).join("")}</div><span class="quiz-score" aria-live="polite">${scoreText(st.quiz)}</span></div>`;
    qs.forEach((q, i) => {
      const r = store[`${key}/${i}`];
      h += `<div class="qz ${r ? (r.correct ? "right" : "wrong") : ""}" data-i="${i}" ${i === at ? "" : "hidden"}><div class="qz-q"><span class="qz-n">${i + 1}</span><div>${q.q}</div></div>
        ${q.code ? preCode(q.code, q.lang) : ""}
        <div class="qz-choices" role="group" aria-label="Answers for question ${i + 1}">${(q.choices || []).map((ch, j) => {
          let cls = "";
          if (r) { if (j === q.answer) cls = "is-right"; else if (j === r.choice) cls = "is-wrong"; }
          return `<button type="button" class="qz-c ${cls}" data-qz="${i}" data-choice="${j}" ${r ? "disabled" : ""}><span class="qz-letter">${LETTERS[j]}</span><span class="qz-t">${esc(ch)}</span></button>`;
        }).join("")}</div>
        <div class="qz-explain" ${r ? "" : "hidden"}>${r ? explainHtml(q, r.choice) : ""}</div></div>`;
    });
    h += `<div class="quiz-foot"><button type="button" class="btn ghost small-btn" data-qz-retry>Retry the quiz</button><span class="small muted">Correct first answers earn 10 XP each.</span></div></div>`;
    return h;
  }
  function showQuestion(box, i) {
    const qs = box.querySelectorAll(".qz"); if (!qs.length) return;
    i = Math.max(0, Math.min(qs.length - 1, i));
    box.dataset.at = i;
    qs.forEach((q, j) => (q.hidden = j !== i));
    box.querySelectorAll(".qz-dot").forEach((d, j) => { d.classList.toggle("cur", j === i); if (j === i) d.setAttribute("aria-current", "step"); else d.removeAttribute("aria-current"); });
    updateNav();
  }

  /* ---------- practice exercise ---------- */
  function exerciseHtml(s, c, i) {
    const x = (c.exercises || [])[i]; if (!x) return "";
    const k = `${chKey(s, c)}/${i}`, att = obj("attempts"), solved = obj("solved"), done = !!solved[k], code = att[k] != null ? att[k] : trim(x.starter || "");
    return `<div class="practice"><p class="small muted">Write the code, press <b>Run</b> to try it, then <b>Check</b> to run the automatic tests. Your attempt is saved in this browser. Shortcut: Ctrl or Cmd + Enter runs the code.</p><div class="exercise ${done ? "solved" : ""}" data-ex="${k}"><div class="ex-head"><span class="label">Exercise ${i + 1}</span><h5>${esc(x.t)}</h5><span class="ex-badge" ${done ? "" : "hidden"}>✓ Solved</span></div>
      <div class="ex-prompt">${x.prompt}</div>
      ${A.play.editorHtml(code, `data-ex-code="${k}" aria-label="Your code for ${esc(x.t)}" rows="${Math.min(30, Math.max(5, code.split("\n").length + 1))}"`)}
      <div class="ex-btns"><button type="button" class="btn js-run" data-ex-act="run">▶ Run</button><button type="button" class="btn" data-ex-act="check">Check</button>${x.hint ? `<button type="button" class="btn ghost" data-ex-act="hint" aria-expanded="false">Hint</button>` : ""}<button type="button" class="btn ghost" data-ex-act="solution" aria-expanded="false">Show solution</button><button type="button" class="btn ghost" data-ex-act="reset">Reset</button></div>
      <div class="ex-result" aria-live="polite">${done ? `<span class="ok-text">You solved this on ${esc(solved[k])}.</span>` : ""}</div>
      ${x.hint ? `<div class="callout ex-hint" hidden><span class="label">Hint</span>${x.hint}</div>` : ""}
      <div class="ex-solution" hidden></div></div></div>`;
  }
  const findEx = (k) => { const [sid, cid, i] = k.split("/"); const s = A.subj(sid); const c = s && s.chapters.find((x) => x.id === cid); return c && c.exercises && c.exercises[+i] ? { s, c, x: c.exercises[+i], i: +i } : null; };

  function notesHtml(s, c) {
    const key = chKey(s, c), note = obj("notes")[key] || "", id = "note-" + key.replace(/[^\w-]/g, "_");
    return `<div class="notes"><label for="${id}"><b>My notes</b> <span class="small muted">(saved in this browser)</span></label><textarea id="${id}" class="note-ta" data-note="${esc(key)}" rows="4" placeholder="Write what you learned in your own words. Explaining it is the fastest way to remember it.">${esc(note)}</textarea><div class="small muted note-status" aria-live="polite"></div></div>`;
  }

  /* ---------- the subject list (#/learn) ---------- */
  function list() {
    const total = A.subjects.reduce((t, s) => t + s.chapters.length, 0);
    const nCards = A.subjects.reduce((t, s) => t + cards(s).length, 0);
    const d = doneCh(), last = L.describe((A.store.get("last", null) || {}).href);
    let h = `<div class="crumbs">Subjects</div><h1>Subjects</h1>
      <p class="lede">Pick a subject, then go through it one chapter at a time. Each chapter is a short series of steps: one idea per screen, a worked example, why it works, what happens underneath and when it breaks, then a quiz and practice.</p>
      ${last ? `<a class="resume-card" href="${esc(last.href)}"><span class="rc-ic" aria-hidden="true">▶</span><span><span class="rc-k">Continue where you left off</span><b>${esc(last.title)}</b><span class="small muted">${esc(last.sub)}</span></span></a>` : ""}
      <div class="stats compact"><div class="stat"><div class="n">${A.subjects.length}</div><div class="l">subjects</div></div><div class="stat"><div class="n">${total}</div><div class="l">chapters</div></div><div class="stat"><div class="n">${nCards}</div><div class="l">recall cards</div></div><div class="stat"><div class="n">${d.size}</div><div class="l">chapters you finished</div></div></div>
      <details class="disclosure"><summary>Suggested order</summary><p class="small">Python → Linear algebra → Calculus → Probability & statistics → Optimization → Machine learning → Deep learning → PyTorch & TensorFlow → NLP & transformers → Generative AI → Agentic AI. Learn Rust in parallel from the Deep learning stage, and MLOps once you ship your first model. For backend work, the Java track runs Core Java → Spring Boot, alongside Databases, Servers & APIs and Cloud. The <a href="#/curriculum">curriculum</a> turns these orders into term-by-term programmes.</p></details>
      <div class="meta-row"><a class="chip acc" href="#/curriculum">Follow a curriculum</a><a class="chip" href="#/recall/all">Practise recall across every subject</a></div>`;
    groups.forEach((g, n) => {
      const ss = A.subjects.filter((s) => s.group === g);
      if (!ss.length) return;
      h += `<div class="group-row"><div class="group-head"><span class="gnum">${n + 1}</span><div><b>${esc(g)}</b><div class="small muted">${plural(ss.length, "subject")}</div></div></div><div class="subj-tiles">`;
      ss.forEach((s) => {
        const [k, t] = A.subjectProgress(s);
        h += `<a class="subj-tile ${k === t ? "complete" : ""}" href="#/learn/${s.id}"><span class="ic">${esc(s.icon || "§")}</span><span class="nm">${esc(s.title)}</span><span class="pg">${k}/${t}</span><span class="bar"><span style="width:${t ? Math.round((k / t) * 100) : 0}%"></span></span></a>`;
      });
      h += `</div></div>`;
    });
    return h;
  }

  /* ---------- a subject (#/learn/<id>) ---------- */
  function chapterMeta(c) {
    const secs = (c.sections || []).length, q = (c.quiz || []).length, x = (c.exercises || []).length;
    return [secs ? plural(secs, "concept") : "", q ? plural(q, "quiz question") : "", x ? plural(x, "exercise") : ""].filter(Boolean).join(" · ");
  }
  const statusOf = (p) => (p.finished ? ["done", "Done"] : p.started ? ["going", "In progress"] : ["new", "Not started"]);
  function subject(s, tab) {
    const [n, t] = A.subjectProgress(s), cache = L.cache(), res = L.subjectResume(s);
    const i = A.subjects.indexOf(s), prev = A.subjects[i - 1], next = A.subjects[i + 1];
    const tabs = [["chapters", `Chapters (${t})`], ["about", "About"]];
    if (s.cheats) tabs.push(["cheatsheet", "Cheat sheet"]);
    if (s.projects) tabs.push(["projects", "Projects"]);
    if (s.resources) tabs.push(["resources", "Resources"]);
    const active = tabs.some((x) => x[0] === tab) ? tab : "chapters";
    const panels = {
      chapters: `<ol class="mod-list">${s.chapters.map((c, k) => {
        const p = L.progress(s, c, cache), [cls, label] = statusOf(p), st = A.learnStats.chapter(s, c, cache);
        return `<li><a class="mod-row ${cls}" href="${p.started && !p.finished ? L.href(s, c, L.resume(s, c)) : L.href(s, c)}"><span class="mod-n" aria-hidden="true">${p.finished ? "✓" : k + 1}</span><span class="mod-body"><b>${esc(c.title)}</b>${c.lead ? `<span class="small muted mod-lead">${esc(strip(c.lead))}</span>` : ""}<span class="small mod-meta">${esc(chapterMeta(c))}${st.quiz.answered ? ` · quiz ${st.quiz.correct}/${st.quiz.total}` : ""}${st.ex.solved ? ` · ${st.ex.solved}/${st.ex.total} solved` : ""}</span></span><span class="mod-side"><span class="mod-status ${cls}">${label}</span><span class="bar"><span style="width:${p.pct}%"></span></span><span class="small muted">${p.done}/${p.total} steps</span></span></a></li>`;
      }).join("")}</ol>`,
      about: `${s.whyLearn ? `<div class="callout"><span class="label">Why an AI engineer needs this</span>${s.whyLearn}</div>` : ""}${s.outcomes ? `<h3>By the end you can</h3><ul class="outcomes">${s.outcomes.map((o) => `<li>${o}</li>`).join("")}</ul>` : ""}<div class="meta-row"><a class="chip acc" href="#/recall/${s.id}">Flashcards for ${esc(s.title)} →</a></div>`,
      cheatsheet: s.cheats ? `<p class="muted small">Everything in this subject on one screen. Cover the right column and say it out loud.</p><div class="table-wrap"><table class="cheat"><tbody>${s.cheats.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div>` : "",
      projects: s.projects ? `<div class="grid2">${s.projects.map((p) => `<div class="card"><h4>${p[0]}</h4><div class="small">${p[1]}</div></div>`).join("")}</div>` : "",
      resources: s.resources ? `<ul>${s.resources.map((r) => `<li><a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])} ↗</a>${r[2] ? ` <span class="muted small">${r[2]}</span>` : ""}</li>`).join("")}</ul>` : "",
    };
    return `<div class="crumbs"><a href="#/learn">Subjects</a> › ${esc(s.group)}</div>
      <div class="subj-head"><div class="subj-ic big" aria-hidden="true">${esc(s.icon || "§")}</div><div><h1>${esc(s.title)}</h1><p class="lede">${s.blurb}</p></div></div>
      <div class="subj-progress"><div class="sp-bar"><div class="bar"><span style="width:${t ? Math.round((n / t) * 100) : 0}%"></span></div><span class="small muted">${n} of ${plural(t, "chapter")} done</span></div>
        ${res ? `<a class="btn" href="${esc(res.href)}">${res.started ? "Continue" : n ? "Next chapter" : "Start"}: ${esc(res.c.title)} →</a>` : `<a class="btn ghost" href="#/recall/${s.id}">Subject complete. Practise recall →</a>`}</div>
      <div class="tabs" role="tablist">${tabs.map(([k, label]) => `<button role="tab" data-tab="${k}" class="${k === active ? "active" : ""}" aria-selected="${k === active}">${label}</button>`).join("")}</div>
      ${tabs.map(([k]) => `<section class="tab-panel" data-panel="${k}" ${k === active ? "" : "hidden"}>${panels[k]}</section>`).join("")}
      <div class="nav-foot">${prev ? `<a href="#/learn/${prev.id}"><small>← Previous subject</small>${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="next" href="#/learn/${next.id}"><small>Next subject →</small>${esc(next.title)}</a>` : `<a class="next" href="#/recall/all"><small>Next →</small>Recall everything</a>`}</div>`;
  }

  /* ---------- the lesson player (#/learn/<s>/<c>[/<step>]) ---------- */
  let enterAtEnd = false;   // set when the learner goes back from the next step, so a split concept opens on its last part
  function stepBar(s, c, steps, cur, cache) {
    return `<ol class="step-bar" aria-label="Steps in this chapter">${steps.map((st, i) => {
      const done = L.stepDone(s, c, st, cache), isCur = st.id === cur.id;
      return `<li><a href="${L.href(s, c, st.id)}" class="sb-${st.kind} ${done ? "done" : ""} ${isCur ? "cur" : ""}" title="${esc(i ? `Step ${i}: ${strip(st.title)}` : "Overview")}" ${isCur ? 'aria-current="step"' : ""}><span class="sr-only">${esc(i ? `Step ${i}: ${strip(st.title)}${done ? " (done)" : ""}` : "Overview")}</span></a></li>`;
    }).join("")}</ol>`;
  }

  function stepList(s, c, steps, cache) {
    return `<ol class="step-map">${steps.slice(1).map((st, i) => {
      const done = L.stepDone(s, c, st, cache);
      return `<li class="${done ? "done" : ""}"><a href="${L.href(s, c, st.id)}"><span class="sm-ic k-${st.kind}" aria-hidden="true">${done ? "✓" : KIND_IC[st.kind]}</span><span class="sm-t"><span class="small muted">${i + 1} · ${esc(kindLabel(st, steps))}</span>${esc(strip(st.title))}</span></a></li>`;
    }).join("")}</ol>`;
  }

  function finishHtml(s, c, steps, cache) {
    const key = chKey(s, c), isDone = cache.done.has(key), dates = obj("chapterDates"), st = A.learnStats.chapter(s, c, cache);
    const content = steps.filter((x) => ["intro", "concept", "code", "apply", "review"].includes(x.kind));
    const seen = content.filter((x) => L.stepDone(s, c, x, cache)).length;
    const missing = steps.filter((x) => x.kind !== "start" && x.kind !== "finish" && !L.stepDone(s, c, x, cache));
    const i = s.chapters.indexOf(c), nextC = s.chapters[i + 1];
    const checks = [
      [`Read the steps`, `${seen} of ${content.length}`, seen === content.length],
      st.quiz.total ? [`Answer the quiz`, `${st.quiz.correct} of ${st.quiz.total} correct${st.quiz.answered < st.quiz.total ? `, ${st.quiz.total - st.quiz.answered} unanswered` : ""}`, st.quiz.answered === st.quiz.total] : null,
      st.ex.total ? [`Solve the practice`, `${st.ex.solved} of ${st.ex.total}`, st.ex.solved === st.ex.total] : null,
    ].filter(Boolean);
    return `<ul class="checks">${checks.map(([l, v, ok]) => `<li class="${ok ? "ok" : ""}"><span aria-hidden="true">${ok ? "✓" : "○"}</span> ${l} <span class="muted small">(${v})</span><span class="sr-only">${ok ? " done" : " not done yet"}</span></li>`).join("")}</ul>
      ${missing.length && !isDone ? `<p class="small">Still open: ${missing.slice(0, 6).map((x) => `<a href="${L.href(s, c, x.id)}">${esc(strip(x.title))}</a>`).join(" · ")}${missing.length > 6 ? " …" : ""}. You can finish the chapter now and come back to them later.</p>` : ""}
      ${c.next ? `<p class="small">Go deeper in the history of AI: ${c.next.map((id) => { const m = A.byId(id); return m ? `<a href="#/m/${id}">${esc(m.title)}</a>` : ""; }).filter(Boolean).join(" · ")}</p>` : ""}
      ${(steps[steps.length - 1].facts || []).map(factHtml).join("")}
      ${notesHtml(s, c)}
      <div class="ch-foot"><button type="button" class="done-btn ch-done ${isDone ? "on" : ""}" data-ch="${key}" aria-pressed="${isDone}">${isDone ? "✓ Chapter done" : "Mark chapter done (+50 XP)"}</button><span class="small muted ch-date">${isDone && dates[key] ? `Finished on ${esc(dates[key])}` : ""}</span></div>
      <div class="next-card" ${isDone ? "" : "hidden"}>${nextC ? `<span class="small muted">Up next in ${esc(s.title)}</span><a class="btn" href="${L.href(s, nextC)}">Chapter ${i + 2}: ${esc(nextC.title)} →</a>` : `<span class="small muted">That was the last chapter of ${esc(s.title)}.</span><a class="btn" href="#/recall/${s.id}">Practise recall for ${esc(s.title)} →</a>`}</div>`;
  }

  function stepBody(s, c, st, steps, cache) {
    switch (st.kind) {
      case "start": {
        const res = L.resume(s, c), started = !!obj("modPos")[chKey(s, c)], p = L.progress(s, c, cache);
        const short = c.body && !steps.some((x) => x.kind === "intro" && !x.diagrams) ? c.body : "";
        return `${c.lead ? `<p class="lede">${c.lead}</p>` : ""}${short}
          <div class="start-go"><a class="btn" href="${L.href(s, c, started ? res : steps[1].id)}">${p.finished ? "Review this chapter" : started ? "Continue" : "Start the chapter"} →</a><span class="small muted">${plural(steps.length - 1, "step")} · about ${Math.max(10, Math.round((steps.length - 1) * 6))} minutes${p.done ? ` · ${p.done} done` : ""}</span></div>
          <h2 class="h-small">In this chapter</h2>${stepList(s, c, steps, cache)}`;
      }
      case "intro":
        return `${st.html || ""}${(st.diagrams || []).map((dg) => `<figure class="diagram">${dg.svg}<figcaption>${dg.caption || ""}</figcaption></figure>`).join("")}${(st.facts || []).map(factHtml).join("")}`;
      case "concept": {
        const parts = conceptParts(st.sec, st.facts);
        const at = enterAtEnd ? parts.length - 1 : 0;
        if (parts.length === 1) return `<div class="part" data-part-panel="0">${parts[0].html}</div>`;
        return `<div class="parts" role="tablist" aria-label="Parts of this concept">${parts.map((p, i) => `<button type="button" role="tab" data-part="${i}" class="${i === at ? "active" : ""} ${i < at ? "seen" : ""}" aria-selected="${i === at}"><span class="pn">${i + 1}</span>${esc(p.title)}</button>`).join("")}</div>
          ${parts.map((p, i) => `<div class="part" role="tabpanel" data-part-panel="${i}" data-title="${esc(p.title)}" ${i === at ? "" : "hidden"}>${p.html}</div>`).join("")}`;
      }
      case "code":
        return `${st.cb.intro ? `<p>${st.cb.intro}</p>` : ""}${A.codeBlock(st.cb)}${(st.facts || []).map(factHtml).join("")}`;
      case "apply":
        return `${c.scenario ? `<div class="scenario"><span class="label">Example scenario</span>${c.scenario}</div>` : ""}${(c.pitfalls || []).length ? `<div class="callout break"><span class="label">Common mistakes</span><ul>${c.pitfalls.map((p) => `<li>${p}</li>`).join("")}</ul></div>` : ""}`;
      case "quiz": return `<p class="small muted">One question at a time. Pick an answer to see why it is right or wrong.</p>${quizHtml(s, c, enterAtEnd ? (c.quiz || []).length - 1 : null)}`;
      case "exercise": return exerciseHtml(s, c, st.i);
      case "review":
        return `<p class="small muted">Answer each question in your head, or out loud, before you open it. These also appear in <a href="#/recall/${s.id}">recall practice</a>.</p>
          ${(c.why || []).length ? `<h3>Why?</h3>${c.why.map(([q, a]) => `<details class="why"><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")}` : ""}
          ${(c.recall || []).length ? `<h3>Test yourself</h3><div class="recall">${c.recall.map(([q, a]) => `<details><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")}</div>` : ""}`;
      case "finish": return finishHtml(s, c, steps, cache);
    }
    return "";
  }

  function lesson(s, c, stepId) {
    const steps = L.steps(s, c), cache = L.cache();
    const st = steps.find((x) => x.id === stepId) || steps[0], idx = steps.indexOf(st);
    const prev = steps[idx - 1], next = steps[idx + 1];
    const k = s.chapters.indexOf(c), nextC = s.chapters[k + 1];
    const nextHref = next ? L.href(s, c, next.id) : nextC ? L.href(s, nextC) : `#/learn/${s.id}`;
    const nextLabel = next ? (next.kind === "finish" ? "Wrap up" : strip(next.title)) : nextC ? `Next chapter: ${nextC.title}` : `Back to ${s.title}`;
    const prevHref = prev ? L.href(s, c, prev.id) : k > 0 ? L.href(s, s.chapters[k - 1], "finish") : `#/learn/${s.id}`;
    const title = st.kind === "start" ? c.title : st.kind === "finish" ? `Finish: ${c.title}` : st.title;
    const h = `<div class="lesson" data-key="${esc(chKey(s, c))}" data-step="${esc(st.id)}" data-kind="${st.kind}" data-next="${esc(nextHref)}" data-next-label="${esc(nextLabel)}" data-prev="${esc(prevHref)}" data-part="${enterAtEnd && st.kind === "concept" ? conceptParts(st.sec, st.facts).length - 1 : 0}">
      <div class="lesson-top"><div class="crumbs"><a href="#/learn">Subjects</a> › <a href="#/learn/${s.id}">${esc(s.title)}</a> › Chapter ${k + 1} of ${s.chapters.length}${st.kind === "start" ? "" : ` › <a href="${L.href(s, c)}">${esc(c.title)}</a>`}</div>
        ${stepBar(s, c, steps, st, cache)}</div>
      <article class="step-card k-${st.kind}" aria-labelledby="stepTitle"><div class="step-kind"><span class="sk-ic" aria-hidden="true">${KIND_IC[st.kind]}</span>${esc(kindLabel(st, steps))}${idx ? `<span class="muted"> · step ${idx} of ${steps.length - 1}</span>` : ""}</div>
        <h1 id="stepTitle" class="step-title" tabindex="-1">${esc(strip(title))}</h1>
        ${stepBody(s, c, st, steps, cache)}</article>
      <nav class="step-nav" aria-label="Lesson navigation"><button type="button" class="btn ghost" data-step-prev>← ${prev ? "Back" : k > 0 ? "Previous chapter" : "Subject"}</button><span class="step-count small muted">${idx ? `${idx} / ${steps.length - 1}` : "Overview"}</span><button type="button" class="btn" data-step-next><span class="sn-l">${st.kind === "start" ? "Start" : "Next"}</span><span class="sn-t">${esc(nextLabel)}</span> →</button></nav></div>`;
    enterAtEnd = false;
    return h;
  }

  /* ---------- in-step navigation: parts of a concept, questions of the quiz, then the next step ---------- */
  const lessonEl = () => document.querySelector("#main .lesson");
  function updateNav() {
    const el = lessonEl(); if (!el) return;
    const btn = el.querySelector("[data-step-next]"), back = el.querySelector("[data-step-prev]"); if (!btn) return;
    const parts = el.querySelectorAll("[data-part-panel]"), at = +el.dataset.part || 0;
    const quiz = el.querySelector(".quiz"), qs = quiz ? quiz.querySelectorAll(".qz") : [], qa = quiz ? +quiz.dataset.at || 0 : 0;
    let label = el.dataset.nextLabel, inner = false;
    if (parts.length > 1 && at < parts.length - 1) { label = parts[at + 1].dataset.title; inner = true; }
    else if (qs.length > 1 && qa < qs.length - 1) { label = `Question ${qa + 2}`; inner = true; }
    btn.querySelector(".sn-l").textContent = inner ? "Next" : el.dataset.kind === "start" ? "Start" : "Next";
    btn.querySelector(".sn-t").textContent = label;
    if ((parts.length > 1 && at > 0) || (qs.length > 1 && qa > 0)) back.textContent = "← Back";
  }
  function showPart(el, i) {
    const parts = el.querySelectorAll("[data-part-panel]"); if (!parts.length) return;
    i = Math.max(0, Math.min(parts.length - 1, i));
    el.dataset.part = i;
    parts.forEach((p, j) => (p.hidden = j !== i));
    el.querySelectorAll(".parts [data-part]").forEach((b, j) => { b.classList.toggle("active", j === i); b.setAttribute("aria-selected", String(j === i)); if (j < i) b.classList.add("seen"); });
    updateNav();
    window.scrollTo(0, 0);
    const t = el.querySelector(".step-title"); if (t) t.focus({ preventScroll: true });
  }
  function markSeen(key, stepId) {
    const seen = obj("seen"), k = key + "/" + stepId;
    if (!seen[k]) { seen[k] = A.dayKey(); A.store.set("seen", seen); }
  }
  function stepNext() {
    const el = lessonEl(); if (!el) return;
    const parts = el.querySelectorAll("[data-part-panel]"), at = +el.dataset.part || 0;
    if (parts.length > 1 && at < parts.length - 1) { showPart(el, at + 1); return; }
    const quiz = el.querySelector(".quiz");
    if (quiz) { const qs = quiz.querySelectorAll(".qz"), qa = +quiz.dataset.at || 0; if (qa < qs.length - 1) { showQuestion(quiz, qa + 1); return; } }
    if (!["start", "quiz", "exercise", "finish"].includes(el.dataset.kind)) markSeen(el.dataset.key, el.dataset.step);
    location.hash = el.dataset.next;
  }
  function stepPrev() {
    const el = lessonEl(); if (!el) return;
    const at = +el.dataset.part || 0;
    if (el.querySelectorAll("[data-part-panel]").length > 1 && at > 0) { showPart(el, at - 1); return; }
    const quiz = el.querySelector(".quiz");
    if (quiz && (+quiz.dataset.at || 0) > 0) { showQuestion(quiz, (+quiz.dataset.at || 0) - 1); return; }
    enterAtEnd = true;
    location.hash = el.dataset.prev;
  }
  A.lesson.next = stepNext; A.lesson.prev = stepPrev;

  /* ---------- sidebar outline while learning a subject ---------- */
  A.lesson.sidebar = function (sid, cid, stepId) {
    const s = A.subj(sid); if (!s) return null;
    const cache = L.cache(), [n, t] = A.subjectProgress(s);
    let h = `<nav class="side-quick" aria-label="Shortcuts"><a href="#/" title="Dashboard" aria-label="Dashboard">⌂</a><a href="#/curriculum" title="Curriculum" aria-label="Curriculum">☰</a><a href="#/play" title="Playground" aria-label="Playground">▶</a><a href="#/recall/all" title="Recall practice" aria-label="Recall practice">↻</a><a href="#/progress" title="Progress" aria-label="Progress">▤</a></nav>
      <a href="#/learn" class="side-back"><span class="yr" aria-hidden="true">←</span>All subjects</a>
      <div class="side-course"><span class="subj-ic" aria-hidden="true">${esc(s.icon || "§")}</span><div><a href="#/learn/${s.id}" class="side-course-t ${!cid ? "active" : ""}">${esc(s.title)}</a><div class="bar"><span style="width:${t ? Math.round((n / t) * 100) : 0}%"></span></div><div class="small muted">${n} of ${t} chapters done</div></div></div>
      <div class="era-title">Chapters</div><ol class="side-mods">`;
    s.chapters.forEach((c, k) => {
      const p = L.progress(s, c, cache), cur = c.id === cid;
      h += `<li class="${cur ? "open" : ""}"><a href="${L.href(s, c)}" class="${cur && (!stepId || stepId === "start") ? "active" : ""} ${p.finished ? "done" : ""}"><span class="yr">${k + 1}</span><span>${esc(c.title)}</span>${!p.finished && p.done ? `<span class="side-pct">${p.pct}%</span>` : ""}</a>`;
      if (cur) {
        const steps = L.steps(s, c);
        h += `<ol class="side-steps">${steps.slice(1).map((st) => `<li><a href="${L.href(s, c, st.id)}" class="${st.id === stepId ? "active" : ""} ${L.stepDone(s, c, st, cache) ? "done" : ""}"><span class="yr" aria-hidden="true">${KIND_IC[st.kind]}</span><span>${esc(strip(st.title))}</span></a></li>`).join("")}</ol>`;
      }
      h += `</li>`;
    });
    h += `</ol><a href="#/recall/${s.id}"><span class="yr" aria-hidden="true">↻</span>Flashcards for ${esc(s.title)}</a>`;
    return h;
  };

  A.page("learn", {
    render(arg, sub, step) {
      const s = arg && A.subj(arg);
      if (!s) { document.title = "Subjects · AI Engineer Atlas"; return list(); }
      const c = sub && s.chapters.find((x) => x.id === sub);
      if (!c) {
        document.title = s.title + " · AI Engineer Atlas";
        /* Keep an exact lesson position in this subject as the place to continue; only remember the subject itself otherwise. */
        const last = A.store.get("last", null);
        if (!last || !String(last.href || "").startsWith(`#/learn/${s.id}/`)) A.store.set("last", { href: "#/learn/" + s.id, title: s.title });
        return subject(s, sub);
      }
      const steps = L.steps(s, c), st = steps.find((x) => x.id === step) || steps[0];
      const pos = obj("pos"); pos[s.id] = c.id; A.store.set("pos", pos);
      if (st.kind !== "start") { const mp = obj("modPos"); mp[chKey(s, c)] = st.id; A.store.set("modPos", mp); }
      A.store.set("last", { href: L.href(s, c, st.id), title: `${s.title} › ${c.title}` });
      document.title = `${st.kind === "start" ? c.title : strip(st.title) + " · " + c.title} · AI Engineer Atlas`;
      return lesson(s, c, st.id);
    },
    sidebar(arg, sub, step) { const s = arg && A.subj(arg); return s ? A.lesson.sidebar(arg, sub && s.chapters.some((c) => c.id === sub) ? sub : null, step) : null; },
    mount(root) {
      if (A.play) root.querySelectorAll("textarea.code-editor").forEach(A.play.autosize);
      updateNav();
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
    return `<div class="fc-meta small muted">Card ${pos + 1} of ${total} · ${nk} known · <a href="#/learn/${c.s.id}/${c.c.id}/review">${esc(c.s.title)} › ${esc(c.c.title)}</a></div>
      <div class="flash"><div class="q">${c.q}</div>${shown ? `<div class="a">${c.a}</div><div class="fc-btns"><button class="btn ghost" data-fc="again">Review again</button><button class="btn" data-fc="knew">I knew it</button></div>` : `<div class="fc-btns"><button class="btn" data-fc="show">Show answer (space)</button></div>`}</div>
      <div class="bar"><span style="width:${Math.round((pos / total) * 100)}%"></span></div>`;
  }
  A.page("recall", {
    render(arg) {
      document.title = "Recall · AI Engineer Atlas";
      build(arg && (arg === "all" || A.subj(arg)) ? arg : "all");
      return `<div class="crumbs"><a href="#/learn">Subjects</a> › Recall</div><h1>Recall practice</h1>
        <p class="lede">Reading feels like learning; recalling is learning. Say your answer out loud before you reveal it, then be honest. Cards you know are saved in this browser and move to the back of the deck. Each card you answer earns 2 XP.</p>
        <div class="recall-scope"><label class="small" for="recallScope">Cards from</label> <select id="recallScope" data-recall-scope><option value="all" ${scope === "all" ? "selected" : ""}>All subjects</option>${A.subjects.map((s) => `<option value="${s.id}" ${scope === s.id ? "selected" : ""}>${esc(s.title)}</option>`).join("")}</select></div>
        <div id="fc">${cardHtml()}</div>
        <p class="small muted"><button class="linkbtn" data-fc="reset">Reset what I know for ${scope === "all" ? "all subjects" : esc(A.subj(scope).title)}</button></p>`;
    },
    mount() {},
  });
  document.addEventListener("change", (e) => { if (e.target.matches && e.target.matches("[data-recall-scope]")) location.hash = "#/recall/" + e.target.value; });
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

  /* ---------- delegated events: lesson navigation, flashcards, chapter done, quiz, exercises, notes ---------- */
  const today = () => A.dayKey();
  const chapterOf = (key) => { const [sid, cid] = key.split("/"); return L.find(sid, cid); };
  function answer(btn) {
    const box = btn.closest(".quiz"), key = box.dataset.quiz, f = chapterOf(key); if (!f) return;
    const { s, c } = f;
    const i = +btn.dataset.qz, j = +btn.dataset.choice, q = c.quiz[i], qk = `${key}/${i}`;
    const store = obj("quiz"); if (store[qk]) return;
    const correct = j === q.answer;
    store[qk] = { choice: j, correct, date: today() }; A.store.set("quiz", store);
    const seen = obj("quizSeen");
    if (!(qk in seen)) { seen[qk] = correct; A.store.set("quizSeen", seen); if (correct) A.track("quiz", 1, { label: `Quiz: ${c.title}`, href: L.href(s, c, "quiz") }); }
    const qz = btn.closest(".qz");
    qz.classList.add(correct ? "right" : "wrong");
    qz.querySelectorAll(".qz-c").forEach((b) => { const bj = +b.dataset.choice; b.disabled = true; if (bj === q.answer) b.classList.add("is-right"); else if (bj === j) b.classList.add("is-wrong"); });
    const ex = qz.querySelector(".qz-explain"); ex.innerHTML = explainHtml(q, j); ex.hidden = false; ex.setAttribute("tabindex", "-1"); ex.focus({ preventScroll: true });
    const dot = box.querySelector(`.qz-dot[data-qz-go="${i}"]`); if (dot) { dot.classList.add(correct ? "right" : "wrong"); dot.setAttribute("aria-label", `Question ${i + 1}, ${correct ? "correct" : "wrong"}`); }
    box.querySelector(".quiz-score").textContent = scoreText(A.learnStats.chapter(s, c).quiz);
    refreshBar();
  }
  function retry(btn) {
    const box = btn.closest(".quiz"), key = box.dataset.quiz, f = chapterOf(key); if (!f) return;
    const store = obj("quiz"); Object.keys(store).forEach((k) => { if (k.startsWith(key + "/")) delete store[k]; }); A.store.set("quiz", store);
    box.outerHTML = quizHtml(f.s, f.c, 0);
    updateNav(); refreshBar();
    const nb = document.querySelector(`.quiz[data-quiz="${key}"] .qz-c`); if (nb) nb.focus();
  }
  /* Repaint the step bar and the sidebar after a quiz answer, a solved exercise or a finished chapter. */
  function refreshBar() {
    const el = lessonEl(); if (!el) return;
    const [sid, cid] = el.dataset.key.split("/"), f = L.find(sid, cid); if (!f) return;
    const bar = el.querySelector(".step-bar"), steps = L.steps(f.s, f.c), st = steps.find((x) => x.id === el.dataset.step);
    if (bar && st) bar.outerHTML = stepBar(f.s, f.c, steps, st, L.cache());
    document.dispatchEvent(new CustomEvent("atlas:progress"));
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
      const href = L.href(f.s, f.c, "ex" + (f.i + 1));
      try {
        const r = await A.play.run(ta.value, panel, { tests: act === "check" ? f.x.tests : undefined, label: `Practice: ${f.x.t}`, href });
        if (act === "check") {
          if (r.ok && r.testsPassed) {
            const solved = obj("solved"), first = !solved[k];
            if (first) { solved[k] = today(); A.store.set("solved", solved); A.track("exercise", 1, { label: `Solved: ${f.x.t}`, href }); }
            box.classList.add("solved"); box.querySelector(".ex-badge").hidden = false;
            res.innerHTML = `<span class="ok-text">✓ All checks passed. ${first ? "Nice work, that is +30 XP." : "Still solved."}</span>`;
            refreshBar();
          } else res.innerHTML = `<span class="bad-text">Not yet. ${esc(r.summary || "The code stopped with an error.")}</span> <span class="small muted">Read the output below, change one thing, and check again.</span>`;
        }
      } finally { btns.forEach((b) => (b.disabled = false)); }
    }
  }
  function toggleDone(ch) {
    const d = doneCh(), key = ch.dataset.ch, dates = obj("chapterDates"), f = chapterOf(key);
    if (d.has(key)) { d.delete(key); delete dates[key]; }
    else { d.add(key); dates[key] = today(); A.track("chapter", 1, { label: f ? `Finished ${f.c.title}` : "Finished a chapter", href: f ? L.href(f.s, f.c) : `#/learn/${key}` }); }
    A.store.set("chapters", [...d]); A.store.set("chapterDates", dates);
    const on = d.has(key);
    ch.classList.toggle("on", on); ch.setAttribute("aria-pressed", String(on)); ch.textContent = on ? "✓ Chapter done" : "Mark chapter done (+50 XP)";
    const dt = ch.parentElement.querySelector(".ch-date"); if (dt) dt.textContent = on ? `Finished on ${dates[key]}. +50 XP` : "";
    const nc = document.querySelector("#main .next-card"); if (nc) nc.hidden = !on;
    refreshBar();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fc]"); if (b) { fc(b.dataset.fc); return; }
    if (e.target.closest("[data-step-next]")) { stepNext(); return; }
    if (e.target.closest("[data-step-prev]")) { stepPrev(); return; }
    const pt = e.target.closest(".parts [data-part]"); if (pt) { showPart(lessonEl(), +pt.dataset.part); return; }
    const qg = e.target.closest("[data-qz-go]"); if (qg) { showQuestion(qg.closest(".quiz"), +qg.dataset.qzGo); return; }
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
    const typing = e.target.matches && e.target.matches("input,textarea,select,[contenteditable],[contenteditable] *");
    if (lessonEl() && !typing && !e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey) {
      if (e.key === "ArrowRight") { e.preventDefault(); stepNext(); return; }
      if (e.key === "ArrowLeft") { e.preventDefault(); stepPrev(); return; }
    }
    if (!document.getElementById("fc") || typing) return;
    if (e.key === " ") { if (e.target.matches("button,a")) return; e.preventDefault(); if (!shown) fc("show"); }
    else if (shown && (e.key === "ArrowRight" || e.key === "k")) fc("knew");
    else if (shown && (e.key === "ArrowLeft" || e.key === "a")) fc("again");
  });

  /* search entries for every chapter and every concept, each opening on its own step */
  A.subjects.forEach((s) => s.chapters.forEach((c) => {
    A.pages.learn.index.push({ t: c.title, s: `${s.title} · chapter`, href: L.href(s, c), body: strip((c.lead || "") + " " + (c.body || "")).slice(0, 3000) });
    (c.sections || []).forEach((x, i) => A.pages.learn.index.push({ t: x.t, s: `${s.title} › ${c.title} · concept`, href: L.href(s, c, "k" + (i + 1)), body: strip(x.body || "").slice(0, 600) }));
  }));
})();
