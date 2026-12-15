/* The learning coach: dashboard (#/), curriculum (#/curriculum[/id]), playground (#/play),
   progress (#/progress) and the AI engineering news feed (#/news). Everything is stored in this
   browser under the "atlas:" prefix. */
(function () {
  const A = window.ATLAS, esc = A.esc, S = A.stats;
  const obj = (k) => A.store.get(k, {}) || {};
  const doneSet = () => new Set(A.store.get("chapters", []));
  const chKey = (s, c) => s.id + "/" + c.id;
  const fmt = (n) => Number(n || 0).toLocaleString("en-US");
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
  const plural = (n, w, ws) => `${fmt(n)} ${n === 1 ? w : ws || w + "s"}`;
  const lessonHref = (s, c, step) => (A.lesson ? A.lesson.href(s, c, step) : `#/learn/${s.id}/${c.id}`);
  /* Where a chapter link should land: the overview if it has not been opened yet, otherwise the step where the learner stopped. */
  const chapterHref = (s, c) => (A.lesson && (A.store.get("modPos", {}) || {})[chKey(s, c)] ? A.lesson.href(s, c, A.lesson.resume(s, c)) : lessonHref(s, c));
  const findChapter = (key) => { const [sid, cid] = String(key).split("/"); const s = A.subj(sid); const c = s && s.chapters.find((x) => x.id === cid); return c ? { s, c, key: sid + "/" + cid } : null; };

  A.ago = function (when, now = new Date()) {
    const d = when instanceof Date ? when : new Date(when);
    if (isNaN(d)) return "";
    const s = Math.round((now - d) / 1000);
    if (s < 45) return "just now";
    const m = Math.round(s / 60); if (m < 60) return `${m} minute${m === 1 ? "" : "s"} ago`;
    const h = Math.round(m / 60); if (h < 24) return `${h} hour${h === 1 ? "" : "s"} ago`;
    const days = Math.round(h / 24); if (days === 1) return "yesterday"; if (days < 30) return `${days} days ago`;
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  };

  /* ---------- curriculum maths ---------- */
  const C = (A.curriculum = {});
  C.enrolled = () => { const id = A.store.get("program", null); return id ? A.prog(id) : null; };
  C.termSubjects = (t) => (t.subjects || []).map((id) => A.subj(id)).filter(Boolean);
  C.term = function (t) {
    const ss = C.termSubjects(t);
    const r = { subjects: ss.map((s) => ({ s, st: A.learnStats.subject(s) })), chapters: 0, done: 0, quizTotal: 0, quizCorrect: 0, quizAnswered: 0, exTotal: 0, exSolved: 0 };
    r.subjects.forEach(({ st }) => { r.chapters += st.chapters; r.done += st.done; r.quizTotal += st.quizTotal; r.quizCorrect += st.quizCorrect; r.quizAnswered += st.quizAnswered; r.exTotal += st.exTotal; r.exSolved += st.exSolved; });
    r.hours = Math.round(r.chapters * 1.5);
    const a = t.assess || { chapters: "all" }, checks = [];
    if (a.chapters) checks.push({ label: a.chapters === "all" ? "Finish every chapter" : `Finish ${a.chapters} chapters`, value: `${r.done} of ${r.chapters}`, ok: r.chapters > 0 && r.done >= (a.chapters === "all" ? r.chapters : a.chapters) });
    if (a.quiz && r.quizTotal) { const sc = pct(r.quizCorrect, r.quizTotal); checks.push({ label: `Score at least ${a.quiz}% across the term's quizzes`, value: `${sc}% (${r.quizCorrect} of ${r.quizTotal} correct)`, ok: sc >= a.quiz }); }
    if (a.exercises && r.exTotal) { const need = a.exercises === "all" ? r.exTotal : Math.min(r.exTotal, a.exercises); checks.push({ label: a.exercises === "all" ? "Solve every practice exercise" : `Solve ${need} practice exercises`, value: `${r.exSolved} of ${r.exTotal}`, ok: r.exSolved >= need }); }
    r.checks = checks;
    r.complete = r.chapters > 0 && checks.every((c) => c.ok);
    r.started = r.done > 0 || r.quizAnswered > 0 || r.exSolved > 0;
    r.status = r.complete ? "Completed" : r.started ? "In progress" : "Not started";
    r.pct = pct(r.done, r.chapters);
    return r;
  };
  C.program = function (p) {
    const terms = (p.terms || []).map((t) => ({ t, r: C.term(t) }));
    const chapters = terms.reduce((n, x) => n + x.r.chapters, 0), done = terms.reduce((n, x) => n + x.r.done, 0);
    const withSubjects = terms.filter((x) => x.r.chapters > 0);
    return { terms, chapters, done, pct: pct(done, chapters), hours: Math.round(chapters * 1.5), complete: withSubjects.length > 0 && withSubjects.every((x) => x.r.complete), subjects: new Set(terms.flatMap((x) => x.r.subjects.map((y) => y.s.id))).size };
  };
  C.next = function (p) {
    const d = doneSet();
    for (const t of p.terms || []) for (const s of C.termSubjects(t)) for (const c of s.chapters) if (!d.has(chKey(s, c))) return { s, c, t, key: chKey(s, c) };
    return null;
  };

  /* ---------- small visual pieces ---------- */
  function ring(value, goal) {
    const r = 42, circ = 2 * Math.PI * r, f = Math.min(1, goal ? value / goal : 0);
    return `<svg class="ring" viewBox="0 0 100 100" role="img" aria-label="${fmt(value)} of ${fmt(goal)} XP today"><circle cx="50" cy="50" r="${r}" class="ring-bg"/><circle cx="50" cy="50" r="${r}" class="ring-fg ${f >= 1 ? "full" : ""}" stroke-dasharray="${(circ * f).toFixed(1)} ${circ.toFixed(1)}" transform="rotate(-90 50 50)"/><text x="50" y="47" text-anchor="middle" class="ring-n">${fmt(value)}</text><text x="50" y="64" text-anchor="middle" class="ring-l">of ${fmt(goal)} XP</text></svg>`;
  }
  C.heatmap = function (weeks = 26) {
    const act = S.activity(), goal = S.goal(), today = new Date();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const start = A.addDays(end, -(weeks * 7 - 1) - end.getDay());
    const cell = 12, gap = 3, left = 28, top = 16;
    const cols = Math.ceil((A.daysAgo(A.dayKey(start), end) + 1) / 7);
    const W = left + cols * (cell + gap), H = top + 7 * (cell + gap);
    let s = `<svg class="heatmap" viewBox="0 0 ${W} ${H}" role="img" aria-label="Activity over the last ${weeks} weeks">`;
    ["Mon", "Wed", "Fri"].forEach((l, i) => (s += `<text x="0" y="${top + (i * 2 + 1) * (cell + gap) + cell - 2}" class="hm-l">${l}</text>`));
    let lastMonth = -1, active = 0, total = 0;
    for (let i = 0; ; i++) {
      const d = A.addDays(start, i); if (d > end) break;
      const col = Math.floor(i / 7), row = d.getDay(), k = A.dayKey(d), xp = (act[k] || {}).xp || 0;
      if (xp > 0) { active++; total += xp; }
      if (row === 0 && d.getMonth() !== lastMonth) { lastMonth = d.getMonth(); s += `<text x="${left + col * (cell + gap)}" y="10" class="hm-l">${d.toLocaleDateString("en-GB", { month: "short" })}</text>`; }
      const lv = xp <= 0 ? 0 : xp < goal / 2 ? 1 : xp < goal ? 2 : xp < goal * 2 ? 3 : 4;
      s += `<rect x="${left + col * (cell + gap)}" y="${top + row * (cell + gap)}" width="${cell}" height="${cell}" rx="2" class="hm${lv}"><title>${d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}: ${fmt(xp)} XP</title></rect>`;
    }
    s += `</svg>`;
    return `<div class="hm-wrap">${s}</div><div class="hm-foot small muted"><span>${plural(active, "active day")} and ${fmt(total)} XP in the last ${weeks} weeks</span><span class="hm-legend" aria-hidden="true">Less <i class="hm0"></i><i class="hm1"></i><i class="hm2"></i><i class="hm3"></i><i class="hm4"></i> More</span></div>`;
  };

  const KIND = { chapter: ["✓", "Finished a chapter"], exercise: ["⌨", "Solved an exercise"], quiz: ["?", "Correct quiz answer"], card: ["↻", "Recall cards"], run: ["▶", "Ran code"], milestone: ["★", "Learned a milestone"], focus: ["◷", "Focus minutes"], news: ["✉", "Read the news"] };
  function activityList(n) {
    const ev = (A.store.get("events", []) || []).slice(-n).reverse();
    if (!ev.length) return `<p class="small muted">Nothing yet. Your chapters, quizzes, exercises and focus sessions will appear here.</p>`;
    return `<ul class="feed">${ev.map((e) => {
      const k = KIND[e.kind] || ["•", e.kind];
      const label = e.label || k[1];
      const count = e.n > 1 ? ` <span class="muted">×${fmt(e.n)}</span>` : "";
      const href = /^#\//.test(e.href || "") ? e.href : "";
      return `<li><span class="feed-ic k-${esc(e.kind)}" aria-hidden="true">${k[0]}</span><span class="feed-t">${href ? `<a href="${esc(href)}">${esc(label)}</a>` : esc(label)}${count}</span><span class="feed-when small muted">${esc(A.ago(e.at))}</span></li>`;
    }).join("")}</ul>`;
  }

  /* ---------- today's plan ---------- */
  const DUE = [1, 3, 7, 21, 60];
  C.plan = function () {
    const items = [], d = doneSet(), today = S.today(), seenKeys = new Set();
    const add = (it) => { if (it.key && seenKeys.has(it.key)) return; if (it.key) seenKeys.add(it.key); items.push(it); };
    const p = C.enrolled();
    const last = A.store.get("last", null);
    if (last && /^#\/learn\/[^/]+\/[^/]+(\/[^/]+)?$/.test(last.href || "")) {
      const f = findChapter(last.href.slice(8));
      if (f && !d.has(f.key)) { const ds = A.lesson && A.lesson.describe(last.href); add({ key: f.key, ic: "▶", title: `Continue “${f.c.title}”`, sub: ds && ds.st && ds.st.kind !== "start" ? `${f.s.title}. You stopped at “${ds.st.title.replace(/<[^>]+>/g, "")}”.` : `${f.s.title}. Pick up where you left off.`, href: last.href }); }
    } else if (last && /^#\/learn\/[^/]+$/.test(last.href || "")) {
      const s = A.subj(last.href.slice(8)); const c = s && s.chapters.find((x) => !d.has(chKey(s, x)));
      if (c) add({ key: chKey(s, c), ic: "▶", title: `Continue ${s.title}: “${c.title}”`, sub: "The next unfinished chapter in the subject you opened last.", href: chapterHref(s, c) });
    }
    if (p) {
      const nx = C.next(p);
      if (nx) add({ key: nx.key, ic: "→", title: `Next in ${p.title}: “${nx.c.title}”`, sub: `${nx.s.title}, ${nx.t.title.replace(/^.*·\s*/, "")}. About 1.5 hours.`, href: chapterHref(nx.s, nx.c) });
    }
    const dates = obj("chapterDates"), due = [];
    Object.entries(dates).forEach(([k, day]) => { const n = A.daysAgo(day); if (DUE.includes(n) && d.has(k)) { const f = findChapter(k); if (f) due.push({ f, n }); } });
    due.sort((a, b) => a.n - b.n).slice(0, 2).forEach(({ f, n }) => {
      const hasQuiz = (f.c.quiz || []).length > 0;
      add({ key: "review:" + f.key, ic: "↻", title: `Review “${f.c.title}”`, sub: `You finished it ${n === 1 ? "yesterday" : n + " days ago"}. A short ${hasQuiz ? "quiz retry" : "flashcard round"} now makes it stick (spaced repetition).`, href: hasQuiz ? lessonHref(f.s, f.c, "quiz") : "#/recall/" + f.s.id });
    });
    let weakest = null;
    A.subjects.forEach((s) => { const st = A.learnStats.subject(s); if (st.quizAnswered >= 3 && st.accuracy < 70 && (!weakest || st.accuracy < weakest.st.accuracy)) weakest = { s, st }; });
    if (weakest) {
      const quiz = obj("quiz");
      const c = weakest.s.chapters.find((ch) => (ch.quiz || []).some((q, i) => { const r = quiz[`${chKey(weakest.s, ch)}/${i}`]; return r && !r.correct; })) || weakest.s.chapters[0];
      add({ key: "weak:" + weakest.s.id, ic: "!", title: `Strengthen ${weakest.s.title}`, sub: `Your quiz accuracy there is ${weakest.st.accuracy}%. Re-read “${c.title}” and retry its quiz.`, href: (c.quiz || []).length ? lessonHref(weakest.s, c, "quiz") : lessonHref(weakest.s, c) });
    }
    const solved = obj("solved"), exs = A.learnStats.exercises().filter((e) => !solved[e.key]);
    if (exs.length) {
      const prefer = new Set([...(p ? p.terms.flatMap((t) => t.subjects) : []), last && last.href ? String(last.href).split("/")[2] : ""]);
      const ex = exs.find((e) => d.has(chKey(e.s, e.c))) || exs.find((e) => prefer.has(e.s.id)) || exs[0];
      add({ key: "ex:" + ex.key, ic: "⌨", title: `Solve “${ex.x.t}”`, sub: `A practice exercise in ${ex.s.title} › ${ex.c.title}. Worth 30 XP.`, href: lessonHref(ex.s, ex.c, "ex" + (ex.i + 1)) });
    }
    add({ key: "news", ic: "✉", title: "Skim today's AI engineering news", sub: "Five minutes on what changed in models, tools and the job.", href: "#/news", done: (today.news || 0) > 0 });
    if (items.length < 5) add({ key: "cards", ic: "↻", title: "Answer 10 recall cards", sub: `${fmt(Math.min(10, today.card || 0))} of 10 done today.`, href: "#/recall/all", done: (today.card || 0) >= 10 });
    if (items.length < 5) add({ key: "focus", ic: "◷", title: "Do one 25-minute focus session", sub: "Use the focus timer on this page, then take a five minute break.", href: "", done: (today.focus || 0) >= 25 });
    return items.slice(0, 5);
  };

  /* ---------- dashboard (#/) ---------- */
  function greeting() { const h = new Date().getHours(); return h < 5 ? "Working late" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening"; }
  function statsBlock() {
    const xp = S.totalXp(), lv = S.level(xp), t = S.today(), streak = S.streak(), best = S.bestStreak();
    const nCh = A.subjects.reduce((n, s) => n + s.chapters.length, 0), done = doneSet().size;
    const q = A.learnStats.quizOverall(), exAll = A.learnStats.exercises(), solved = obj("solved"), nSolved = exAll.filter((e) => solved[e.key]).length;
    return `<div class="coach-level"><div class="lv-badge" aria-hidden="true">${lv.level}</div><div class="lv-body"><div><b>Level ${lv.level}</b> <span class="muted small">· ${fmt(xp)} XP total</span></div><div class="bar lv-bar" role="progressbar" aria-label="Progress to level ${lv.level + 1}" aria-valuemin="0" aria-valuemax="${lv.need}" aria-valuenow="${lv.into}"><span style="width:${lv.pct}%"></span></div><div class="small muted">${fmt(lv.next - xp)} XP to level ${lv.level + 1}. Each level needs 100 XP more than the last.</div></div></div>
      <div class="coach-stats">
        <div class="stat ring-stat">${ring(t.xp, t.goal)}<div class="l">${t.xp >= t.goal ? "Daily goal reached. Well done." : `Today's goal: ${fmt(t.goal)} XP`}</div></div>
        <div class="stat"><div class="n">${fmt(streak)}<span class="unit"> day${streak === 1 ? "" : "s"}</span></div><div class="l">streak${best > streak ? ` · best ${fmt(best)}` : ""}</div></div>
        <div class="stat"><div class="n">${fmt(done)}</div><div class="l">of ${fmt(nCh)} chapters done</div></div>
        <div class="stat"><div class="n">${q.accuracy == null ? "–" : q.accuracy + "%"}</div><div class="l">quiz accuracy${q.answered ? ` · ${plural(q.answered, "answer")}` : ""}</div></div>
        <div class="stat"><div class="n">${fmt(nSolved)}</div><div class="l">of ${fmt(exAll.length)} exercises solved</div></div>
      </div>`;
  }
  /* The one big "continue" button: the exact step the learner stopped at. */
  function resumeCard() {
    const last = A.store.get("last", null), d = A.lesson && last && A.lesson.describe(last.href);
    if (d && d.c && !(d.progress && d.progress.finished && d.st.kind === "finish")) return `<a class="resume-card big" href="${esc(d.href)}"><span class="rc-ic" aria-hidden="true">▶</span><span class="rc-body"><span class="rc-k">Continue where you left off</span><b>${esc(d.title)}</b><span class="small muted">${esc(d.sub)}</span>${d.progress ? `<span class="bar"><span style="width:${d.progress.pct}%"></span></span>` : ""}</span></a>`;
    const p = C.enrolled(), nx = p && C.next(p);
    if (nx) return `<a class="resume-card big" href="${esc(chapterHref(nx.s, nx.c))}"><span class="rc-ic" aria-hidden="true">▶</span><span class="rc-body"><span class="rc-k">Next in your programme</span><b>${esc(nx.c.title)}</b><span class="small muted">${esc(nx.s.title)} · ${esc(nx.t.title)}</span></span></a>`;
    if (last && last.href) return `<a class="resume-card big" href="${esc(last.href)}"><span class="rc-ic" aria-hidden="true">▶</span><span class="rc-body"><span class="rc-k">Continue where you left off</span><b>${esc(last.title || "")}</b></span></a>`;
    return "";
  }
  function isNewLearner() { return !S.totalXp() && !doneSet().size && !A.store.get("program", null) && !(A.store.get("done", []) || []).length; }
  C.dashboard = function () {
    const p = C.enrolled();
    let h = `<section class="coach" aria-labelledby="coachTitle"><div class="crumbs">Your learning coach</div>`;
    if (isNewLearner()) {
      h += `<h1 id="coachTitle">Welcome to AI Engineer Atlas</h1>
        <p class="lede">This is your learning coach. Pick a curriculum and it will plan each day for you: the next chapter, a quiz to check yourself, practice you can run right here in the browser, and reviews timed so you remember what you learned.</p>
        ${resumeCard()}
        <div class="start-card"><h2>Start by choosing a curriculum</h2><div class="grid2">${A.programs.map((pr) => { const ps = C.program(pr); return `<a class="card prog-mini" href="#/curriculum/${esc(pr.id)}"><b>${esc(pr.title)}</b>${pr.main ? ` <span class="chip acc">Recommended</span>` : ""}<span class="small">${esc(pr.summary)}</span><span class="small muted">${plural(pr.terms.length, "term")} · about ${fmt(ps.hours)} hours</span></a>`; }).join("")}</div>
        <div class="meta-row"><a class="chip acc" href="#/curriculum">Compare all programmes →</a><a class="chip" href="#/play">Or try the Python playground first</a><a class="chip" href="#/learn">Browse every subject</a></div></div>`;
    } else {
      h += `<h1 id="coachTitle">${greeting()}. ${p ? `You are studying ${esc(p.title)}.` : "Let's keep going."}</h1>
        ${p ? (() => { const ps = C.program(p); return `<div class="prog-strip"><a href="#/curriculum/${esc(p.id)}">${esc(p.title)}</a><div class="bar"><span style="width:${ps.pct}%"></span></div><span class="small muted">${ps.pct}% · ${fmt(ps.done)} of ${fmt(ps.chapters)} chapters</span></div>`; })() : `<p class="small"><a href="#/curriculum">Choose a curriculum</a> so the coach can plan your next chapters.</p>`}
        ${resumeCard()}
        <div id="coachStats">${statsBlock()}</div>`;
    }
    const plan = isNewLearner() ? [
      { ic: "1", title: "Choose a curriculum", sub: "The AI Engineer programme is the main path. You can switch at any time.", href: "#/curriculum" },
      { ic: "2", title: "Start your first chapter", sub: "Core Python starts from zero. Each chapter is a short series of steps, one idea per screen, with examples you can run.", href: A.subj("python-core") ? lessonHref(A.subj("python-core"), A.subj("python-core").chapters[0]) : "#/learn" },
      { ic: "3", title: "Run some Python in the playground", sub: "Edit any example and press Run. Nothing to install.", href: "#/play" },
      { ic: "4", title: "Skim the AI engineering news", sub: "See what changed this week in models and tools.", href: "#/news" },
    ] : C.plan();
    h += `<div class="coach-cols"><div><h2 class="h-small">Today's plan</h2><ol class="plan">${plan.map((it) => `<li class="${it.done ? "done" : ""}"><span class="plan-ic" aria-hidden="true">${it.done ? "✓" : esc(it.ic)}</span><div>${it.href ? `<a href="${esc(it.href)}">${esc(it.title)}</a>` : `<b>${esc(it.title)}</b>`}${it.done ? ` <span class="sr-only">(done)</span>` : ""}<div class="small muted">${esc(it.sub)}</div></div></li>`).join("")}</ol></div>
      <div id="focus">${focusHtml()}</div></div>
      <h2 class="h-small">Shortcuts</h2><div class="hub mini-hub"><a class="hub-card" href="#/learn"><b>Subjects</b><span>${A.subjects.length} subjects, one chapter at a time</span></a><a class="hub-card" href="#/play"><b>Playground</b><span>Run Python and solve exercises</span></a><a class="hub-card" href="#/progress"><b>Progress</b><span>Activity, XP, notes and settings</span></a><a class="hub-card" href="#/recall/all"><b>Recall</b><span>Flashcards, weakest first</span></a><a class="hub-card" href="#/explore"><b>Explore the atlas</b><span>History, roadmap, models and tools</span></a></div></section>`;
    return h;
  };

  /* ---------- focus timer (keeps running while you move around the site) ---------- */
  const FOCUS = 25 * 60;
  const focus = { left: FOCUS, running: false, timer: null, acc: 0, msg: "" };
  const mmss = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
  function focusHtml() {
    return `<div class="focus-card"><h2 class="h-small">Focus timer</h2><div class="focus-time" data-focus-time aria-hidden="true">${mmss(focus.left)}</div>
      <div class="focus-btns"><button type="button" class="btn" data-focus="toggle">${focus.running ? "Pause" : focus.left < FOCUS ? "Resume" : "Start 25 minutes"}</button><button type="button" class="btn ghost" data-focus="reset">Reset</button></div>
      <p class="small muted" data-focus-msg aria-live="polite">${esc(focus.msg || "One focused block of 25 minutes, then a 5 minute break. Every focused minute earns 1 XP.")}</p></div>`;
  }
  function focusPaint() {
    document.querySelectorAll("[data-focus-time]").forEach((el) => (el.textContent = mmss(focus.left)));
    document.querySelectorAll('[data-focus="toggle"]').forEach((b) => (b.textContent = focus.running ? "Pause" : focus.left < FOCUS ? "Resume" : "Start 25 minutes"));
    document.querySelectorAll("[data-focus-msg]").forEach((el) => { if (focus.msg) el.textContent = focus.msg; });
  }
  function focusTick() {
    focus.left--; focus.acc++;
    if (focus.acc >= 60) { focus.acc -= 60; A.track("focus", 1, { label: "Focus session", href: "#/" }); }
    if (focus.left <= 0) { clearInterval(focus.timer); focus.running = false; focus.left = FOCUS; focus.acc = 0; focus.msg = "Session complete. Stand up, stretch and take a 5 minute break."; }
    focusPaint();
  }
  C.focus = focus;
  document.addEventListener("click", (e) => {
    const b = e.target.closest("[data-focus]"); if (!b) return;
    if (b.dataset.focus === "toggle") {
      if (focus.running) { clearInterval(focus.timer); focus.running = false; focus.msg = "Paused."; }
      else { focus.running = true; focus.msg = "Focusing. Close other tabs and silence notifications."; focus.timer = setInterval(focusTick, 1000); }
    } else { clearInterval(focus.timer); focus.running = false; focus.left = FOCUS; focus.acc = 0; focus.msg = "Timer reset."; }
    focusPaint();
  });
  document.addEventListener("atlas:track", () => { const el = document.getElementById("coachStats"); if (el) el.innerHTML = statsBlock(); });

  /* ---------- curriculum pages ---------- */
  const statusChip = (r) => `<span class="chip ${r.complete ? "good" : r.started ? "acc" : ""}">${r.status}</span>`;
  function curriculumList() {
    const cur = A.store.get("program", null);
    let h = `<div class="crumbs">Curriculum</div><h1>Curriculum: structured programmes with tracking</h1>
      <p class="lede">Each programme walks through the subjects in a sensible order, term by term, with goals, a capstone project and a clear rule for when a term is complete. Enrol in one and the dashboard plans your days around it. Your progress is computed from the chapters you mark done, your quiz answers and the exercises you solve.</p>
      <div class="callout"><span class="label">How terms are assessed</span>A term is complete when you have finished every chapter in it, scored at least 80 percent across its quiz questions, and solved its practice exercises. Hours are estimated at 1.5 hours per chapter, including the quiz and practice.</div><div class="grid2">`;
    A.programs.forEach((p) => {
      const ps = C.program(p);
      h += `<div class="card prog-card ${cur === p.id ? "enrolled" : ""}"><div class="prog-top"><h3><a href="#/curriculum/${esc(p.id)}">${esc(p.title)}</a></h3>${cur === p.id ? `<span class="chip acc">Enrolled</span>` : p.main ? `<span class="chip">Main programme</span>` : ""}${ps.complete ? `<span class="chip good">Completed</span>` : ""}</div>
        <p class="small">${esc(p.summary)}</p><div class="small muted">${plural(p.terms.length, "term")} · ${plural(ps.subjects, "subject")} · ${plural(ps.chapters, "chapter")} · about ${fmt(ps.hours)} hours</div>
        <div class="bar"><span style="width:${ps.pct}%"></span></div><div class="small muted">${ps.pct}% complete</div>
        <div class="meta-row"><a class="btn small-btn" href="#/curriculum/${esc(p.id)}">View programme</a>${cur === p.id ? "" : `<button type="button" class="btn ghost small-btn" data-enrol="${esc(p.id)}">Start this programme</button>`}</div></div>`;
    });
    return h + `</div>`;
  }
  function curriculumOne(p) {
    const ps = C.program(p), cur = A.store.get("program", null) === p.id, nx = C.next(p), since = A.store.get("programSince", null);
    let h = `<div class="crumbs"><a href="#/curriculum">Curriculum</a> › ${esc(p.title)}</div><h1>${esc(p.title)}</h1><p class="lede">${esc(p.summary)}</p>
      <div class="meta-row">${cur ? `<span class="chip acc">Enrolled${since ? " since " + esc(since) : ""}</span><button type="button" class="linkbtn small" data-unenrol>Leave this programme</button>` : `<button type="button" class="btn" data-enrol="${esc(p.id)}">Start this programme</button>`}</div>
      <div class="stats"><div class="stat"><div class="n">${ps.pct}%</div><div class="l">complete</div></div><div class="stat"><div class="n">${p.terms.length}</div><div class="l">terms</div></div><div class="stat"><div class="n">${fmt(ps.chapters)}</div><div class="l">chapters · ${fmt(ps.done)} done</div></div><div class="stat"><div class="n">${fmt(ps.hours)}</div><div class="l">estimated hours</div></div></div>
      <div class="bar big-bar"><span style="width:${ps.pct}%"></span></div>`;
    if (ps.complete) h += `<div class="callout works"><span class="label">Programme complete</span>You have completed every term of ${esc(p.title)}. Keep your knowledge fresh with recall practice, and build the capstones into a portfolio.</div>`;
    else if (nx) h += `<div class="callout next-up"><span class="label">Next up</span><a href="${esc(chapterHref(nx.s, nx.c))}"><b>${esc(nx.c.title)}</b></a> in ${esc(nx.s.title)} (${esc(nx.t.title)})${nx.c.lead ? `<div class="small">${nx.c.lead}</div>` : ""}</div>`;
    h += `<div class="grid2"><div><h3>Who it is for</h3><p>${esc(p.audience || "")}</p></div><div><h3>By the end you can</h3><ul class="outcomes">${(p.outcomes || []).map((o) => `<li>${esc(o)}</li>`).join("")}</ul></div></div>`;
    /* Terms are tabs, so the page shows one term at a time. It opens on the first term that is not complete. */
    let open = ps.terms.findIndex((x) => x.r.chapters > 0 && !x.r.complete); if (open < 0) open = 0;
    h += `<h2>Terms</h2><div class="tabs term-tabs" role="tablist">${ps.terms.map(({ t, r }, i) => `<button role="tab" data-tab="term${i}" class="${i === open ? "active" : ""}" aria-selected="${i === open}"><span class="tt-n">${r.complete ? "✓" : i + 1}</span>${esc(t.title.replace(/^Term\s*\d+\s*[·:-]\s*/i, ""))}</button>`).join("")}</div>`;
    ps.terms.forEach(({ t, r }, i) => {
      h += `<section class="tab-panel term ${r.complete ? "complete" : ""}" data-panel="term${i}" ${i === open ? "" : "hidden"}>`;
      h += `<div class="term-inner"><div class="term-head"><div><div class="ch-num">${esc(t.weeks || "")}</div><h2>${esc(t.title)}</h2></div>${statusChip(r)}</div>
        <div class="bar"><span style="width:${r.pct}%"></span></div><div class="small muted">${fmt(r.done)} of ${fmt(r.chapters)} chapters · about ${fmt(r.hours)} hours</div>
        ${t.goals ? `<h4>Goals</h4><ul>${t.goals.map((g) => `<li>${esc(g)}</li>`).join("")}</ul>` : ""}
        <h4>Subjects, in order</h4>`;
      if (!r.subjects.length) h += `<p class="small muted">The subjects for this term are not available in this copy of the atlas yet.</p>`;
      else h += `<div class="table-wrap"><table class="term-table"><thead><tr><th>Subject</th><th>Chapters</th><th>Quiz</th><th>Exercises</th><th>Hours</th></tr></thead><tbody>${r.subjects.map(({ s, st }) => `<tr><td><a href="#/learn/${s.id}">${esc(s.title)}</a></td><td>${st.done}/${st.chapters}</td><td>${st.quizTotal ? `${pct(st.quizCorrect, st.quizTotal)}%` : "–"}</td><td>${st.exTotal ? `${st.exSolved}/${st.exTotal}` : "–"}</td><td>${fmt(Math.round(st.chapters * 1.5))}</td></tr>`).join("")}</tbody></table></div>`;
      h += `${t.capstone ? `<div class="scenario"><span class="label">Capstone project</span>${esc(t.capstone)}</div>` : ""}
        <h4>Assessment</h4><ul class="checks">${r.checks.map((c) => `<li class="${c.ok ? "ok" : ""}"><span aria-hidden="true">${c.ok ? "✓" : "○"}</span> ${esc(c.label)} <span class="muted small">(${esc(c.value)})</span><span class="sr-only">${c.ok ? " met" : " not met yet"}</span></li>`).join("")}</ul></div></section>`;
    });
    return h;
  }
  A.page("curriculum", {
    render(arg) {
      const p = arg && A.prog(arg);
      document.title = (p ? p.title : "Curriculum") + " · AI Engineer Atlas";
      return p ? curriculumOne(p) : arg ? `<h1>Programme not found</h1><p><a href="#/curriculum">See all programmes</a></p>` : curriculumList();
    },
    index: (A.programs || []).map((p) => ({ t: p.title + " programme", s: "Curriculum", href: "#/curriculum/" + p.id, body: p.summary + " " + (p.terms || []).map((t) => t.title + " " + (t.goals || []).join(" ")).join(" ") })),
  });
  document.addEventListener("click", (e) => {
    const en = e.target.closest("[data-enrol]");
    if (en) {
      A.store.set("program", en.dataset.enrol); A.store.set("programSince", A.dayKey());
      const target = "#/curriculum/" + en.dataset.enrol;
      if (location.hash === target) window.dispatchEvent(new HashChangeEvent("hashchange")); else location.hash = target;
      return;
    }
    if (e.target.closest("[data-unenrol]")) { A.store.set("program", null); window.dispatchEvent(new HashChangeEvent("hashchange")); }
  });

  /* ---------- playground (#/play) ---------- */
  const SNIPPETS = [
    ["Hello, Python", `name = "Ada"\nlanguages = ["Python", "Java", "Rust"]\n\nprint(f"Hello, {name}!")\nfor i, lang in enumerate(languages, start=1):\n    print(f"{i}. {lang} has {len(lang)} letters")`],
    ["Comprehensions", `words = ["model", "token", "agent", "vector", "prompt"]\n\nlengths = {w: len(w) for w in words}\nlong_words = [w.upper() for w in words if len(w) > 5]\npairs = [(a, b) for a in "ab" for b in range(2)]\n\nprint(lengths)\nprint(long_words)\nprint(pairs)`],
    ["Dataclasses", `from dataclasses import dataclass, field\n\n@dataclass(order=True)\nclass Model:\n    name: str\n    params_b: float\n    tags: list[str] = field(default_factory=list)\n\nmodels = [Model("small", 1.5), Model("large", 70, ["chat"]), Model("medium", 8)]\nfor m in sorted(models, key=lambda m: m.params_b):\n    print(m)`],
    ["Generators", `def read_lines():\n    for i in range(1, 6):\n        print(f"  producing line {i}")\n        yield f"line {i}"\n\ndef only_odd(lines):\n    for n, line in enumerate(lines, 1):\n        if n % 2:\n            yield line\n\nfor line in only_odd(read_lines()):\n    print("got", line)`],
    ["Decorators", `import functools, time\n\ndef timed(fn):\n    @functools.wraps(fn)\n    def wrapper(*args, **kwargs):\n        start = time.perf_counter()\n        result = fn(*args, **kwargs)\n        print(f"{fn.__name__} took {(time.perf_counter() - start) * 1000:.2f} ms")\n        return result\n    return wrapper\n\n@timed\ndef total(n):\n    return sum(i * i for i in range(n))\n\nprint(total(100_000))`],
    ["asyncio", `import asyncio\n\nasync def call_model(name, delay):\n    await asyncio.sleep(delay)\n    return f"{name} answered after {delay}s"\n\nasync def main():\n    results = await asyncio.gather(\n        call_model("A", 0.3), call_model("B", 0.1), call_model("C", 0.2)\n    )\n    for r in results:\n        print(r)\n\nasyncio.run(main())`],
    ["NumPy (downloads NumPy first)", `import numpy as np\n\nx = np.array([[1.0, 2.0], [3.0, 4.0]])\nw = np.array([0.5, -1.0])\nprint("x @ w =", x @ w)\nprint("softmax:", np.round(np.exp(x[0]) / np.exp(x[0]).sum(), 3))`],
  ];
  function playPage() {
    const saved = A.store.get("scratch", null);
    const exs = A.learnStats.exercises(), solved = obj("solved"), nSolved = exs.filter((e) => solved[e.key]).length;
    let h = `<div class="crumbs">Playground</div><h1>Playground: learn by running code</h1>
      <p class="lede">A Python 3.13 interpreter runs right here in your browser, with nothing to install. Experiment in the scratchpad, then work through the practice exercises from every subject. The first run downloads Python (about 10 MB), later runs are instant.</p>
      <div class="scratch card"><div class="scratch-head"><h2 class="h-small">Scratchpad</h2><label class="small" for="snip">Start from</label><select id="snip" data-snip><option value="">Choose a starter snippet…</option>${SNIPPETS.map((s, i) => `<option value="${i}">${esc(s[0])}</option>`).join("")}</select></div>
        ${A.play.editorHtml(saved != null ? saved : SNIPPETS[0][1], `id="scratchCode" data-scratch aria-label="Scratchpad code" rows="14"`)}
        <div class="ex-btns"><button type="button" class="btn js-run" id="scratchRun">▶ Run</button><button type="button" class="btn ghost" data-scratch-clear>Clear output</button><span class="small muted">Ctrl or Cmd + Enter runs. Tab indents (press Escape, then Tab, to leave the editor). Your code is saved in this browser.</span></div>
        ${A.play.panelHtml("scratch").replace('class="run-out"', 'class="run-out" hidden')}</div>
      <h2>Practice exercises</h2><p>${fmt(nSolved)} of ${fmt(exs.length)} solved. Each one opens as a step in its chapter, where you can run it, check it against tests and see hints.</p>
      <div class="tl-filters" role="group" aria-label="Filter exercises"><button type="button" data-exfilter="all" class="active" aria-pressed="true">All</button><button type="button" data-exfilter="open" aria-pressed="false">Not solved yet</button><button type="button" data-exfilter="solved" aria-pressed="false">Solved</button></div><div id="exList">`;
    if (!exs.length) h += `<p class="muted">Practice exercises appear here as subjects add them.</p>`;
    const bySubject = new Map(); exs.forEach((e) => { if (!bySubject.has(e.s)) bySubject.set(e.s, []); bySubject.get(e.s).push(e); });
    bySubject.forEach((list, s) => {
      const n = list.filter((e) => solved[e.key]).length;
      h += `<div class="ex-group"><h3>${esc(s.title)} <span class="small muted">${n}/${list.length} solved</span></h3><ul class="ex-list">${list.map((e) => `<li class="${solved[e.key] ? "solved" : "open"}"><span class="ex-dot" aria-hidden="true">${solved[e.key] ? "✓" : "○"}</span><a href="${esc(lessonHref(e.s, e.c, "ex" + (e.i + 1)))}">${esc(e.x.t)}</a> <span class="small muted">${esc(e.c.title)}</span>${solved[e.key] ? `<span class="sr-only"> (solved)</span>` : ""}</li>`).join("")}</ul></div>`;
    });
    h += `</div><h2>Running Java</h2><p>Java does not run in the browser here, so Java examples have a <b>How to run</b> button instead of Run. You need a JDK, version 21 or newer, on your own computer.</p>${A.play.JAVA_HOWTO}`;
    return h;
  }
  A.page("play", {
    render() { document.title = "Playground · AI Engineer Atlas"; return playPage(); },
    mount(root) { root.querySelectorAll("textarea.code-editor").forEach(A.play.autosize); },
    index: [{ t: "Playground: run Python in the browser", s: "Coach", href: "#/play", body: "python scratchpad run code exercises practice pyodide" }],
  });
  let scratchT = null;
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("[data-scratch]")) { clearTimeout(scratchT); const v = e.target.value; scratchT = setTimeout(() => A.store.set("scratch", v), 400); } });
  document.addEventListener("change", (e) => {
    if (e.target.matches && e.target.matches("[data-snip]") && e.target.value !== "") {
      const ta = document.getElementById("scratchCode"); ta.value = SNIPPETS[+e.target.value][1]; A.store.set("scratch", ta.value); A.play.autosize(ta); ta.focus();
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.id === "scratchRun") {
      const b = e.target, box = b.closest(".scratch"), ta = document.getElementById("scratchCode"), panel = box.querySelector(".run-out");
      A.store.set("scratch", ta.value);
      b.disabled = true; b.textContent = "Running…";
      A.play.run(ta.value, panel, { label: "Ran code in the playground", href: "#/play" }).finally(() => { b.disabled = false; b.textContent = "▶ Run"; });
      return;
    }
    if (e.target.closest("[data-scratch-clear]")) { const p = document.querySelector(".scratch .run-out"); if (p) { p.querySelector(".ro-body").textContent = ""; p.hidden = true; } return; }
    const f = e.target.closest("[data-exfilter]");
    if (f) {
      const v = f.dataset.exfilter;
      f.parentElement.querySelectorAll("button").forEach((b) => { b.classList.toggle("active", b === f); b.setAttribute("aria-pressed", String(b === f)); });
      document.querySelectorAll("#exList li").forEach((li) => (li.hidden = v !== "all" && !li.classList.contains(v)));
    }
  });

  /* ---------- progress (#/progress) ---------- */
  function xpBars(days = 30) {
    const act = S.activity(), goal = S.goal(), end = new Date();
    const data = []; for (let i = days - 1; i >= 0; i--) { const d = A.addDays(end, -i); data.push({ d, xp: (act[A.dayKey(d)] || {}).xp || 0 }); }
    const max = Math.max(goal * 1.2, ...data.map((x) => x.xp)), W = 720, H = 180, l = 34, b = 22, bw = (W - l) / days;
    const y = (v) => H - b - (v / max) * (H - b - 8);
    let s = `<svg class="xpbars" viewBox="0 0 ${W} ${H}" role="img" aria-label="XP per day for the last ${days} days. Total ${fmt(data.reduce((t, x) => t + x.xp, 0))} XP."><g class="ax"><line x1="${l}" x2="${W}" y1="${H - b}" y2="${H - b}"/><text x="${l - 6}" y="${y(goal) + 4}" text-anchor="end">${fmt(goal)}</text><text x="${l - 6}" y="${H - b + 4}" text-anchor="end">0</text></g>`;
    data.forEach((x, i) => {
      const bx = l + i * bw + 2, by = y(x.xp);
      s += `<rect x="${bx.toFixed(1)}" y="${by.toFixed(1)}" width="${Math.max(2, bw - 4).toFixed(1)}" height="${(H - b - by).toFixed(1)}" rx="2" class="xpbar ${x.xp >= goal ? "met" : ""}"><title>${x.d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" })}: ${fmt(x.xp)} XP</title></rect>`;
      if (i % 5 === 0 || i === days - 1) s += `<text x="${(bx + bw / 2 - 2).toFixed(1)}" y="${H - 6}" text-anchor="middle" class="hm-l">${x.d.getDate()}/${x.d.getMonth() + 1}</text>`;
    });
    s += `<line x1="${l}" x2="${W}" y1="${y(goal)}" y2="${y(goal)}" class="goal-line"/></svg>`;
    return `<div class="chart-card"><h4>XP in the last 30 days</h4><div class="sub">The dashed line is your daily goal of ${fmt(goal)} XP. Green bars are days you met it.</div>${s}</div>`;
  }
  function progressPage() {
    const xp = S.totalXp(), lv = S.level(xp), q = A.learnStats.quizOverall(), exs = A.learnStats.exercises(), solved = obj("solved");
    const k = new Set(A.store.get("known", [])), notes = obj("notes");
    let h = `<div class="crumbs">Progress</div><h1>Your progress</h1><p class="lede">Everything here is computed from what you did on this site and is stored only in this browser. Export it to keep a backup or to move to another device.</p>
      <div class="stats">
        <div class="stat"><div class="n">${lv.level}</div><div class="l">level · ${fmt(xp)} XP</div></div>
        <div class="stat"><div class="n">${fmt(S.streak())}</div><div class="l">day streak · best ${fmt(S.bestStreak())}</div></div>
        <div class="stat"><div class="n">${fmt(S.activeDays())}</div><div class="l">active days</div></div>
        <div class="stat"><div class="n">${fmt(doneSet().size)}</div><div class="l">chapters done</div></div>
        <div class="stat"><div class="n">${q.accuracy == null ? "–" : q.accuracy + "%"}</div><div class="l">quiz accuracy (${fmt(q.correct)}/${fmt(q.answered)})</div></div>
        <div class="stat"><div class="n">${fmt(exs.filter((e) => solved[e.key]).length)}</div><div class="l">exercises solved</div></div>
        <div class="stat"><div class="n">${fmt(k.size)}</div><div class="l">recall cards known</div></div>
        <div class="stat"><div class="n">${fmt(S.sum("focus"))}</div><div class="l">focus minutes</div></div>
      </div>
      <details class="xp-help"><summary>How XP and levels work</summary><p class="small">Finishing a chapter earns 50 XP, solving an exercise 30, a correct first quiz answer 10, learning a timeline milestone 40, each recall card 2, each focus minute 1, each code run 1 and each news article you open 1. Level 2 starts at 100 XP, and every level after that needs 100 XP more than the one before (level 3 at 300, level 4 at 600, level 5 at 1,000).</p></details>
      <div class="tabs" role="tablist"><button role="tab" data-tab="overview" class="active" aria-selected="true">Overview</button><button role="tab" data-tab="subjects" aria-selected="false">By subject</button><button role="tab" data-tab="activity" aria-selected="false">Activity and notes</button><button role="tab" data-tab="settings" aria-selected="false">Settings and data</button></div>
      <section class="tab-panel" data-panel="overview">${xpBars(30)}
      <h2 class="h-small">Activity heatmap</h2>${C.heatmap(26)}</section>
      <section class="tab-panel" data-panel="subjects" hidden><div class="table-wrap"><table class="prog-table"><thead><tr><th>Subject</th><th>Chapters</th><th>Quiz accuracy</th><th>Exercises</th><th>Cards known</th></tr></thead><tbody>`;
    A.subjects.forEach((s) => {
      const st = A.learnStats.subject(s);
      h += `<tr><td><a href="#/learn/${s.id}">${esc(s.title)}</a></td><td><span class="mini-bar"><span style="width:${pct(st.done, st.chapters)}%"></span></span> ${st.done}/${st.chapters}</td><td>${st.accuracy == null ? `<span class="muted">${st.quizTotal ? "not started" : "–"}</span>` : `${st.accuracy}% <span class="muted small">(${st.quizCorrect}/${st.quizAnswered})</span>`}</td><td>${st.exTotal ? `${st.exSolved}/${st.exTotal}` : "–"}</td><td>${st.cardsKnown}/${st.cardsTotal}</td></tr>`;
    });
    h += `</tbody></table></div></section><section class="tab-panel" data-panel="activity" hidden><div class="grid2"><div><h2 class="h-small">Recent activity</h2>${activityList(20)}</div><div><h2 class="h-small">My notes</h2>`;
    const ns = Object.entries(notes).filter(([, v]) => v && String(v).trim());
    h += ns.length ? `<ul class="notes-list">${ns.map(([key, v]) => { const f = findChapter(key); return `<li><a href="${esc(f ? lessonHref(f.s, f.c, "finish") : "#/learn/" + key)}">${f ? esc(f.s.title + " › " + f.c.title) : esc(key)}</a><div class="small muted">${esc(String(v).slice(0, 220))}${String(v).length > 220 ? "…" : ""}</div></li>`; }).join("")}</ul>` : `<p class="small muted">No notes yet. The last step of every chapter has a "My notes" box; what you write there appears here.</p>`;
    h += `</div></div></section>
      <section class="tab-panel" data-panel="settings" hidden>
      <div class="grid2"><div class="card"><h4>Daily goal</h4><label class="small" for="goalSel">XP to earn each day</label><div class="meta-row"><select id="goalSel" data-goal>${[30, 60, 100, 150, 200].map((g) => `<option value="${g}" ${S.goal() === g ? "selected" : ""}>${g} XP${g === 30 ? " (light)" : g === 60 ? " (steady, about one chapter)" : g === 100 ? " (serious)" : g === 150 ? " (intense)" : " (bootcamp)"}</option>`).join("")}</select></div><p class="small muted" data-goal-msg aria-live="polite"></p></div>
      <div class="card"><h4>Backup and restore</h4><p class="small">Export downloads a JSON file with all your progress, notes and code. Import restores it in this or another browser.</p>
        <div class="meta-row"><button type="button" class="btn small-btn" data-export>Export progress</button><label class="btn ghost small-btn file-btn">Import progress<input type="file" accept="application/json,.json" data-import class="sr-only"></label><button type="button" class="btn ghost small-btn danger" data-reset-ask>Reset everything</button></div>
        <div data-reset-box hidden class="callout break"><span class="label">Are you sure?</span>This permanently erases your XP, streak, chapters, quiz answers, exercises, notes and saved code in this browser. Export first if you might want them back.<div class="meta-row"><button type="button" class="btn danger" data-reset-yes>Yes, erase everything</button><button type="button" class="btn ghost" data-reset-no>Cancel</button></div></div>
        <p class="small" data-data-msg aria-live="polite"></p></div></div></section>`;
    return h;
  }
  A.page("progress", {
    render() { document.title = "Progress · AI Engineer Atlas"; return progressPage(); },
    index: [{ t: "Progress, XP and notes", s: "Coach", href: "#/progress", body: "progress xp level streak notes export import reset goal heatmap" }],
  });
  const rerender = () => window.dispatchEvent(new HashChangeEvent("hashchange"));
  document.addEventListener("change", (e) => {
    if (e.target.matches && e.target.matches("[data-goal]")) { A.store.set("goal", Number(e.target.value)); const m = document.querySelector("[data-goal-msg]"); if (m) m.textContent = `Saved. Your daily goal is now ${e.target.value} XP.`; }
    if (e.target.matches && e.target.matches("[data-import]")) {
      const file = e.target.files && e.target.files[0], msg = document.querySelector("[data-data-msg]"); if (!file) return;
      const rd = new FileReader();
      rd.onload = () => { try { const n = A.importData(String(rd.result)); msg.textContent = `Imported ${n} saved items. Reloading your progress…`; setTimeout(rerender, 600); } catch (err) { msg.textContent = "Could not import that file. " + (err && err.message ? err.message : ""); } };
      rd.readAsText(file);
    }
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-export]")) {
      const data = JSON.stringify(A.exportData(), null, 2);
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([data], { type: "application/json" }));
      a.download = `ai-engineer-atlas-progress-${A.dayKey()}.json`;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
      const m = document.querySelector("[data-data-msg]"); if (m) m.textContent = "Your progress file has been downloaded.";
      return;
    }
    if (e.target.closest("[data-reset-ask]")) { const b = document.querySelector("[data-reset-box]"); b.hidden = false; b.querySelector("[data-reset-no]").focus(); return; }
    if (e.target.closest("[data-reset-no]")) { document.querySelector("[data-reset-box]").hidden = true; return; }
    if (e.target.closest("[data-reset-yes]")) { A.resetData(); rerender(); }
  });

  /* ---------- news (#/news) ---------- */
  const N = { data: null, error: null, tag: "all", q: "", loading: null };
  const safeUrl = (u) => { try { const x = new URL(String(u)); return /^https?:$/.test(x.protocol) ? x.href : null; } catch (e) { return null; } };
  const readMap = () => obj("newsRead");
  function loadNews() {
    if (N.loading) return N.loading;
    N.loading = fetch("data/news.json", { cache: "no-cache" }).then((r) => { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then((d) => { N.data = d && typeof d === "object" ? d : { items: [] }; N.error = null; })
      .catch((e) => { N.error = String(e && e.message ? e.message : e); N.data = { items: [] }; })
      .finally(() => { N.loading = null; });
    return N.loading;
  }
  function newsItems() {
    const raw = (N.data && Array.isArray(N.data.items) ? N.data.items : []).filter((it) => it && typeof it === "object" && it.title);
    return raw.map((it) => ({ title: String(it.title).slice(0, 300), url: safeUrl(it.url), source: String(it.source || "").slice(0, 80), published: it.published ? String(it.published) : "", summary: String(it.summary || "").replace(/<[^>]*>/g, " ").slice(0, 600), tags: Array.isArray(it.tags) ? it.tags.map((t) => String(t).slice(0, 40)).slice(0, 8) : [] }));
  }
  function newsList() {
    const items = newsItems(), read = readMap(), q = N.q.trim().toLowerCase();
    const shown = items.filter((it) => (N.tag === "all" || it.tags.includes(N.tag)) && (!q || (it.title + " " + it.summary + " " + it.source + " " + it.tags.join(" ")).toLowerCase().includes(q)));
    if (!items.length) return `<div class="card empty"><p><b>No news yet.</b> The news feed fills in after the site is deployed and refreshes every 6 hours.</p>${N.error ? `<p class="small muted">The feed file could not be loaded (${esc(N.error)}).</p>` : ""}</div>`;
    if (!shown.length) return `<p class="muted">No articles match. Try another tag or a shorter search.</p>`;
    return `<p class="small muted">${plural(shown.length, "article")}${shown.length !== items.length ? ` of ${fmt(items.length)}` : ""}. Articles open on the publisher's site in a new tab.</p><div class="news-grid">${shown.map((it) => {
      const isRead = it.url && read[it.url];
      return `<article class="news-card ${isRead ? "read" : ""}"><div class="small muted news-meta"><span>${esc(it.source)}</span>${it.published ? ` · <time datetime="${esc(it.published)}">${esc(A.ago(it.published))}</time>` : ""}${isRead ? ` · <span class="read-mark">Read</span>` : ` · <span class="unread-mark">New</span>`}</div>
        <h3>${it.url ? `<a href="${esc(it.url)}" target="_blank" rel="noopener noreferrer" data-news="${esc(it.url)}">${esc(it.title)}<span class="sr-only"> (opens in a new tab)</span></a>` : esc(it.title)}</h3>
        ${it.summary ? `<p class="small">${esc(it.summary)}</p>` : ""}<div class="meta-row">${it.tags.map((t) => `<span class="chip">${esc(t)}</span>`).join("")}</div></article>`;
    }).join("")}</div>`;
  }
  function newsPage() {
    if (!N.data) return `<div class="crumbs">News</div><h1>AI engineering news</h1><p class="lede">Loading the latest articles…</p>`;
    const items = newsItems(), tags = {}; items.forEach((it) => it.tags.forEach((t) => (tags[t] = (tags[t] || 0) + 1)));
    const sources = Array.isArray(N.data.sources) ? N.data.sources : [];
    return `<div class="crumbs">News</div><h1>AI engineering news</h1>
      <p class="lede">Fresh articles from model labs, research blogs and engineering publications, filtered and tagged for the AI engineer role. ${N.data.updated ? `Updated ${esc(A.ago(N.data.updated))}.` : ""}</p>
      <div class="news-tools"><label class="sr-only" for="newsQ">Search the news</label><input id="newsQ" type="search" placeholder="Search the news" value="${esc(N.q)}" data-news-q autocomplete="off">
        <div class="tl-filters" role="group" aria-label="Filter by tag"><button type="button" data-news-tag="all" class="${N.tag === "all" ? "active" : ""}" aria-pressed="${N.tag === "all"}">All</button>${Object.keys(tags).sort((a, b) => tags[b] - tags[a]).map((t) => `<button type="button" data-news-tag="${esc(t)}" class="${N.tag === t ? "active" : ""}" aria-pressed="${N.tag === t}">${esc(t)} <span class="muted">${tags[t]}</span></button>`).join("")}</div></div>
      <div id="newsList">${newsList()}</div>
      ${sources.length ? `<h2>Sources</h2><ul class="sources">${sources.map((s) => { const u = safeUrl(s && s.url); return `<li>${u ? `<a href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc((s && s.name) || u)}</a>` : esc((s && s.name) || "")} <span class="small muted">${s && s.ok ? plural(Number(s.count) || 0, "article") : `unavailable at the last refresh${s && s.error ? ": " + esc(String(s.error).slice(0, 120)) : ""}`}</span></li>`; }).join("")}</ul>` : ""}
      <p class="small muted">The feed is rebuilt every 6 hours when the site is deployed, by a small Python script that reads public RSS and Atom feeds. Summaries are shortened from the publishers' own feeds.</p>`;
  }
  A.page("news", {
    render() { document.title = "News · AI Engineer Atlas"; return newsPage(); },
    mount(root) { if (!N.data) loadNews().then(() => { if (location.hash.replace(/^#\/?/, "").split("/")[0] === "news") root.innerHTML = newsPage(); }); },
    index: [{ t: "AI engineering news", s: "Coach", href: "#/news", body: "news feed latest models agents rag inference industry jobs" }],
  });
  A.coachNews = N;
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-news-tag]");
    if (t) { N.tag = t.dataset.newsTag; t.parentElement.querySelectorAll("button").forEach((b) => { const on = b === t; b.classList.toggle("active", on); b.setAttribute("aria-pressed", String(on)); }); const l = document.getElementById("newsList"); if (l) l.innerHTML = newsList(); return; }
    const a = e.target.closest("a[data-news]");
    if (a) {
      const url = a.dataset.news, read = readMap();
      if (!read[url]) {
        read[url] = A.dayKey();
        const keys = Object.keys(read); if (keys.length > 500) keys.slice(0, keys.length - 500).forEach((k) => delete read[k]);
        A.store.set("newsRead", read);
        A.track("news", 1, { label: a.textContent.replace(/\(opens in a new tab\)/, "").trim().slice(0, 120), href: "#/news" });
        const card = a.closest(".news-card"); if (card) { card.classList.add("read"); const m = card.querySelector(".unread-mark"); if (m) { m.className = "read-mark"; m.textContent = "Read"; } }
      }
    }
  });
  let newsT = null;
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("[data-news-q]")) { N.q = e.target.value; clearTimeout(newsT); newsT = setTimeout(() => { const l = document.getElementById("newsList"); if (l) l.innerHTML = newsList(); }, 150); } });
})();
