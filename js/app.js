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
  $("#menuBtn").onclick = () => { const open = side.classList.toggle("open"); $("#menuBtn").setAttribute("aria-expanded", String(open)); };
  const skip = $("#skipBtn"); if (skip) skip.onclick = () => main.focus();

  /* ---------- "More" menu in the top bar (a disclosure: button + list of links) ---------- */
  const MORE = ["explore", "roadmap", "tools", "frontier", "china", "side", "glossary"];
  const moreBtn0 = $("#moreBtn"), moreMenu = $("#moreMenu");
  function closeMore(focusBtn) { if (!moreBtn0) return; moreMenu.hidden = true; moreBtn0.setAttribute("aria-expanded", "false"); if (focusBtn) moreBtn0.focus(); }
  if (moreBtn0) {
    moreBtn0.onclick = () => { const open = moreMenu.hidden; moreMenu.hidden = !open; moreBtn0.setAttribute("aria-expanded", String(open)); if (open) { const a = moreMenu.querySelector("a"); if (a) a.focus(); } };
    document.addEventListener("click", (e) => { if (!moreMenu.hidden && !e.target.closest(".more-wrap")) closeMore(); });
    moreMenu.addEventListener("keydown", (e) => {
      const links = [...moreMenu.querySelectorAll("a")], i = links.indexOf(document.activeElement);
      if (e.key === "Escape") { e.preventDefault(); closeMore(true); }
      else if (e.key === "ArrowDown") { e.preventDefault(); links[(i + 1) % links.length].focus(); }
      else if (e.key === "ArrowUp") { e.preventDefault(); links[(i - 1 + links.length) % links.length].focus(); }
    });
    moreMenu.addEventListener("focusout", (e) => { if (!e.relatedTarget || !e.relatedTarget.closest || !e.relatedTarget.closest(".more-wrap")) setTimeout(() => { if (!moreMenu.contains(document.activeElement) && document.activeElement !== moreBtn0) closeMore(); }, 0); });
  }

  /* ---------- progress ---------- */
  const done = new Set(A.store.get("done", []));
  const saveDone = () => A.store.set("done", [...done]);

  /* ---------- sidebar ----------
     The sidebar follows where you are, so it stays short:
       - inside a subject it is that subject's course outline (chapters, and the steps of the open chapter),
         provided by the page itself (A.pages.learn.sidebar);
       - on the timeline and milestone pages it lists the milestones, era by era;
       - everywhere else it shows the coach links and the subjects, grouped and folded. */
  let lastSide = { active: null, kind: "", arg: "", sub: "", step: "" };
  function renderSidebar(activeId, kind = "", arg = "", sub = "", step = "") {
    lastSide = { active: activeId, kind, arg, sub, step };
    const p = A.pages[kind];
    const custom = p && p.sidebar ? p.sidebar(arg, sub, step) : null;
    let h = "";
    if (custom) h = custom;
    else {
      h = `<div class="era-title first">Your coach</div>`;
      [["", "⌂", "Dashboard"], ["curriculum", "☰", "Curriculum"], ["learn", "§", "Subjects"], ["play", "▶", "Playground"], ["recall", "↻", "Recall practice"], ["progress", "▤", "Progress"], ["news", "✉", "News"]]
        .forEach(([k, ic, t]) => (h += `<a href="#/${k}${k === "recall" ? "/all" : ""}" class="${activeId === k ? "active" : ""}"><span class="yr" aria-hidden="true">${ic}</span>${t}</a>`));
      const last = A.lesson && A.lesson.describe((A.store.get("last", null) || {}).href);
      if (last) h += `<a href="${esc(last.href)}" class="side-resume"><span class="yr" aria-hidden="true">▶</span><span><span class="small muted">Continue</span><br>${esc(last.title)}</span></a>`;
      if (kind === "timeline" || kind === "m") {
        const pct = Math.round((done.size / A.milestones.length) * 100);
        h += `<div class="progress-mini">History: ${done.size}/${A.milestones.length} milestones learned<div class="bar"><span style="width:${pct}%"></span></div></div>`;
        A.eras.forEach((e) => {
          h += `<div class="era-title">${esc(e.title)} · ${esc(e.years)}</div>`;
          A.milestones.filter((m) => m.era === e.id).forEach((m) => {
            h += `<a href="#/m/${m.id}" class="${m.id === activeId ? "active" : ""} ${done.has(m.id) ? "done" : ""}"><span class="yr">${m.year}</span><span>${esc(m.title)}</span></a>`;
          });
        });
      } else {
        h += `<div class="era-title">Subjects</div>`;
        (A.subjectGroups || []).forEach((g) => {
          const ss = A.subjects.filter((s) => s.group === g); if (!ss.length) return;
          const doneN = ss.filter((s) => { const [n, t] = A.subjectProgress(s); return n === t; }).length;
          h += `<details class="side-group"><summary>${esc(g)} <span class="small muted">${doneN}/${ss.length}</span></summary>`;
          ss.forEach((s) => { const [n, t] = A.subjectProgress(s); h += `<a href="#/learn/${s.id}" class="${n === t ? "done" : ""}"><span class="yr">${n}/${t}</span><span>${esc(s.title)}</span></a>`; });
          h += `</details>`;
        });
        h += `<div class="era-title">History</div><a href="#/timeline"><span class="yr" aria-hidden="true">⟶</span>Timeline: ${done.size}/${A.milestones.length} milestones</a>`;
      }
      h += `<div class="era-title">Beyond the lessons</div>`;
      [["explore", "Explore the atlas"], ["roadmap", "Your roadmap"], ["tools", "Tools & their evolution"], ["frontier", "Frontier models, Dec 2026"], ["china", "Chinese models: how they evolved"], ["side", "Side topics"], ["glossary", "Glossary"]]
        .forEach(([k, t]) => (h += `<a href="#/${k}" class="${activeId === k ? "active" : ""}"><span class="yr">→</span>${t}</a>`));
    }
    side.innerHTML = h;
    const act = side.querySelector("a.active");
    if (act) { const d = act.closest("details"); if (d) d.open = true; act.scrollIntoView({ block: "nearest" }); }
  }

  /* ---------- views ---------- */
  function explore() {
    const nPapers = A.milestones.reduce((s, m) => s + (m.papers || []).length, 0);
    const nChapters = A.subjects.reduce((t, s) => t + s.chapters.length, 0);
    const nCards = A.subjects.reduce((t, s) => t + s.chapters.reduce((u, c) => u + (c.recall || []).length + (c.why || []).length, 0), 0);
    const chDone = new Set(A.store.get("chapters", []));
    const last = A.store.get("last", null);
    const next = A.milestones.find((m) => !done.has(m.id)) || A.milestones[0];
    const subjPct = A.subjects.length ? Math.round((chDone.size / nChapters) * 100) : 0;
    const groupNotes = {
      "Foundations": "The maths and Python every model is built on.",
      "Computing & infrastructure": "How computers, networks, servers and clouds actually work.",
      "Core machine learning": "Classical ML, deep learning, frameworks and language models.",
      "Building with AI": "Generative AI products and agents.",
      "Engineering & systems": "Rust, MLOps and system design for production.",
      "Java & Spring": "Modern Java on the JVM and Spring Boot for backend services.",
    };
    let h = `<div class="hero home-hero explore"><div class="crumbs">Explore</div>
      <h1 class="explore-h">Explore the atlas</h1>
      <p class="lede">Everything you need to become an AI engineer, in one place. Learn the subjects from beginner to advanced, follow the history of AI from 1943 to today through its papers, and practise until you can recall it all. Python, Rust and Java throughout.</p>
      <div class="meta-row">
        ${last ? `<a class="chip acc" href="${esc(last.href)}">Continue: ${esc(last.title)} →</a>` : `<a class="chip acc" href="#/learn/${A.subj("python-core") ? "python-core" : "python"}">Start with Python →</a>`}
        <a class="chip" href="#/roadmap">Follow the roadmap</a><a class="chip" href="#/recall/all">Practise recall</a>
        <span class="chip">Press <kbd>/</kbd> to search everything</span></div></div>
      <div class="stats">
        <div class="stat"><div class="n">${A.subjects.length}</div><div class="l">subjects · ${nChapters} chapters</div></div>
        <div class="stat"><div class="n">${A.milestones.length}</div><div class="l">history milestones · ${nPapers} papers</div></div>
        <div class="stat"><div class="n">${nCards}</div><div class="l">recall cards</div></div>
        <div class="stat"><div class="n">${subjPct}%</div><div class="l">of chapters you have finished</div></div>
      </div>
      <h2 id="paths">Where do you want to go?</h2>
      <div class="hub">
        <a class="hub-card" href="#/curriculum"><b>Follow a curriculum</b><span>Programmes for AI, Python and Java backend engineers, with terms and assessments</span></a>
        <a class="hub-card" href="#/play"><b>Playground</b><span>Run Python in your browser and solve practice exercises</span></a>
        <a class="hub-card" href="#/news"><b>AI engineering news</b><span>Fresh articles from labs and engineering blogs, refreshed every 6 hours</span></a>
        <a class="hub-card" href="#/learn"><b>Learn a subject</b><span>${A.subjects.length} tracks from Python and maths to GPUs, cloud, LLMs and agents</span></a>
        <a class="hub-card" href="#/timeline"><b>Walk the history</b><span>${A.milestones.length} milestones, 1943 → 2026, with papers, diagrams and code</span></a>
        <a class="hub-card" href="#/roadmap"><b>Follow the roadmap</b><span>Phase-by-phase plan with projects and skills to tick off</span></a>
        <a class="hub-card" href="#/recall/all"><b>Practise recall</b><span>Flashcards across every subject; weak cards come first</span></a>
        <a class="hub-card" href="#/frontier"><b>What's happening now</b><span>Frontier models of Dec 2026, prices and trends</span></a>
        <a class="hub-card" href="#/china"><b>Chinese models</b><span>How DeepSeek, Qwen, Kimi, GLM and MiniMax evolved</span></a>
        <a class="hub-card" href="#/tools"><b>Tools compared</b><span>Frameworks, serving, vector DBs, agents and their timelines</span></a>
        <a class="hub-card" href="#/glossary"><b>Glossary</b><span>Every term in one line, linked to its lesson</span></a>
      </div>
      <h2>All subjects</h2>`;
    (A.subjectGroups || []).forEach((g, gi) => {
      const ss = A.subjects.filter((s) => s.group === g); if (!ss.length) return;
      h += `<div class="group-row"><div class="group-head"><span class="gnum">${gi + 1}</span><div><b>${esc(g)}</b><div class="small muted">${groupNotes[g] || ""}</div></div></div><div class="subj-tiles">`;
      ss.forEach((s) => {
        const [n, t] = A.subjectProgress(s);
        h += `<a class="subj-tile ${n === t ? "complete" : ""}" href="#/learn/${s.id}"><span class="ic">${esc(s.icon || "§")}</span><span class="nm">${esc(s.title)}</span><span class="pg">${n}/${t}</span><span class="bar"><span style="width:${Math.round((n / t) * 100)}%"></span></span></a>`;
      });
      h += `</div></div>`;
    });
    h += `<h2>The history of AI in six eras</h2><div class="grid3">`;
    A.eras.forEach((e) => {
      const ms = A.milestones.filter((m) => m.era === e.id);
      const first = ms[0];
      h += `<a class="card era-card" href="#/m/${first ? first.id : ""}"><div class="yrs">${esc(e.years)}</div><h3 style="margin:.2em 0">${esc(e.title)}</h3><div class="small muted">${ms.length} milestones · ${ms.filter((m) => done.has(m.id)).length} learned</div></a>`;
    });
    h += `</div><div class="meta-row"><a class="chip acc" href="#/m/${next.id}">${done.size ? "Next milestone" : "First milestone"}: ${esc(next.title)} →</a></div>
      <h2>How to use this atlas</h2>
      <div class="grid3">
        <div class="card"><h4>1 · Learn</h4>Pick a subject and go through one chapter at a time, one short step per screen. Type out the code yourself and run it.</div>
        <div class="card"><h4>2 · Connect</h4>Open the linked history milestones to see the papers where each idea came from.</div>
        <div class="card"><h4>3 · Recall</h4>Answer the questions without looking, then use Recall practice every few days. Mark chapters done as you go.</div>
      </div>
      <h2>The big picture in three charts</h2>`;
    h += A.pages.home_charts ? A.pages.home_charts.join("") : "";
    return h;
  }

  function home() { return A.curriculum ? A.curriculum.dashboard() : explore(); }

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

  function page(key, arg, sub, step) {
    const p = A.pages[key];
    if (!p || !p.render) return `<h1>Not found</h1><p><a href="#/">Go home</a></p>`;
    return p.render(arg, sub, step);
  }

  /* ---------- router ---------- */
  function route() {
    const hash = location.hash.replace(/^#\/?/, "");
    const [kind, arg, sub, step] = hash.split("/").map((x) => (x == null ? x : decodeURIComponent(x)));
    let active = null;
    document.querySelectorAll(".topnav a").forEach((a) => { const on = a.getAttribute("href") === "#/" + (kind || ""); a.classList.toggle("active", on); if (on) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    const moreBtn = $("#moreBtn"); if (moreBtn) moreBtn.classList.toggle("active", MORE.includes(kind));
    closeMore();
    if (!kind) { main.innerHTML = home(); active = ""; document.title = "Dashboard · AI Engineer Atlas"; }
    else if (kind === "explore") { main.innerHTML = explore(); active = "explore"; document.title = "Explore the atlas · AI Engineer Atlas"; }
    else if (kind === "timeline") { main.innerHTML = timeline(arg); document.title = "AI Engineer Atlas: from 1943 to today"; }
    else if (kind === "m" && A.byId(arg)) { const m = A.byId(arg); active = m.id; main.innerHTML = milestone(m); if (m.demo && m.demo.mount) m.demo.mount($("#demo-" + m.id)); document.title = m.title + " · AI Engineer Atlas"; A.store.set("last", { href: "#/m/" + arg, title: m.title }); }
    else { active = kind; main.innerHTML = page(kind, arg, sub, step); const p = A.pages[kind]; if (p && p.mount) p.mount(main, arg, sub, step); }
    renderSidebar(active, kind || "", arg || "", sub || "", step || "");
    side.classList.remove("open");
    window.scrollTo(0, 0);
    const focusEl = main.querySelector(".step-title") || main;
    focusEl.focus({ preventScroll: true });
  }
  window.addEventListener("hashchange", route);

  /* ---------- delegated UI events ---------- */
  document.addEventListener("click", (e) => {
    const tab = e.target.closest(".tabs button[data-tab]");
    if (tab) {
      /* Each tab bar only switches its own panels, so a page can have more than one. */
      const bar = tab.closest(".tabs"), btns = [...bar.querySelectorAll("button[data-tab]")], keys = new Set(btns.map((b) => b.dataset.tab)), key = tab.dataset.tab;
      btns.forEach((b) => { b.classList.toggle("active", b === tab); b.setAttribute("aria-selected", String(b === tab)); });
      main.querySelectorAll(".tab-panel").forEach((p) => { if (keys.has(p.dataset.panel)) p.hidden = p.dataset.panel !== key; });
      return;
    }
    if (e.target.id === "doneBtn") {
      const id = location.hash.split("/")[2];
      if (done.has(id)) done.delete(id);
      else { done.add(id); const m = A.byId(id); A.track("milestone", 1, { label: m ? `Learned ${m.title}` : "Learned a milestone", href: "#/m/" + id }); }
      saveDone();
      e.target.classList.toggle("on", done.has(id)); e.target.textContent = done.has(id) ? "✓ Learned" : "Mark as learned";
      renderSidebar(id, "m", id);
      return;
    }
    const f = e.target.closest(".tl-filters button[data-f]");
    if (f) { location.hash = "#/timeline/" + f.dataset.f; return; }
  });
  document.addEventListener("change", (e) => {
    if (e.target.matches("input[data-rm]")) {
      const s = new Set(A.store.get("roadmap", [])); e.target.checked ? s.add(e.target.dataset.rm) : s.delete(e.target.dataset.rm); A.store.set("roadmap", [...s]);
      const el = document.getElementById("rmProgress"); if (el && A.pages.roadmap.progress) el.innerHTML = A.pages.roadmap.progress();
    }
  });

  /* Re-render the sidebar when progress changes (a chapter marked done, a quiz answered, an exercise solved). */
  document.addEventListener("atlas:progress", () => { const l = lastSide; renderSidebar(l.active, l.kind, l.arg, l.sub, l.step); });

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
