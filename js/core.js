/* Core registry + helpers. Content files call ATLAS.era(...), ATLAS.add(...), ATLAS.subject(...),
   ATLAS.fact(...), ATLAS.extend(...) and ATLAS.program(...). */
(function () {
  const A = (window.ATLAS = {
    eras: [],
    milestones: [],
    pages: {},        // extra sections: tools, roadmap, frontier, china, side, glossary, coach pages
    era(e) { this.eras.push(e); },
    add(m) { this.milestones.push(m); },
    page(key, obj) { this.pages[key] = obj; },
    subjects: [],     // foundation tracks: python, maths, ML, DL, GenAI, agents, Rust, Java...
    subject(s) { this.subjects.push(s); },
    subj(id) { return this.subjects.find((s) => s.id === id); },
    byId(id) { return this.milestones.find((m) => m.id === id); },
    facts: {},        // "subject/chapter" -> ["Did you know?" HTML, ...]
    fact(key, html) { (this.facts[key] = this.facts[key] || []).push(html); },
    programs: [],     // curriculum programmes (content/curriculum.js)
    program(p) { this.programs.push(p); },
    prog(id) { return this.programs.find((p) => p.id === id); },
  });

  /* Merge extra fields into a chapter that is already registered: arrays are appended, other values replace. */
  A.extend = function (key, obj) {
    const [sid, cid] = String(key).split("/");
    const s = A.subj(sid);
    if (!s) throw new Error(`ATLAS.extend("${key}"): no subject with id "${sid}" is registered. Load the subject file before this one.`);
    const ch = s.chapters.find((c) => c.id === cid);
    if (!ch) throw new Error(`ATLAS.extend("${key}"): subject "${sid}" has no chapter with id "${cid}".`);
    Object.entries(obj || {}).forEach(([k, v]) => { ch[k] = Array.isArray(v) ? [...(Array.isArray(ch[k]) ? ch[k] : []), ...v] : v; });
    return ch;
  };

  A.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const KW = {
    py: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self",
    rs: "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return Self self static struct super trait true type unsafe use where while",
  };
  const KWSET = { py: new Set(KW.py.split(" ")), rs: new Set(KW.rs.split(" ")) };

  /* Small single-pass highlighter for Python and Rust (unchanged), good enough for teaching snippets. */
  function hlClassic(code, lang) {
    const kw = KWSET[lang] || new Set();
    const com = lang === "py" ? "#[^\\n]*" : "//[^\\n]*";
    const str = lang === "py"
      ? "\"\"\"[\\s\\S]*?\"\"\"|'''[\\s\\S]*?'''|[rbf]?\"(?:\\\\.|[^\"\\\\\\n])*\"|[rbf]?'(?:\\\\.|[^'\\\\\\n])*'"
      : "r#\"[\\s\\S]*?\"#|b?\"(?:\\\\.|[^\"\\\\])*\"|'(?:\\\\.|[^'\\\\])'";
    const re = new RegExp(`(${com})|(${str})|\\b(\\d[\\d_]*\\.?\\d*(?:e[-+]?\\d+)?(?:f32|f64|usize|u32|i32|u8|i64)?)\\b|([A-Za-z_][A-Za-z0-9_]*!?)(\\s*\\()?`, "g");
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += A.esc(code.slice(last, m.index));
      if (m[1]) out += `<span class="tk-com">${A.esc(m[1])}</span>`;
      else if (m[2]) out += `<span class="tk-str">${A.esc(m[2])}</span>`;
      else if (m[3]) out += `<span class="tk-num">${A.esc(m[3])}</span>`;
      else if (m[4]) {
        const w = m[4];
        if (kw.has(w)) out += `<span class="tk-kw">${w}</span>`;
        else if (w.endsWith("!")) out += `<span class="tk-fn">${w}</span>`;
        else if (m[5]) out += `<span class="tk-fn">${w}</span>`;
        else if (/^[A-Z]/.test(w)) out += `<span class="tk-ty">${w}</span>`;
        else out += w;
        if (m[5]) out += A.esc(m[5]);
      }
      last = re.lastIndex;
    }
    return out + A.esc(code.slice(last));
  }

  /* ---------- highlighters for the other languages ---------- */
  const span = (cls, t) => `<span class="tk-${cls}">${A.esc(t)}</span>`;
  const OTHER = {
    java: {
      kw: "abstract assert boolean break byte case catch char class const continue default do double else enum extends final finally float for goto if implements import instanceof int interface long native new non-sealed package permits private protected public record return sealed short static strictfp super switch synchronized this throw throws transient try var void volatile when while yield true false null",
      com: "//[^\\n]*|/\\*[\\s\\S]*?\\*/",
      str: "\"\"\"[\\s\\S]*?\"\"\"|\"(?:\\\\.|[^\"\\\\\\n])*\"|'(?:\\\\.|[^'\\\\\\n])+'",
      ann: true, num: "\\d[\\d_]*\\.?\\d*(?:[eE][-+]?\\d+)?[lLfFdD]?",
    },
    sql: {
      kw: "select from where and or not in is null like between join inner left right full outer cross on as group by order having limit offset insert into values update set delete create table index view drop alter add column primary key foreign references unique default check constraint distinct union all exists case when then else end asc desc with recursive returning begin commit rollback transaction grant revoke varchar text integer int bigint serial boolean timestamp date numeric decimal true false over partition window count sum avg min max coalesce cast explain analyze vacuum if",
      ci: true, com: "--[^\\n]*|/\\*[\\s\\S]*?\\*/", str: "'(?:''|[^'])*'|\"[^\"\\n]*\"",
    },
    sh: {
      kw: "if then else elif fi for in do done while until case esac function return export local echo cd sudo exit set source alias unset readonly shift trap",
      com: "(?:^|(?<=\\s))#[^\\n]*", str: "\"(?:\\\\.|[^\"\\\\])*\"|'[^']*'", vars: true,
    },
    yml: { kw: "true false null yes no on off", com: "(?:^|(?<=\\s))#[^\\n]*", str: "\"(?:\\\\.|[^\"\\\\\\n])*\"|'[^'\\n]*'", keys: "^[ \\t]*-?[ \\t]*[A-Za-z0-9_.\\-\\[\\]]+(?=:(?:\\s|$))" },
    props: { kw: "true false", com: "^[ \\t]*[#!][^\\n]*", str: "\"(?:\\\\.|[^\"\\\\\\n])*\"", keys: "^[ \\t]*[A-Za-z0-9_.\\-\\[\\]]+(?=[ \\t]*[=:])" },
    json: { kw: "true false null", str: "\"(?:\\\\.|[^\"\\\\\\n])*\"", jsonKeys: true },
    http: { kw: "GET POST PUT PATCH DELETE HEAD OPTIONS TRACE CONNECT HTTP", str: "\"(?:\\\\.|[^\"\\\\\\n])*\"", keys: "^[A-Za-z0-9-]+(?=:\\s)" },
  };
  OTHER.yaml = OTHER.yml; OTHER.bash = OTHER.sh; OTHER.properties = OTHER.props;
  Object.values(OTHER).forEach((L) => { if (!L.set) L.set = new Set((L.kw || "").split(" ").map((w) => (L.ci ? w.toLowerCase() : w))); });

  function hlOther(code, L) {
    const parts = [];
    if (L.com) parts.push(`(${L.com})`); else parts.push("(\\u0000(?!))");
    parts.push(`(${L.str})`);
    parts.push(L.keys ? `(${L.keys})` : "(\\u0000(?!))");
    parts.push(L.ann ? "(@[A-Za-z_][A-Za-z0-9_.]*)" : "(\\u0000(?!))");
    parts.push(L.vars ? "(\\$\\{?[A-Za-z_][A-Za-z0-9_]*\\}?)" : "(\\u0000(?!))");
    parts.push(`\\b(${L.num || "\\d[\\d_]*\\.?\\d*(?:[eE][-+]?\\d+)?"})\\b`);
    parts.push("([A-Za-z_][A-Za-z0-9_\\-]*)(\\s*\\()?");
    const re = new RegExp(parts.join("|"), "gm");
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      if (m[0] === "") { re.lastIndex++; continue; }
      out += A.esc(code.slice(last, m.index));
      if (m[1]) out += span("com", m[1]);
      else if (m[2]) out += L.jsonKeys && /^\s*:/.test(code.slice(re.lastIndex)) ? span("fn", m[2]) : span("str", m[2]);
      else if (m[3]) out += span("fn", m[3]);
      else if (m[4]) out += span("fn", m[4]);
      else if (m[5]) out += span("ty", m[5]);
      else if (m[6]) out += span("num", m[6]);
      else if (m[7]) {
        let w = m[7];
        // identifiers with a hyphen only make sense in sh/yml/props/http; elsewhere split at the hyphen
        if (w.includes("-") && !L.keys && !L.vars && !(L.set.has(w))) { const cut = w.indexOf("-"); re.lastIndex = m.index + cut; w = w.slice(0, cut); m[8] = undefined; if (!w) { out += "-"; last = re.lastIndex = m.index + 1; continue; } }
        const key = L.ci ? w.toLowerCase() : w;
        if (L.set.has(key)) out += span("kw", w);
        else if (m[8]) out += span("fn", w);
        else if (/^[A-Z][a-z]/.test(w) && !L.ci && L !== OTHER.http) out += span("ty", w);
        else out += A.esc(w);
        if (m[8]) out += A.esc(m[8]);
      }
      last = re.lastIndex;
    }
    return out + A.esc(code.slice(last));
  }

  /* XML / HTML: tags, attribute names and values, comments. */
  function hlXml(code) {
    const re = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<[?!/]?[A-Za-z_][^>]*>/g;
    let out = "", last = 0, m;
    while ((m = re.exec(code))) {
      out += A.esc(code.slice(last, m.index));
      const t = m[0];
      if (t.startsWith("<!--") || t.startsWith("<![CDATA[")) out += span("com", t);
      else {
        const inner = /^(<[?!/]?)([A-Za-z_][\w:.-]*)([\s\S]*?)(\/?[?]?>)$/.exec(t);
        if (!inner) out += A.esc(t);
        else {
          out += A.esc(inner[1]) + span("kw", inner[2]);
          out += inner[3].replace(/([\w:.-]+)(\s*=\s*)("[^"]*"|'[^']*')|([^]+?)/g, (all, n, eq, v, other) =>
            other !== undefined ? A.esc(other) : span("fn", n) + A.esc(eq) + span("str", v));
          out += A.esc(inner[4]);
        }
      }
      last = re.lastIndex;
    }
    return out + A.esc(code.slice(last));
  }

  A.highlight = function (code, lang) {
    code = String(code);
    if (lang === "xml" || lang === "html") return hlXml(code);
    if (OTHER[lang]) return hlOther(code, OTHER[lang]);
    return hlClassic(code, lang);
  };

  /* Code block with one tab per language. Python tabs get Run / Edit / Reset, Java tabs get "How to run". */
  const LANG_TABS = [["py", "Python"], ["java", "Java"], ["rs", "Rust"], ["xml", "XML"], ["yml", "YAML"], ["props", "Properties"], ["sql", "SQL"], ["http", "HTTP"], ["json", "JSON"], ["sh", "Shell"]];
  let codeSeq = 0;
  A.codeBlock = function (c) {
    const id = "cb" + codeSeq++;
    const langs = [];
    LANG_TABS.forEach(([k, label]) => { if (c[k]) langs.push([k, label, c[k], k]); });
    (c.tabs || []).forEach((t) => langs.push([t[1] + langs.length, t[0], t[2], t[1]]));
    if (!langs.length) return "";
    const first = langs[0][3];
    const head = langs.map((l, i) => `<button type="button" data-cb="${id}" data-lang="${l[0]}" data-hl="${l[3]}" class="${i ? "" : "active"}" aria-pressed="${i ? "false" : "true"}">${l[1]}</button>`).join("");
    const bodies = langs.map((l, i) => `<pre class="code" data-cb="${id}" data-lang="${l[0]}" data-hl="${l[3]}" ${i ? "hidden" : ""}><code>${A.highlight(String(l[2]).replace(/^\n/, "").replace(/\s+$/, ""), l[3])}</code></pre>`).join("");
    const hasPy = langs.some((l) => l[3] === "py"), hasJava = langs.some((l) => l[3] === "java");
    const acts = (hasPy ? `<span class="ct-act" data-for="py" ${first === "py" ? "" : "hidden"}><button type="button" class="run-btn" data-run="${id}">▶ Run</button><button type="button" data-edit="${id}">Edit</button><button type="button" data-reset="${id}" hidden>Reset</button></span>` : "")
      + (hasJava ? `<span class="ct-act" data-for="java" ${first === "java" ? "" : "hidden"}><button type="button" data-howto="${id}" aria-expanded="false">How to run</button></span>` : "");
    return `<div class="code-tabs" data-block="${id}"><div class="ct-head">${head}<span class="ct-title">${A.esc(c.title || "")}</span>${acts}<button type="button" class="copy" data-copy="${id}">Copy</button></div>${bodies}</div>${c.note ? `<div class="small muted">${c.note}</div>` : ""}`;
  };

  A.store = {
    get(k, d) { try { const v = localStorage.getItem("atlas:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("atlas:" + k, JSON.stringify(v)); } catch (e) {} },
  };

  /* ---------- activity tracking ----------
     "activity": { "YYYY-MM-DD": { xp, chapter, exercise, quiz, card, run, milestone, focus, news } }  (local dates)
     "events":   the last 200 things you did, newest last: { at, kind, n, label, href } */
  A.XP = { chapter: 50, exercise: 30, quiz: 10, card: 2, run: 1, milestone: 40, focus: 1, news: 1 };
  const pad2 = (n) => String(n).padStart(2, "0");
  A.dayKey = (d = new Date()) => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
  A.parseDay = (k) => { const [y, m, d] = String(k).split("-").map(Number); return new Date(y, m - 1, d); };
  A.daysAgo = (k, now = new Date()) => Math.round((A.parseDay(A.dayKey(now)) - A.parseDay(k)) / 864e5);
  A.addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };

  A.track = function (kind, n = 1, meta = {}) {
    n = Number(n) || 0;
    if (n <= 0) return 0;
    const act = A.store.get("activity", {}) || {};
    const k = A.dayKey();
    const day = act[k] || { xp: 0 };
    const xp = (A.XP[kind] || 0) * n;
    day[kind] = (day[kind] || 0) + n;
    day.xp = (day.xp || 0) + xp;
    act[k] = day;
    A.store.set("activity", act);
    const ev = A.store.get("events", []) || [];
    const lastEv = ev[ev.length - 1], now = new Date();
    // Repeated small actions (runs, cards, focus minutes) on the same item merge into one line.
    if (lastEv && lastEv.kind === kind && (lastEv.label || "") === (meta.label || "") && now - new Date(lastEv.at) < 15 * 60e3) { lastEv.n = (lastEv.n || 1) + n; lastEv.at = now.toISOString(); }
    else ev.push({ at: now.toISOString(), kind, n, label: meta.label || "", href: meta.href || "" });
    A.store.set("events", ev.slice(-200));
    try { document.dispatchEvent(new CustomEvent("atlas:track", { detail: { kind, n, xp } })); } catch (e) {}
    return xp;
  };

  /* Levels: each level needs 100 XP more than the one before.
     Level 1 starts at 0 XP, level 2 at 100, level 3 at 300, level 4 at 600, level 5 at 1,000 (threshold = 50 × L × (L − 1)). */
  A.levelFloor = (L) => 50 * L * (L - 1);
  A.stats = {
    activity() { return A.store.get("activity", {}) || {}; },
    totalXp() { return Object.values(this.activity()).reduce((t, d) => t + (d.xp || 0), 0); },
    sum(kind) { return Object.values(this.activity()).reduce((t, d) => t + (d[kind] || 0), 0); },
    level(xp = this.totalXp()) {
      const L = Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * xp) / 50)) / 2));
      const floor = A.levelFloor(L), next = A.levelFloor(L + 1);
      return { level: L, xp, floor, next, into: xp - floor, need: next - floor, pct: Math.round(((xp - floor) / (next - floor)) * 100) };
    },
    streak(now = new Date()) {
      const act = this.activity(), on = (d) => (act[A.dayKey(d)] || {}).xp > 0;
      let d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      if (!on(d)) d = A.addDays(d, -1);
      let n = 0;
      while (on(d)) { n++; d = A.addDays(d, -1); }
      return n;
    },
    bestStreak() {
      const days = Object.keys(this.activity()).filter((k) => this.activity()[k].xp > 0).sort();
      let best = 0, run = 0, prev = null;
      days.forEach((k) => { run = prev && A.daysAgo(prev, A.parseDay(k)) === 1 ? run + 1 : 1; best = Math.max(best, run); prev = k; });
      return best;
    },
    goal() { const g = Number(A.store.get("goal", 60)); return g > 0 ? g : 60; },
    today() { const d = this.activity()[A.dayKey()] || { xp: 0 }; const goal = this.goal(); return { ...d, xp: d.xp || 0, goal, pct: Math.min(100, Math.round(((d.xp || 0) / goal) * 100)) }; },
    activeDays() { return Object.values(this.activity()).filter((d) => d.xp > 0).length; },
  };

  /* ---------- export / import / reset of everything saved under "atlas:" ---------- */
  const PREFIX = "atlas:";
  const allKeys = () => { const ks = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k && k.startsWith(PREFIX)) ks.push(k); } } catch (e) {} return ks.sort(); };
  A.exportData = function () {
    const data = {};
    allKeys().forEach((k) => { const raw = localStorage.getItem(k); try { data[k] = JSON.parse(raw); } catch (e) { data[k] = raw; } });
    return { app: "ai-engineer-atlas", version: 1, exported: new Date().toISOString(), data };
  };
  A.importData = function (obj) {
    if (typeof obj === "string") obj = JSON.parse(obj);
    const data = obj && typeof obj === "object" && obj.data && typeof obj.data === "object" ? obj.data : obj;
    if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("This file does not look like an AI Engineer Atlas export.");
    let n = 0;
    Object.entries(data).forEach(([k, v]) => {
      if (!k.startsWith(PREFIX) || k.length > 80) return;
      localStorage.setItem(k, JSON.stringify(v)); n++;
    });
    if (!n) throw new Error("No AI Engineer Atlas progress was found in this file.");
    return n;
  };
  A.resetData = function (keep = ["theme"]) {
    const ks = allKeys().filter((k) => !keep.includes(k.slice(PREFIX.length)));
    ks.forEach((k) => localStorage.removeItem(k));
    return ks.length;
  };
})();
