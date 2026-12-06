/* Core registry + helpers. Content files call ATLAS.era(...) and ATLAS.add(...). */
(function () {
  const A = (window.ATLAS = {
    eras: [],
    milestones: [],
    pages: {},        // extra sections: tools, roadmap, frontier, china, side, glossary
    era(e) { this.eras.push(e); },
    add(m) { this.milestones.push(m); },
    page(key, obj) { this.pages[key] = obj; },
    subjects: [],     // foundation tracks: python, maths, ML, DL, GenAI, agents, Rust...
    subject(s) { this.subjects.push(s); },
    subj(id) { return this.subjects.find((s) => s.id === id); },
    byId(id) { return this.milestones.find((m) => m.id === id); },
  });

  A.esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const KW = {
    py: "and as assert async await break class continue def del elif else except False finally for from global if import in is lambda None nonlocal not or pass raise return True try while with yield self",
    rs: "as async await break const continue crate dyn else enum extern false fn for if impl in let loop match mod move mut pub ref return Self self static struct super trait true type unsafe use where while",
  };
  const KWSET = { py: new Set(KW.py.split(" ")), rs: new Set(KW.rs.split(" ")) };

  /* Small single-pass highlighter, good enough for teaching snippets. */
  A.highlight = function (code, lang) {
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
  };

  /* Code block with Python / Rust tabs. */
  let codeSeq = 0;
  A.codeBlock = function (c) {
    const id = "cb" + codeSeq++;
    const langs = [];
    if (c.py) langs.push(["py", "Python", c.py]);
    if (c.rs) langs.push(["rs", "Rust", c.rs]);
    if (c.sh) langs.push(["sh", "Shell", c.sh]);
    (c.tabs || []).forEach((t) => langs.push([t[1] + langs.length, t[0], t[2], t[1]]));
    const head = langs.map((l, i) => `<button data-cb="${id}" data-lang="${l[0]}" class="${i ? "" : "active"}">${l[1]}</button>`).join("");
    const bodies = langs.map((l, i) => `<pre class="code" data-cb="${id}" data-lang="${l[0]}" ${i ? "hidden" : ""}><code>${A.highlight(l[2].replace(/^\n/, "").replace(/\s+$/, ""), l[3] || l[0])}</code></pre>`).join("");
    return `<div class="code-tabs"><div class="ct-head">${head}<span class="ct-title">${A.esc(c.title || "")}</span><button class="copy" data-copy="${id}">Copy</button></div>${bodies}</div>${c.note ? `<div class="small muted">${c.note}</div>` : ""}`;
  };

  A.store = {
    get(k, d) { try { const v = localStorage.getItem("atlas:" + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem("atlas:" + k, JSON.stringify(v)); } catch (e) {} },
  };
})();
