/* Subject tracks (#/learn, #/learn/<subject>/<chapter>) and spaced-recall flashcards (#/recall/<subject|all>). */
(function () {
  const A = window.ATLAS, esc = A.esc;
  const groups = A.subjectGroups = ["Foundations", "Computing & infrastructure", "Core machine learning", "Building with AI", "Engineering & systems"];
  A.subjects.sort((a, b) => groups.indexOf(a.group) - groups.indexOf(b.group));
  const doneCh = () => new Set(A.store.get("chapters", []));
  const known = () => new Set(A.store.get("known", []));
  const chKey = (s, c) => s.id + "/" + c.id;
  const cards = (s) => s.chapters.flatMap((c) => [...(c.recall || []), ...(c.why || [])].map(([q, a], i) => ({ id: `${s.id}/${c.id}/${i}`, q, a, s, c })));

  A.subjectProgress = function (s) {
    const d = doneCh(); const n = s.chapters.filter((c) => d.has(chKey(s, c))).length;
    return [n, s.chapters.length];
  };

  /* ---------- #/learn ---------- */
  function list() {
    const total = A.subjects.reduce((t, s) => t + s.chapters.length, 0);
    const nCards = A.subjects.reduce((t, s) => t + cards(s).length, 0);
    const d = doneCh();
    let h = `<div class="crumbs">Subjects</div><h1>Subjects: every topic an AI engineer needs</h1>
      <p class="lede">The timeline tells the story. These tracks teach the skills, one subject at a time, from Python and the maths underneath to deep learning, generative AI, agents and Rust. Each chapter explains the idea in depth, works an example, shows code, asks "why?" and ends with recall questions so you can check you still remember it weeks later.</p>
      <div class="stats"><div class="stat"><div class="n">${A.subjects.length}</div><div class="l">subjects</div></div><div class="stat"><div class="n">${total}</div><div class="l">chapters</div></div><div class="stat"><div class="n">${nCards}</div><div class="l">recall cards</div></div><div class="stat"><div class="n">${d.size}</div><div class="l">chapters you finished</div></div></div>
      <div class="meta-row"><a class="chip acc" href="#/recall/all">Practise recall across every subject →</a></div>
      <div class="callout"><span class="label">Suggested order</span>Python → Linear algebra → Calculus → Probability & statistics → Optimization → Machine learning → Deep learning → PyTorch & TensorFlow → NLP & transformers → Generative AI → Agentic AI. Learn Rust in parallel from the Deep learning stage, and MLOps once you ship your first model.</div>`;
    groups.forEach((g) => {
      const ss = A.subjects.filter((s) => s.group === g);
      if (!ss.length) return;
      h += `<h2>${g}</h2><div class="grid2">`;
      ss.forEach((s) => {
        const [n, t] = A.subjectProgress(s);
        h += `<a class="card subj-card" href="#/learn/${s.id}"><div class="subj-ic">${esc(s.icon || "§")}</div><h3>${esc(s.title)}</h3><div class="small muted">${t} chapters · ${cards(s).length} recall cards</div><p class="small">${s.blurb}</p><div class="bar"><span style="width:${Math.round((n / t) * 100)}%"></span></div><div class="small muted">${n}/${t} done</div></a>`;
      });
      h += `</div>`;
    });
    return h;
  }

  /* One concept inside a chapter: explanation, syntax, diagram, example with output, notes. */
  function section(x) {
    return `<div class="concept"><h3>${esc(x.t)}</h3>${x.body || ""}
      ${x.syntax ? `<div class="syntax"><span class="label">Syntax</span><pre class="code"><code>${A.highlight(x.syntax.replace(/^\n/, "").replace(/\s+$/, ""), x.lang || "py")}</code></pre></div>` : ""}
      ${x.diagram ? `<figure class="diagram">${x.diagram}${x.caption ? `<figcaption>${x.caption}</figcaption>` : ""}</figure>` : ""}
      ${x.code ? A.codeBlock(typeof x.code === "string" ? { title: "Example", py: x.code } : x.code) : ""}
      ${x.output ? `<div class="output"><span class="label">Output</span><pre><code>${esc(x.output.replace(/^\n/, "").replace(/\s+$/, ""))}</code></pre></div>` : ""}
      ${x.tip ? `<div class="callout"><span class="label">Remember</span>${x.tip}</div>` : ""}
      ${x.warn ? `<div class="callout break"><span class="label">Watch out</span>${x.warn}</div>` : ""}</div>`;
  }

  /* ---------- #/learn/<id> ---------- */
  function subject(s) {
    const d = doneCh();
    const [n, t] = A.subjectProgress(s);
    const i = A.subjects.indexOf(s), prev = A.subjects[i - 1], next = A.subjects[i + 1];
    let h = `<div class="crumbs"><a href="#/learn">Subjects</a> › ${esc(s.group)}</div><h1>${esc(s.title)}</h1>
      <p class="lede">${s.blurb}</p>
      ${s.whyLearn ? `<div class="callout"><span class="label">Why an AI engineer needs this</span>${s.whyLearn}</div>` : ""}
      ${s.outcomes ? `<h3>By the end you can</h3><ul class="outcomes">${s.outcomes.map((o) => `<li>${o}</li>`).join("")}</ul>` : ""}
      <div class="meta-row"><span class="chip">${n}/${t} chapters done</span><a class="chip acc" href="#/recall/${s.id}">Flashcards for ${esc(s.title)} →</a>${s.cheats ? `<a class="chip" href="#/learn/${s.id}/cheatsheet">Cheat sheet</a>` : ""}</div>
      <nav class="toc">${s.chapters.map((c, k) => `<a href="#/learn/${s.id}/${c.id}" class="${d.has(chKey(s, c)) ? "done" : ""}"><span>${k + 1}</span>${esc(c.title)}</a>`).join("")}</nav>`;
    s.chapters.forEach((c, k) => {
      const isDone = d.has(chKey(s, c));
      h += `<section class="chapter" id="c-${c.id}"><div class="ch-num">Chapter ${k + 1}</div><h2>${esc(c.title)}</h2>${c.lead ? `<p class="lede small-lede">${c.lead}</p>` : ""}
        ${c.body || ""}
        ${(c.diagrams || []).map((d) => `<figure class="diagram">${d.svg}<figcaption>${d.caption || ""}</figcaption></figure>`).join("")}
        ${(c.sections || []).map(section).join("")}
        ${[].concat(c.code || []).map((cb) => `${cb.intro ? `<h4>${esc(cb.title)}</h4><p>${cb.intro}</p>` : ""}${A.codeBlock(cb)}`).join("")}
        ${c.scenario ? `<div class="scenario"><span class="label">Example scenario</span>${c.scenario}</div>` : ""}
        ${c.pitfalls ? `<div class="callout break"><span class="label">Common mistakes</span><ul>${c.pitfalls.map((p) => `<li>${p}</li>`).join("")}</ul></div>` : ""}
        ${c.why && c.why.length ? `<h4>Why?</h4>${c.why.map(([q, a]) => `<details class="why"><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")}` : ""}
        ${c.recall && c.recall.length ? `<h4>Test yourself</h4><div class="recall">${c.recall.map(([q, a]) => `<details><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")}</div>` : ""}
        ${c.next ? `<p class="small muted">Go deeper in the timeline: ${c.next.map((id) => { const m = A.byId(id); return m ? `<a href="#/m/${id}">${esc(m.title)}</a>` : ""; }).join(" · ")}</p>` : ""}
        <button class="done-btn ch-done ${isDone ? "on" : ""}" data-ch="${chKey(s, c)}">${isDone ? "✓ Chapter done" : "Mark chapter done"}</button></section>`;
    });
    if (s.cheats) h += `<section class="chapter" id="c-cheatsheet"><div class="ch-num">Recollect</div><h2>Cheat sheet</h2><p class="muted small">Everything in this subject on one screen. Cover the right column and say it out loud.</p><div class="table-wrap"><table class="cheat"><tbody>${s.cheats.map(([k, v]) => `<tr><th>${k}</th><td>${v}</td></tr>`).join("")}</tbody></table></div></section>`;
    if (s.projects) h += `<h2>Practice projects</h2><div class="grid2">${s.projects.map((p) => `<div class="card"><h4>${p[0]}</h4><div class="small">${p[1]}</div></div>`).join("")}</div>`;
    if (s.resources) h += `<h2>Best resources</h2><ul>${s.resources.map((r) => `<li><a href="${r[1]}" target="_blank" rel="noopener">${esc(r[0])} ↗</a>${r[2] ? ` <span class="muted small">${r[2]}</span>` : ""}</li>`).join("")}</ul>`;
    h += `<div class="nav-foot">${prev ? `<a href="#/learn/${prev.id}"><small>← Previous subject</small>${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="next" href="#/learn/${next.id}"><small>Next subject →</small>${esc(next.title)}</a>` : `<a class="next" href="#/recall/all"><small>Next →</small>Recall everything</a>`}</div>`;
    return h;
  }

  A.page("learn", {
    render(arg) { const s = arg && A.subj(arg); document.title = (s ? s.title : "Subjects") + " · AI Engineer Atlas"; return s ? subject(s) : list(); },
    mount(root, arg, sub) { if (sub) { const el = document.getElementById("c-" + sub); if (el) setTimeout(() => el.scrollIntoView(), 0); } },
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
        <p class="lede">Reading feels like learning; recalling is learning. Say your answer out loud before you reveal it, then be honest. Cards you know are saved in this browser and move to the back of the deck.</p>
        <div class="tl-filters"><a href="#/recall/all" class="${scope === "all" ? "active" : ""}">All subjects</a>${A.subjects.map((s) => `<a href="#/recall/${s.id}" class="${scope === s.id ? "active" : ""}">${esc(s.title)}</a>`).join("")}</div>
        <div id="fc">${cardHtml()}</div>
        <p class="small muted"><button class="linkbtn" data-fc="reset">Reset what I know for ${scope === "all" ? "all subjects" : esc(A.subj(scope).title)}</button></p>`;
    },
    mount() {},
  });
  function fc(action) {
    const k = known();
    if (action === "show") shown = true;
    else if (action === "knew" || action === "again") { const c = deck[pos]; action === "knew" ? k.add(c.id) : k.delete(c.id); A.store.set("known", [...k]); pos++; shown = false; }
    else if (action === "restart") build(scope);
    else if (action === "reset") { deck.forEach((c) => k.delete(c.id)); A.store.set("known", [...k]); build(scope); }
    const el = document.getElementById("fc"); if (el) el.innerHTML = cardHtml();
  }
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fc]"); if (b) { fc(b.dataset.fc); return; }
    const ch = e.target.closest("button.ch-done");
    if (ch) {
      const d = doneCh(), key = ch.dataset.ch; d.has(key) ? d.delete(key) : d.add(key); A.store.set("chapters", [...d]);
      ch.classList.toggle("on", d.has(key)); ch.textContent = d.has(key) ? "✓ Chapter done" : "Mark chapter done";
      const link = document.querySelector(`.toc a[href="#/learn/${key}"]`); if (link) link.classList.toggle("done", d.has(key));
    }
  });
  document.addEventListener("keydown", (e) => {
    if (!document.getElementById("fc") || e.target.matches("input,textarea")) return;
    if (e.key === " ") { e.preventDefault(); if (!shown) fc("show"); }
    else if (shown && (e.key === "ArrowRight" || e.key === "k")) fc("knew");
    else if (shown && (e.key === "ArrowLeft" || e.key === "a")) fc("again");
  });

  /* search entries for every chapter */
  const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  A.subjects.forEach((s) => s.chapters.forEach((c) => A.pages.learn.index.push({ t: c.title, s: `${s.title} · chapter`, href: `#/learn/${s.id}/${c.id}`, body: strip((c.lead || "") + " " + (c.body || "")).slice(0, 4000) })));
})();
