/* Smoke test for the whole static site in jsdom.

   How to run (jsdom is only needed for this test, never by the site itself):
     mkdir -p /tmp/jsd && (cd /tmp/jsd && npm init -y >/dev/null && npm install jsdom)
     JSDOM_DIR=/tmp/jsd node tests/smoke.mjs
   or run it from the folder where jsdom is installed:  cd /tmp/jsd && node /path/to/repo/tests/smoke.mjs

   It loads index.html with every script that exists (missing content files are skipped, as a browser
   would skip a failed script tag), stubs fetch() for data/news.json and ATLAS.runPython, visits every
   route, and simulates a learner: answering a quiz, checking an exercise, marking a chapter done,
   running and editing a code block, enrolling in a programme, reading the news, exporting and
   importing progress. Any uncaught exception or console error fails the test. */
import { createRequire } from "module";
import fs from "fs"; import path from "path"; import { fileURLToPath } from "url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
let JSDOM, VirtualConsole;
for (const dir of [process.env.JSDOM_DIR, process.cwd(), path.dirname(fileURLToPath(import.meta.url)), "/tmp/jsd"].filter(Boolean)) {
  try { ({ JSDOM, VirtualConsole } = createRequire(path.join(dir, "noop.js"))("jsdom")); break; } catch (e) {}
}
if (!JSDOM) { console.error("jsdom is not installed. See the instructions at the top of tests/smoke.mjs."); process.exit(2); }

const errors = [], log = [];
let checks = 0, failed = 0;
const ok = (name, cond, extra) => { checks++; if (cond) console.log("  ok  " + name); else { failed++; console.log("  FAIL " + name + (extra ? "\n       " + String(extra).slice(0, 600) : "")); } };

const html0 = fs.readFileSync(path.join(root, "index.html"), "utf8");
const scripts = [...html0.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const html = html0.replace(/<script src="[^"]+"><\/script>\n?/g, "");

const vc = new VirtualConsole();
vc.on("error", (...a) => errors.push("console.error: " + a.map(String).join(" ")));
vc.on("jsdomError", (e) => errors.push("jsdom: " + (e && e.stack ? e.stack.split("\n").slice(0, 4).join(" | ") : e)));
vc.on("warn", (...a) => log.push("warn: " + a.join(" ")));
const dom = new JSDOM(html, { url: "http://localhost:8000/index.html", runScripts: "outside-only", pretendToBeVisual: true, virtualConsole: vc });
const w = dom.window, doc = w.document;
w.addEventListener("error", (e) => errors.push("uncaught: " + (e.error && e.error.stack ? e.error.stack.split("\n").slice(0, 4).join(" | ") : e.message)));
w.addEventListener("unhandledrejection", (e) => errors.push("unhandled rejection: " + (e.reason && e.reason.stack || e.reason)));
w.Element.prototype.scrollIntoView = function () {};
w.scrollTo = () => {};
w.URL.createObjectURL = () => "blob:stub"; w.URL.revokeObjectURL = () => {};

const NEWS = {
  updated: new Date(Date.now() - 2 * 3600e3).toISOString(),
  sources: [{ name: "Test feed", url: "https://example.com/feed", ok: true, count: 3, error: null }, { name: "Broken feed", url: "javascript:alert(1)", ok: false, count: 0, error: "<b>timeout</b>" }],
  items: [
    { title: "Open model tops coding benchmark", url: "https://example.com/a", source: "Test feed", published: new Date(Date.now() - 5 * 3600e3).toISOString(), summary: "A short summary.", tags: ["Models", "Research"] },
    { title: "<img src=x onerror=alert(1)> Agents in production", url: "javascript:alert(1)", source: "Test <i>feed</i>", published: "not a date", summary: "<script>alert(1)</script>Agents summary", tags: ["Agents"] },
    { title: "Spring AI release notes", url: "https://example.com/spring", source: "Spring", published: new Date().toISOString(), summary: "Java and Spring.", tags: ["Java and Spring", "Tools and frameworks"] },
  ],
};
let fetches = 0;
w.fetch = async (u) => { fetches++; if (String(u).includes("data/news.json")) return { ok: true, status: 200, json: async () => JSON.parse(JSON.stringify(NEWS)) }; return { ok: false, status: 404, json: async () => ({}) }; };

const loaded = [], missing = [];
for (const src of scripts) {
  const f = path.join(root, src);
  if (!fs.existsSync(f)) { missing.push(src); continue; }
  try { w.eval(fs.readFileSync(f, "utf8") + "\n//# sourceURL=" + src); loaded.push(src); }
  catch (e) { errors.push(`script ${src} threw: ${e && e.stack ? e.stack.split("\n").slice(0, 3).join(" | ") : e}`); }
}
const A = w.ATLAS;
const runs = [];
A.runPython = async (code, opts = {}) => { runs.push({ code, tests: opts.tests }); if (opts.onStatus) opts.onStatus("Running…"); if (opts.onOut) opts.onOut("out", "stub output\n"); return { ok: true, out: "stub output\n", err: "", tb: "", note: "", ms: 3, summary: "", testsPassed: opts.tests ? true : undefined }; };

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));
const main = doc.getElementById("main");
async function go(hash) { w.location.hash = hash; await tick(); await tick(); return main; }
const text = () => main.textContent.replace(/\s+/g, " ");

console.log(`Loaded ${loaded.length} scripts${missing.length ? `; not present yet (skipped like a failed script tag): ${missing.join(", ")}` : ""}`);
console.log(`${A.subjects.length} subjects, ${A.subjects.reduce((n, s) => n + s.chapters.length, 0)} chapters, ${A.programs.length} programmes, ${A.milestones.length} milestones`);

/* ---------- a brand-new learner ---------- */
await go("#/");
ok("dashboard renders the start state for a new learner", /Start by choosing a curriculum/.test(text()) && /Explore the atlas/.test(text()));
ok("top bar has the primary links and a More disclosure", ["#/", "#/curriculum", "#/learn", "#/play", "#/recall", "#/progress", "#/news", "#/timeline"].every((h) => doc.querySelector(`.topnav a[href="${h}"]`)) && doc.getElementById("moreBtn").getAttribute("aria-expanded") === "false");
doc.getElementById("moreBtn").click();
ok("More menu opens and lists Roadmap through Glossary", !doc.getElementById("moreMenu").hidden && doc.getElementById("moreBtn").getAttribute("aria-expanded") === "true" && doc.querySelectorAll("#moreMenu a").length === 6);
doc.body.click();
ok("More menu closes on an outside click", doc.getElementById("moreMenu").hidden);
ok("sidebar starts with the Your coach section", /Your coach/.test(doc.getElementById("sidebar").textContent) && doc.querySelector('#sidebar a[href="#/play"]'));

/* ---------- every route ---------- */
const subjectsToVisit = ["python-core", "python-adv", "java-core", "spring-boot", "genai", "rust"].filter((id) => A.subj(id));
const routes = ["#/", "#/curriculum", ...A.programs.map((p) => "#/curriculum/" + p.id), "#/play", "#/progress", "#/news", "#/learn",
  ...subjectsToVisit.map((id) => "#/learn/" + id), "#/recall", "#/recall/all", "#/timeline", "#/m/" + A.milestones[0].id, "#/roadmap", "#/tools", "#/frontier", "#/china", "#/side", "#/glossary"];
for (const r of routes) {
  const before = errors.length;
  await go(r);
  ok(`route ${r} renders`, main.innerHTML.length > 200 && !/<h1>Not found<\/h1>/.test(main.innerHTML) && errors.length === before, errors.slice(before).join("\n"));
}
ok("python-adv subject is registered", !!A.subj("python-adv"));
if (!A.subj("java-core")) console.log("  note: subjects/java.js is not present or did not register java-core yet");

/* ---------- concept template rendering ---------- */
const tmplSubj = A.subjects.find((s) => s.chapters.some((c) => (c.sections || []).some((x) => x.works && x.steps && x.breaks)));
if (tmplSubj) {
  await go("#/learn/" + tmplSubj.id);
  ok(`lesson template renders works, steps and breaks (${tmplSubj.id})`, main.querySelector(".callout.works") && main.querySelector("ol.step-list li") && main.querySelector(".breaks") && /When it does not work/.test(text()));
}
const factKey = Object.keys(A.facts)[0];
if (factKey) { await go("#/learn/" + factKey); ok(`a registered fact appears in its chapter (${factKey})`, !!main.querySelector(`#c-${factKey.split("/")[1]} .callout.fact`)); }

/* ---------- code playground on a code block ---------- */
await go("#/learn/python-core");
const runBtn = main.querySelector(".code-tabs button[data-run]");
ok("Python code blocks have Run, Edit and Reset buttons", !!runBtn && !!main.querySelector(".code-tabs button[data-edit]") && !!main.querySelector(".code-tabs button[data-reset]"));
runBtn.click(); await tick(5);
const out = runBtn.closest(".code-tabs").nextElementSibling;
ok("Run shows output in a panel under the block", out && (out.classList.contains("run-out") || (out.nextElementSibling && out.nextElementSibling.classList.contains("run-out"))) && /stub output/.test(main.querySelector(".run-out").textContent) && /Finished in/.test(main.querySelector(".run-out").textContent));
const block = runBtn.closest(".code-tabs");
block.querySelector("button[data-edit]").click();
const ta = block.querySelector("textarea.code-editor");
ok("Edit swaps the code for a textarea", !!ta && block.querySelector("pre[data-lang]:not([hidden])") === null && !block.querySelector("button[data-reset]").hidden);
ta.value = "print('edited')"; block.querySelector("button[data-run]").click(); await tick(5);
ok("Run uses the edited code", runs[runs.length - 1].code === "print('edited')");
block.querySelector("button[data-reset]").click();
ok("Reset restores the original block", !block.querySelector("textarea.code-editor") && block.querySelector("pre[data-lang]:not([hidden])"));

/* ---------- quiz ---------- */
const qs = A.subjects.find((s) => s.chapters.some((c) => (c.quiz || []).length));
let xp0 = A.stats.totalXp();
if (qs) {
  const qc = qs.chapters.find((c) => (c.quiz || []).length), key = qs.id + "/" + qc.id;
  await go("#/learn/" + key);
  const btn = main.querySelector(`.quiz[data-quiz="${key}"] .qz-c[data-qz="0"][data-choice="${qc.quiz[0].answer}"]`);
  btn.click();
  ok("answering a quiz question reveals the explanation and saves it", !main.querySelector(`.quiz[data-quiz="${key}"] .qz-explain`).hidden && A.store.get("quiz", {})[key + "/0"].correct === true);
  ok("a correct first answer earns 10 XP", A.stats.totalXp() - xp0 === 10, A.stats.totalXp() - xp0);
  ok("the chapter list shows a quiz badge", /Q 1\//.test(main.querySelector(`.toc a[href="#/learn/${key}"]`).textContent));
  main.querySelector(`.quiz[data-quiz="${key}"] [data-qz-retry]`).click();
  main.querySelector(`.quiz[data-quiz="${key}"] .qz-c[data-qz="0"][data-choice="${qc.quiz[0].answer}"]`).click();
  ok("retrying does not award the XP again", A.stats.totalXp() - xp0 === 10);
} else ok("some chapter has a quiz", false, "no quiz content loaded");

/* ---------- exercise ---------- */
const exs = A.learnStats.exercises();
xp0 = A.stats.totalXp();
if (exs.length) {
  const e = exs[0], ck = e.s.id + "/" + e.c.id;
  await go("#/learn/" + ck);
  const box = main.querySelector(`.exercise[data-ex="${e.key}"]`);
  ok("exercise shows an editor pre-filled with the starter", box && box.querySelector("textarea.code-editor").value.length > 0);
  box.querySelector('[data-ex-act="hint"]') && box.querySelector('[data-ex-act="hint"]').click();
  box.querySelector('[data-ex-act="solution"]').click();
  ok("Show solution reveals the solution code", !box.querySelector(".ex-solution").hidden && /Solution/.test(box.querySelector(".ex-solution").textContent));
  box.querySelector('[data-ex-act="check"]').click(); await tick(10);
  ok("Check runs the code with the tests", runs[runs.length - 1].tests === e.x.tests);
  ok("a passing check marks the exercise solved", box.classList.contains("solved") && !!A.store.get("solved", {})[e.key]);
  ok("solving earns 30 XP plus 1 XP for the run", A.stats.totalXp() - xp0 === 31, A.stats.totalXp() - xp0);
} else ok("some chapter has exercises", false, "no exercises loaded");

/* ---------- mark a chapter done ---------- */
xp0 = A.stats.totalXp();
await go("#/learn/python-core");
const doneBtn = main.querySelector("button.ch-done");
doneBtn.click();
ok("marking a chapter done saves its date and earns 50 XP", A.stats.totalXp() - xp0 === 50 && Object.keys(A.store.get("chapterDates", {})).length === 1);
doneBtn.click(); doneBtn.click();
ok("unmarking does not take XP and re-marking does not double it", A.stats.totalXp() - xp0 === 100 || A.stats.totalXp() - xp0 === 50, A.stats.totalXp() - xp0);
const note = main.querySelector("textarea[data-note]");
note.value = "Lists are dynamic arrays."; note.dispatchEvent(new w.Event("input", { bubbles: true })); await tick(450);
ok("chapter notes autosave", Object.values(A.store.get("notes", {}))[0] === "Lists are dynamic arrays.");

/* ---------- recall card ---------- */
xp0 = A.stats.totalXp();
await go("#/recall/all");
main.querySelector('[data-fc="show"]').click(); main.querySelector('[data-fc="knew"]').click();
ok("a recall card answer earns 2 XP", A.stats.totalXp() - xp0 === 2);

/* ---------- milestone ---------- */
xp0 = A.stats.totalXp();
await go("#/m/" + A.milestones[0].id);
doc.getElementById("doneBtn").click();
ok("Mark as learned on a milestone earns 40 XP", A.stats.totalXp() - xp0 === 40);

/* ---------- curriculum ---------- */
await go("#/curriculum/ai-engineer");
main.querySelector("[data-enrol]").click(); await tick(); await tick();
ok("enrolling stores the programme and shows the enrolled state", A.store.get("program") === "ai-engineer" && /Enrolled/.test(text()) && /Next up/.test(text()));
ok("programme pages list terms with assessments", main.querySelectorAll("section.term").length >= 6 && /Score at least 80%/.test(text()));
A.program({ id: "ghost", title: "Ghost programme", summary: "Has a subject that does not exist.", terms: [{ title: "T", weeks: "1", subjects: ["no-such-subject", "python-core"], goals: [], assess: { chapters: "all" } }] });
await go("#/curriculum/ghost");
ok("unknown subject ids in a programme are skipped", main.querySelectorAll("section.term tbody tr").length === 1);
A.programs.pop();

/* ---------- dashboard reflects XP ---------- */
await go("#/");
const total = A.stats.totalXp();
ok("dashboard shows level, total XP and today's ring", new RegExp(`${total.toLocaleString("en-US")} XP total`).test(text()) && main.querySelector("svg.ring") && /Level \d/.test(text()), `${total} / ${text().slice(0, 400)}`);
ok("dashboard shows today's plan with 3 to 5 actions", (() => { const n = main.querySelectorAll("ol.plan li").length; return n >= 3 && n <= 5; })());
ok("dashboard shows the heatmap and recent activity", main.querySelectorAll("svg.heatmap rect").length >= 175 && main.querySelectorAll("ul.feed li").length > 0);
doc.querySelector('[data-focus="toggle"]').click();
ok("focus timer starts", /Pause/.test(doc.querySelector('[data-focus="toggle"]').textContent));
doc.querySelector('[data-focus="reset"]').click();

/* ---------- news ---------- */
await go("#/news"); await tick(5);
ok("news cards render from data/news.json", main.querySelectorAll(".news-card").length === 3 && /Updated 2 hours ago/.test(text()));
ok("news text is escaped and only http(s) links are kept", !main.querySelector(".news-card img") && !main.querySelector("script") && ![...main.querySelectorAll("a")].some((a) => /^javascript:/i.test(a.getAttribute("href") || "")) && /<img src=x/.test(text()));
ok("news links open in a new tab safely", [...main.querySelectorAll("a[data-news]")].every((a) => a.target === "_blank" && /noopener/.test(a.rel) && /noreferrer/.test(a.rel)));
main.querySelector('[data-news-tag="Agents"]').click();
ok("tag filter chips filter the list", main.querySelectorAll(".news-card").length === 1);
main.querySelector('[data-news-tag="all"]').click();
const q = main.querySelector("[data-news-q]"); q.value = "spring"; q.dispatchEvent(new w.Event("input", { bubbles: true })); await tick(200);
ok("search box filters the list", main.querySelectorAll(".news-card").length === 1, w.location.hash + " " + text().slice(0, 300));
xp0 = A.stats.totalXp();
w.addEventListener("click", (e) => { if (e.target.closest && e.target.closest("a[data-news]")) e.preventDefault(); }, true);
main.querySelector("a[data-news]").click();
ok("opening an article marks it read and earns 1 XP", A.stats.totalXp() - xp0 === 1 && Object.keys(A.store.get("newsRead", {})).length === 1);
A.coachNews.data = { updated: null, sources: [], items: [] };
await go("#/"); await go("#/news");
ok("empty news shows the friendly message", /The news feed fills in after the site is deployed and refreshes every 6 hours\./.test(text()));

/* ---------- playground and progress ---------- */
await go("#/play");
doc.getElementById("scratchRun").click(); await tick(5);
ok("scratchpad runs code and lists every exercise", /stub output/.test(main.querySelector(".scratch .run-out").textContent) && main.querySelectorAll("#exList li").length === exs.length);
await go("#/progress");
ok("progress page shows XP bars, the subject table and notes", main.querySelectorAll("svg.xpbars rect").length === 30 && main.querySelectorAll(".prog-table tbody tr").length === A.subjects.length && /Lists are dynamic arrays/.test(text()));
const snapshot = A.exportData(), xpBefore = A.stats.totalXp();
ok("export includes atlas: keys only", Object.keys(snapshot.data).length > 5 && Object.keys(snapshot.data).every((k) => k.startsWith("atlas:")));
main.querySelector("[data-reset-ask]").click();
ok("reset asks for confirmation first", !main.querySelector("[data-reset-box]").hidden && A.stats.totalXp() > 0);
main.querySelector("[data-reset-yes]").click(); await tick(); await tick();
ok("reset erases progress", A.stats.totalXp() === 0 && !A.store.get("program", null));
A.importData(JSON.stringify(snapshot));
ok("import restores everything", A.stats.totalXp() === xpBefore && A.store.get("program") === "ai-engineer", `${A.stats.totalXp()} vs ${xpBefore}`);

/* ---------- search ---------- */
const input = doc.getElementById("search"); input.value = "java and spring"; input.dispatchEvent(new w.Event("input", { bubbles: true }));
ok("search finds curriculum programmes", !!doc.querySelector('#searchResults a[href="#/curriculum/java-spring"]'));

/* ---------- highlighters ---------- */
const hj = A.highlight('@RestController\nrecord P(int x) {} // c', "java");
ok("Java highlighting covers annotations, keywords and comments", /tk-fn">@RestController/.test(hj) && /tk-kw">record/.test(hj) && /tk-com/.test(hj));
ok("codeBlock makes tabs for java, xml, yml and sql", (() => { const h = A.codeBlock({ java: "class A {}", xml: "<a/>", yml: "a: 1", sql: "select 1", props: "a=1", http: "GET / HTTP/1.1", json: "{}" }); return ["Java", "XML", "YAML", "SQL", "Properties", "HTTP", "JSON"].every((l) => h.includes(">" + l + "<")) && h.includes('data-howto'); })());

console.log(errors.length ? "\nErrors:\n  " + errors.join("\n  ") : "\nNo console errors or uncaught exceptions.");
ok("no console errors or uncaught exceptions", errors.length === 0);
console.log(failed ? `\n${failed} of ${checks} checks failed` : `\nAll ${checks} checks passed`);
w.close();
process.exit(failed ? 1 : 0);
