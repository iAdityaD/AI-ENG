/* Router, views, search and progress tracking. */
(function () {
  const A = window.ATLAS, esc = A.esc;
  const $ = (s, r = document) => r.querySelector(s);
  const main = $("#main"), side = $("#sidebar");

  // Order milestones chronologically within eras.
  const eraIndex = Object.fromEntries(A.eras.map((e, i) => [e.id, i]));
  A.milestones.sort((a, b) => eraIndex[a.era] - eraIndex[b.era] || a.year - b.year || (a.order || 0) - (b.order || 0));

  /* ---------- theme ---------- */
  const theme = A.store.get("theme", "dark");
  document.documentElement.setAttribute("data-theme", theme);
  $("#themeBtn").onclick = () => {
    const t = document.documentElement.getAttribute("data-theme") === "dark" ? "light" : "dark";
    document.documentElement.setAttribute("data-theme", t); A.store.set("theme", t);
  };
  $("#menuBtn").onclick = () => side.classList.toggle("open");

  /* ---------- progress ---------- */
  const done = new Set(A.store.get("done", []));
  const saveDone = () => A.store.set("done", [...done]);

  /* ---------- sidebar ---------- */
  function renderSidebar(activeId) {
    const pct = Math.round((done.size / A.milestones.length) * 100);
    let h = `<div class="progress-mini">Your progress: ${done.size}/${A.milestones.length} milestones<div class="bar"><span style="width:${pct}%"></span></div></div>`;
    h += `<a href="#/" class="${!activeId ? "active" : ""}"><span class="yr">⌂</span>Start here</a>`;
    A.eras.forEach((e) => {
      h += `<div class="era-title">${esc(e.title)} · ${esc(e.years)}</div>`;
      A.milestones.filter((m) => m.era === e.id).forEach((m) => {
        h += `<a href="#/m/${m.id}" class="${m.id === activeId ? "active" : ""} ${done.has(m.id) ? "done" : ""}"><span class="yr">${m.year}</span><span>${esc(m.title)}</span></a>`;
      });
    });
    h += `<div class="era-title">Subjects</div>`;
    h += `<a href="#/learn" class="${activeId === "learn" ? "active" : ""}"><span class="yr">§</span>All subjects</a>`;
    A.subjects.forEach((s) => { const [n, t] = A.subjectProgress(s); h += `<a href="#/learn/${s.id}" class="${activeId === "learn/" + s.id ? "active" : ""} ${n === t ? "done" : ""}"><span class="yr">${n}/${t}</span><span>${esc(s.title)}</span></a>`; });
    h += `<a href="#/recall/all" class="${activeId === "recall" ? "active" : ""}"><span class="yr">↻</span>Recall practice</a>`;
    h += `<div class="era-title">Beyond the timeline</div>`;
    [["roadmap", "Your roadmap"], ["tools", "Tools & their evolution"], ["frontier", "Frontier models, Dec 2026"], ["china", "Chinese models: how they evolved"], ["side", "Side topics"], ["glossary", "Glossary"]]
      .forEach(([k, t]) => (h += `<a href="#/${k}" class="${activeId === k ? "active" : ""}"><span class="yr">→</span>${t}</a>`));
    side.innerHTML = h;
    const act = side.querySelector("a.active"); if (act) act.scrollIntoView({ block: "nearest" });
  }

  /* ---------- views ---------- */
  function home() {
    const nPapers = A.milestones.reduce((s, m) => s + (m.papers || []).length, 0);
    const nCode = A.milestones.reduce((s, m) => s + (m.code || []).length, 0);
    const nWhy = A.milestones.reduce((s, m) => s + (m.why || []).length, 0);
    const next = A.milestones.find((m) => !done.has(m.id)) || A.milestones[0];
    let h = `<div class="hero"><div class="crumbs">An interactive course, built from history</div>
      <h1>Become an AI engineer by walking the history of AI</h1>
      <p class="lede">Every idea in today's models was a paper first. This atlas walks from the 1943 artificial neuron to the trillion-parameter agentic models of December 2026, one milestone at a time. Each milestone has the original papers and what is inside them, a long-form explanation, architecture diagrams, runnable Python and Rust code, a real-world scenario, and "why" questions that make you reason instead of memorise.</p>
      <div class="meta-row"><a class="chip acc" href="#/m/${next.id}">${done.size ? "Continue" : "Start"}: ${esc(next.title)} →</a><a class="chip" href="#/roadmap">See the roadmap</a><a class="chip" href="#/timeline">Full timeline</a></div></div>
      <div class="stats">
        <div class="stat"><div class="n">${A.milestones.length}</div><div class="l">milestones, 1943 → 2026</div></div>
        <div class="stat"><div class="n">${nPapers}</div><div class="l">papers with core topics</div></div>
        <div class="stat"><div class="n">${nCode}</div><div class="l">Python + Rust code labs</div></div>
        <div class="stat"><div class="n">${nWhy}</div><div class="l">"why" questions</div></div>
      </div>
      <a class="card subj-banner" href="#/learn"><b>New: Subjects.</b> ${A.subjects.length} complete tracks (${A.subjects.reduce((t, s) => t + s.chapters.length, 0)} chapters): Python, linear algebra, calculus, probability, statistics, optimization, machine learning, deep learning, PyTorch & TensorFlow, NLP, generative AI, agentic AI, Rust, MLOps, with flashcards to recall everything →</a>
      <h2>How to use this atlas</h2>
      <div class="grid3">
        <div class="card"><h4>1 · Read a milestone</h4>Start with <b>Learn</b>, then open the <b>Papers</b> tab and skim the real paper alongside the "core topics" list. Breakthroughs are <mark>highlighted</mark>.</div>
        <div class="card"><h4>2 · Run the code</h4>Every lab has Python (the industry language) and Rust (the systems language for fast inference, tokenizers and serving). Type it out, do not paste it.</div>
        <div class="card"><h4>3 · Answer the whys</h4>Try to answer each "why" before you open it. If you can explain it to a friend, mark the milestone as learned.</div>
      </div>
      <h2>The six eras</h2><div class="grid2">`;
    A.eras.forEach((e) => {
      const ms = A.milestones.filter((m) => m.era === e.id);
      const first = ms[0];
      h += `<a class="card era-card" href="#/m/${first ? first.id : ""}"><div class="yrs">${esc(e.years)}</div><h3 style="margin:.2em 0">${esc(e.title)}</h3><div class="small muted" style="margin-bottom:6px">${ms.length} milestones</div><div class="small">${e.blurb}</div></a>`;
    });
    h += `</div><h2>The big picture in three charts</h2>`;
    h += A.pages.home_charts ? A.pages.home_charts.join("") : "";
    return h;
  }

  function timeline(filter) {
    const tags = ["all", ...A.eras.map((e) => e.id)];
    let h = `<div class="crumbs">Timeline</div><h1>The timeline of AI, 1943 → Dec 2026</h1><p class="lede">Gold dots are the turning points. Click any milestone to open its full lesson.</p>
    <div class="tl-filters">${tags.map((t) => `<button data-f="${t}" class="${(filter || "all") === t ? "active" : ""}">${t === "all" ? "All eras" : esc(A.eras.find((e) => e.id === t).title)}</button>`).join("")}</div><div class="tl">`;
    A.eras.forEach((e) => {
      if (filter && filter !== "all" && filter !== e.id) return;
      h += `<div class="tl-era">${esc(e.title)} · ${esc(e.years)}</div>`;
      A.milestones.filter((m) => m.era === e.id).forEach((m) => {
        h += `<div class="tl-item ${m.major ? "major" : ""}"><a class="card" href="#/m/${m.id}"><div class="y">${esc(m.date || m.year)}</div><b>${esc(m.title)}</b><div class="small muted">${m.short}</div><div class="meta-row">${(m.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}${done.has(m.id) ? `<span class="chip acc">✓ learned</span>` : ""}</div></a></div>`;
      });
    });
    return h + "</div>";
  }

  function milestone(m) {
    const idx = A.milestones.indexOf(m), prev = A.milestones[idx - 1], next = A.milestones[idx + 1];
    const era = A.eras.find((e) => e.id === m.era);
    const tabs = [];
    tabs.push(["learn", "Learn", (m.learn || "") + (m.breakthroughs ? `<h2>Breakthroughs to remember</h2>${m.breakthroughs.map((b) => `<div class="callout break"><span class="label">Breakthrough</span>${b}</div>`).join("")}` : "") + (m.charts || []).join("") + (m.demo ? `<div class="demo" id="demo-${m.id}"><h4>Try it: ${esc(m.demo.title)}</h4>${m.demo.html}</div>` : "")]);
    if (m.papers && m.papers.length) tabs.push(["papers", `Papers (${m.papers.length})`, m.papers.map((p) => `<div class="paper"><div class="ptitle"><a href="${p.url}" target="_blank" rel="noopener">${esc(p.title)} ↗</a></div><div class="pauth">${esc(p.authors)} · ${esc(p.venue || "")} ${p.year}</div>${p.core ? `<div class="small" style="margin-top:8px"><b>Core topics inside the paper</b></div><ul>${p.core.map((c) => `<li>${c}</li>`).join("")}</ul>` : ""}${p.helped ? `<div class="callout"><span class="label">How this paper moved the field</span>${p.helped}</div>` : ""}</div>`).join("")]);
    if (m.diagrams && m.diagrams.length) tabs.push(["arch", "Architecture", m.diagrams.map((d) => `<figure class="diagram">${d.svg}<figcaption>${d.caption || ""}</figcaption></figure>${d.after || ""}`).join("")]);
    if (m.code && m.code.length) tabs.push(["code", "Code (Py + Rust)", m.code.map((c) => `${c.intro ? `<h3>${esc(c.title)}</h3><p>${c.intro}</p>` : ""}${A.codeBlock(c)}`).join("") + (m.syntax ? `<h3>Syntax side by side</h3><div class="table-wrap"><table class="syntax-table"><thead><tr><th>Concept</th><th>Python</th><th>Rust</th><th>Notes</th></tr></thead><tbody>${m.syntax.map((r) => `<tr><td>${esc(r[0])}</td><td><code>${esc(r[1])}</code></td><td><code>${esc(r[2])}</code></td><td>${r[3] || ""}</td></tr>`).join("")}</tbody></table></div>` : "")]);
    if (m.scenario) tabs.push(["scenario", "Scenario", [].concat(m.scenario).map((s) => `<div class="scenario">${s}</div>`).join("")]);
    if (m.why && m.why.length) tabs.push(["why", `Why? (${m.why.length})`, `<p class="muted small">Answer in your head first, then open.</p>` + m.why.map(([q, a]) => `<details class="why"><summary>${q}</summary><div class="ans">${a}</div></details>`).join("")]);
    if (m.side && m.side.length) tabs.push(["side", "Side topics", `<div class="grid2">${m.side.map((s) => `<div class="card"><h4>${s.t}</h4><div class="small">${s.d}</div></div>`).join("")}</div>`]);

    let h = `<div class="crumbs"><a href="#/timeline">Timeline</a> › ${esc(era.title)} › ${esc(m.date || m.year)}</div>
      <h1>${esc(m.title)}</h1>
      <div class="meta-row"><span class="chip acc">${esc(m.date || m.year)}</span>${m.major ? `<span class="chip hot">Turning point</span>` : ""}${(m.tags || []).map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div>
      <p class="lede">${m.summary}</p>
      <button class="done-btn ${done.has(m.id) ? "on" : ""}" id="doneBtn">${done.has(m.id) ? "✓ Learned" : "Mark as learned"}</button>
      <div class="tabs" role="tablist">${tabs.map((t, i) => `<button role="tab" data-tab="${t[0]}" class="${i ? "" : "active"}">${t[1]}</button>`).join("")}</div>
      ${tabs.map((t, i) => `<section class="tab-panel" data-panel="${t[0]}" ${i ? "hidden" : ""}>${t[2]}</section>`).join("")}
      <div class="nav-foot">${prev ? `<a href="#/m/${prev.id}"><small>← Previous · ${prev.year}</small>${esc(prev.title)}</a>` : "<span></span>"}${next ? `<a class="next" href="#/m/${next.id}"><small>Next · ${next.year} →</small>${esc(next.title)}</a>` : `<a class="next" href="#/frontier"><small>Next →</small>Frontier models, Dec 2026</a>`}</div>`;
    return h;
  }

  function page(key, arg, sub) {
    const p = A.pages[key];
    if (!p || !p.render) return `<h1>Not found</h1><p><a href="#/">Go home</a></p>`;
    return p.render(arg, sub);
  }

  /* ---------- router ---------- */
  function route() {
    const hash = location.hash.replace(/^#\/?/, "");
    const [kind, arg, sub] = hash.split("/");
    let active = null;
    document.querySelectorAll(".topnav a").forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#/" + kind));
    if (!kind) main.innerHTML = home();
    else if (kind === "timeline") main.innerHTML = timeline(arg);
    else if (kind === "m" && A.byId(arg)) { const m = A.byId(arg); active = m.id; main.innerHTML = milestone(m); if (m.demo && m.demo.mount) m.demo.mount($("#demo-" + m.id)); document.title = m.title + " · AI Engineer Atlas"; }
    else { active = kind === "learn" && arg ? "learn/" + arg : kind; main.innerHTML = page(kind, arg, sub); const p = A.pages[kind]; if (p && p.mount) p.mount(main, arg, sub); }
    if (!kind || kind === "timeline") document.title = "AI Engineer Atlas: from 1943 to today";
    renderSidebar(active);
    side.classList.remove("open");
    if (!sub) window.scrollTo(0, 0);
    main.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);

  /* ---------- delegated UI events ---------- */
  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".tabs button");
    if (tab) {
      const key = tab.dataset.tab;
      main.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("active", b === tab));
      main.querySelectorAll(".tab-panel").forEach((p) => (p.hidden = p.dataset.panel !== key));
      return;
    }
    const cb = e.target.closest(".ct-head button[data-cb]");
    if (cb) {
      const id = cb.dataset.cb, lang = cb.dataset.lang;
      document.querySelectorAll(`[data-cb="${id}"]`).forEach((el) => {
        if (el.tagName === "BUTTON") el.classList.toggle("active", el.dataset.lang === lang);
        else el.hidden = el.dataset.lang !== lang;
      });
      return;
    }
    const cp = e.target.closest("button.copy");
    if (cp) {
      const pre = [...document.querySelectorAll(`pre[data-cb="${cp.dataset.copy}"]`)].find((p) => !p.hidden);
      navigator.clipboard && navigator.clipboard.writeText(pre.innerText).then(() => { cp.textContent = "Copied"; setTimeout(() => (cp.textContent = "Copy"), 1200); });
      return;
    }
    if (e.target.id === "doneBtn") {
      const id = location.hash.split("/")[2];
      done.has(id) ? done.delete(id) : done.add(id); saveDone();
      e.target.classList.toggle("on", done.has(id)); e.target.textContent = done.has(id) ? "✓ Learned" : "Mark as learned";
      renderSidebar(id);
      return;
    }
    const f = e.target.closest(".tl-filters button");
    if (f) { location.hash = "#/timeline/" + f.dataset.f; return; }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches("input[data-rm]")) {
      const s = new Set(A.store.get("roadmap", [])); e.target.checked ? s.add(e.target.dataset.rm) : s.delete(e.target.dataset.rm); A.store.set("roadmap", [...s]);
      const el = document.getElementById("rmProgress"); if (el && A.pages.roadmap.progress) el.innerHTML = A.pages.roadmap.progress();
    }
  });

  /* ---------- search ---------- */
  const strip = (h) => String(h || "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const index = [];
  A.milestones.forEach((m) => {
    index.push({ t: m.title, s: `${m.year} · milestone`, href: `#/m/${m.id}`, body: strip([m.short, m.summary, (m.tags || []).join(" "), m.learn].join(" ")).toLowerCase() });
    (m.papers || []).forEach((p) => index.push({ t: p.title, s: `Paper · ${p.authors} · ${p.year}`, href: `#/m/${m.id}`, body: strip(p.title + " " + p.authors + " " + (p.core || []).join(" ")).toLowerCase() }));
  });
  Object.entries(A.pages).forEach(([k, p]) => (p.index || []).forEach((it) => index.push({ t: it.t, s: it.s, href: it.href || `#/${k}`, body: strip(it.t + " " + (it.body || "")).toLowerCase() })));
  const input = $("#search"), box = $("#searchResults");
  let sel = 0;
  function doSearch() {
    const q = input.value.trim().toLowerCase();
    if (q.length < 2) { box.hidden = true; return; }
    const terms = q.split(/\s+/);
    const res = index.map((it) => {
      const tl = it.t.toLowerCase(); let score = 0;
      for (const t of terms) { if (tl.includes(t)) score += 5; else if (it.body.includes(t)) score += 1; else return null; }
      return [score, it];
    }).filter(Boolean).sort((a, b) => b[0] - a[0]).slice(0, 14);
    sel = 0;
    box.innerHTML = res.length ? res.map(([, it], i) => `<a href="${it.href}" class="${i ? "" : "sel"}">${esc(it.t)}<small>${esc(it.s)}</small></a>`).join("") : `<a>No matches</a>`;
    box.hidden = false;
  }
  input.addEventListener("input", doSearch);
  input.addEventListener("keydown", (e) => {
    const items = [...box.querySelectorAll("a[href]")];
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); sel = (sel + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length; items.forEach((a, i) => a.classList.toggle("sel", i === sel)); }
    if (e.key === "Enter" && items[sel]) { location.hash = items[sel].getAttribute("href"); box.hidden = true; input.blur(); }
    if (e.key === "Escape") { box.hidden = true; input.blur(); }
  });
  box.addEventListener("click", () => { box.hidden = true; });
  document.addEventListener("keydown", (e) => { if (e.key === "/" && document.activeElement !== input) { e.preventDefault(); input.focus(); } });
  document.addEventListener("click", (e) => { if (!e.target.closest(".search-wrap")) box.hidden = true; });

  route();
})();
