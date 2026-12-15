/* In-browser Python (Pyodide in a Web Worker) and the code-block playground UI.
   ATLAS.runPython(code, { tests, onOut, onStatus }) -> Promise<{ ok, out, err, tb, ms, testsPassed, summary }>
   The worker is created lazily on the first run. Each run gets fresh globals with __name__ == "__main__". */
(function () {
  const A = window.ATLAS, esc = A.esc;
  const PYODIDE_URL = "https://cdn.jsdelivr.net/pyodide/v0.29.5/full/";
  const RUN_TIMEOUT_MS = 15000, LOAD_TIMEOUT_MS = 120000;

  /* ---------- the code that runs inside the worker (also unit-tested in Node) ----------
     These two functions must stay self-contained: they are serialised with toString() into the worker. */
  function atlasCleanTb(msg) {
    const lines = String(msg || "").replace(/\r/g, "").split("\n");
    while (lines.length && !lines[lines.length - 1].trim()) lines.pop();
    let start = -1;
    lines.forEach((l, i) => { if (l.indexOf("Traceback (most recent call last)") === 0) start = i; });
    if (start < 0) return lines.join("\n");
    const frames = [];
    let i = start + 1, tail = [];
    while (i < lines.length) {
      const l = lines[i];
      if (/^ {2}File "/.test(l)) {
        const fr = [l]; i++;
        while (i < lines.length && /^ {4}/.test(lines[i])) { fr.push(lines[i]); i++; }
        frames.push(fr);
      } else { tail = lines.slice(i); break; }
    }
    const internal = (fr) => /\/_pyodide\/|\/pyodide\/|pyodide\.asm|File "<frozen |File "<atlas>"/.test(fr[0]);
    let kept = frames.filter((fr) => !internal(fr));
    if (kept.length > 4) {
      const mine = kept.filter((fr) => /File "(main|tests)\.py"/.test(fr[0]));
      const lastFr = kept[kept.length - 1];
      kept = mine.indexOf(lastFr) >= 0 ? mine : mine.concat([lastFr]);
    }
    let out = ["Traceback (most recent call last):"].concat(...kept, tail);
    if (out.length > 24) out = ["Traceback (most recent call last):", "  ..."].concat(out.slice(-22));
    return out.join("\n");
  }

  async function atlasExec(py, msg, hooks) {
    hooks = hooks || {};
    const say = (t) => { if (hooks.status) hooks.status(String(t)); };
    const rewrite = (s) => String(s || "").replace(/^(\s*)asyncio\.run\((.*)\)\s*$/gm, "$1await $2");
    const code = rewrite(msg.code), tests = msg.tests ? rewrite(msg.tests) : "";
    const res = { ok: false, tb: "", summary: "", phase: "code", ms: 0, testsPassed: tests ? false : undefined };
    try { await py.loadPackagesFromImports(code + "\n" + tests, { messageCallback: say, errorCallback: say }); } catch (e) { /* missing packages surface as ImportError below */ }
    if (!py.globals.has("_atlas_exec")) py.runPython([
      "import ast, builtins, inspect, linecache, sys",
      "def _atlas_input(prompt=''):",
      "    raise RuntimeError('input() cannot read the keyboard in this browser playground. Put the value straight into your code instead, for example: name = \"Ada\"')",
      "builtins.input = _atlas_input",
      "async def _atlas_exec(src, filename, g):",
      "    linecache.cache[filename] = (len(src), None, src.splitlines(True), filename)",
      "    code = compile(src, filename, 'exec', flags=ast.PyCF_ALLOW_TOP_LEVEL_AWAIT, dont_inherit=True)",
      "    try:",
      "        r = eval(code, g)",
      "        if inspect.iscoroutine(r):",
      "            await r",
      "    except SystemExit as e:",
      "        if e.code not in (None, 0):",
      "            raise RuntimeError(f'The program called exit() with status {e.code!r}') from None",
    ].join("\n"), { filename: "<atlas>" });
    const runIn = py.globals.get("_atlas_exec");
    if (hooks.start) hooks.start();
    const g = py.globals.get("dict")();
    g.set("__name__", "__main__");
    const t0 = Date.now();
    try {
      await runIn(code, "main.py", g);
      if (tests) { res.phase = "tests"; await runIn(tests, "tests.py", g); res.testsPassed = true; }
      res.ok = true;
    } catch (e) {
      const raw = String((e && e.message) || e);
      const last = raw.trim().split("\n").pop() || "";
      {
        res.tb = atlasCleanTb(raw);
        res.summary = last;
        if (/can't start new thread/.test(raw)) res.note = "The browser runs Python on a single thread, so threading, multiprocessing and thread or process pools cannot start workers here. Use asyncio for concurrency in the playground, or run this example on your own machine with python3.";
        else if (/ModuleNotFoundError/.test(last)) res.note = "This package is not part of the browser build of Python (Pyodide). Many pure-Python packages can be installed with micropip, but large native packages such as torch only run on your own machine.";
        else if (/input\(\) cannot read/.test(raw)) res.note = "The playground has no keyboard input. Replace input() with a fixed value while you experiment.";
        if (res.phase === "tests" && /^AssertionError/.test(last)) {
          const m = /^AssertionError: ([\s\S]+)$/.exec(last);
          const lines = res.tb.split("\n"), at = lines.map((l) => /File "tests\.py"/.test(l)).lastIndexOf(true);
          const src = at >= 0 && lines[at + 1] ? lines[at + 1].trim() : "";
          res.summary = m ? "A check failed: " + m[1] : "A check failed" + (src ? ": " + src : ".");
        } else if (res.phase === "tests") res.summary = "Your code ran, but a check raised " + last;
      }
    } finally {
      res.ms = Date.now() - t0;
      try { py.runPython("import sys\nsys.stdout.flush()\nsys.stderr.flush()"); } catch (e) {}
      try { g.destroy(); runIn.destroy(); } catch (e) {}
    }
    return res;
  }

  function atlasWorkerMain() {
    /* global loadPyodide, PYODIDE_INDEX, atlasExec */
    let pyP = null, cur = null;
    const dec = { out: new TextDecoder(), err: new TextDecoder() };
    const boot = () => pyP || (pyP = loadPyodide({ indexURL: PYODIDE_INDEX }).then((py) => {
      py.setStdout({ write: (b) => { postMessage({ id: cur, type: "out", s: dec.out.decode(b, { stream: true }) }); return b.length; } });
      py.setStderr({ write: (b) => { postMessage({ id: cur, type: "err", s: dec.err.decode(b, { stream: true }) }); return b.length; } });
      return py;
    }));
    self.onmessage = async (ev) => {
      const m = ev.data || {};
      try {
        const py = await boot();
        cur = m.id;
        postMessage({ id: m.id, type: "ready" });
        const result = await atlasExec(py, m, { status: (s) => postMessage({ id: m.id, type: "status", s }), start: () => postMessage({ id: m.id, type: "start" }) });
        postMessage({ id: m.id, type: "done", result });
      } catch (e) { postMessage({ id: m.id, type: "fail", error: String((e && e.message) || e) }); }
    };
  }

  function workerSource() {
    return [
      `importScripts(${JSON.stringify(PYODIDE_URL + "pyodide.js")});`,
      `const PYODIDE_INDEX = ${JSON.stringify(PYODIDE_URL)};`,
      atlasCleanTb.toString(), atlasExec.toString(),
      `(${atlasWorkerMain.toString()})();`,
    ].join("\n");
  }
  A._py = { exec: atlasExec, cleanTb: atlasCleanTb, workerSource, PYODIDE_URL };

  /* ---------- main-thread side ---------- */
  let worker = null, ready = false, seq = 0, queue = Promise.resolve();
  const handlers = {};
  function makeWorker() {
    const url = URL.createObjectURL(new Blob([workerSource()], { type: "text/javascript" }));
    const w = new Worker(url);
    w.onmessage = (ev) => { const m = ev.data || {}; const h = handlers[m.id]; if (h) h(m); };
    w.onerror = (ev) => {
      ev.preventDefault && ev.preventDefault();
      Object.values(handlers).forEach((h) => h({ type: "fail", error: "Python could not be downloaded. Check your internet connection (the runner loads Pyodide from cdn.jsdelivr.net) and try again." }));
      killWorker();
    };
    return w;
  }
  function killWorker() { if (worker) { try { worker.terminate(); } catch (e) {} } worker = null; ready = false; }
  A.runnerReady = () => ready;

  function runOne(code, opts) {
    const onOut = opts.onOut || (() => {}), onStatus = opts.onStatus || (() => {});
    return new Promise((resolve) => {
      if (typeof Worker === "undefined" || typeof Blob === "undefined") {
        resolve({ ok: false, out: "", err: "", tb: "", ms: 0, summary: "This browser cannot run Python here because Web Workers are not available.", testsPassed: opts.tests ? false : undefined });
        return;
      }
      const id = ++seq;
      let out = "", err = "", runTimer = null, done = false;
      const finish = (r, kill) => {
        if (done) return; done = true;
        clearTimeout(runTimer); clearTimeout(loadTimer); delete handlers[id];
        if (kill) killWorker();
        resolve({ ok: !!r.ok, out, err: err + (r.tb ? (err && !err.endsWith("\n") ? "\n" : "") + r.tb : ""), tb: r.tb || "", note: r.note || "", ms: r.ms || 0, summary: r.summary || "", testsPassed: opts.tests ? !!r.testsPassed : undefined });
      };
      if (!worker) worker = makeWorker();
      onStatus(ready ? "Running…" : "Loading Python, the first run downloads about 10 MB…");
      const slow = () => finish({ ok: false, summary: "Python or one of its packages took too long to download. Check your connection and press Run again." }, true);
      let loadTimer = setTimeout(slow, LOAD_TIMEOUT_MS);
      handlers[id] = (m) => {
        if (m.type === "ready") { ready = true; clearTimeout(loadTimer); loadTimer = setTimeout(slow, LOAD_TIMEOUT_MS); onStatus("Preparing…"); }
        else if (m.type === "status") onStatus(m.s);
        else if (m.type === "start") { onStatus("Running…"); clearTimeout(loadTimer); clearTimeout(runTimer); runTimer = setTimeout(() => finish({ ok: false, summary: "Stopped after 15 seconds. The code may contain an endless loop or a very slow step. Python has been restarted, so you can fix it and run again.", tb: "TimeoutError: the run took longer than 15 seconds" }, true), RUN_TIMEOUT_MS); }
        else if (m.type === "out") { out += m.s; onOut("out", m.s); }
        else if (m.type === "err") { err += m.s; onOut("err", m.s); }
        else if (m.type === "done") finish(m.result || {});
        else if (m.type === "fail") finish({ ok: false, summary: m.error, tb: "" }, /download|load/i.test(m.error));
      };
      worker.postMessage({ id, code: String(code || ""), tests: opts.tests || "" });
    });
  }
  /* Runs are queued so two buttons pressed quickly never share one interpreter at the same time. */
  A.runPython = function (code, opts = {}) {
    const p = queue.then(() => runOne(code, opts));
    queue = p.catch(() => {});
    return p;
  };

  /* ---------- playground UI helpers (used by code blocks, exercises and the scratchpad) ---------- */
  const P = (A.play = {});
  P.editorHtml = (value, attrs = "") => `<textarea class="code-editor" spellcheck="false" autocapitalize="off" autocomplete="off" ${attrs}>${esc(value)}</textarea>`;
  P.autosize = (ta) => { if (!ta) return; const lines = ta.value.split("\n").length; ta.rows = Math.min(40, Math.max(4, lines + 1)); if (ta.scrollHeight) { ta.style.height = "auto"; ta.style.height = ta.scrollHeight + 2 + "px"; } };
  P.panelHtml = (key) => `<div class="run-out" data-out="${esc(key)}" aria-live="polite"><div class="ro-head"><span class="ro-label">Output</span><span class="ro-status"></span><button type="button" class="ro-clear" data-clear-out>Clear</button></div><pre class="ro-body"></pre></div>`;
  P.panelAfter = function (el, key) {
    let next = el.nextElementSibling;
    if (next && next.classList.contains("small") && next.classList.contains("muted")) next = next.nextElementSibling;
    if (next && next.matches && next.classList.contains("run-out") && next.dataset.out === String(key)) return next;
    const wrap = document.createElement("div"); wrap.innerHTML = P.panelHtml(key);
    const panel = wrap.firstElementChild;
    const anchor = el.nextElementSibling && el.nextElementSibling.classList.contains("small") && el.nextElementSibling.classList.contains("muted") ? el.nextElementSibling : el;
    anchor.after(panel);
    return panel;
  };
  const append = (body, kind, s) => { const sp = document.createElement("span"); if (kind === "err") sp.className = "ro-err"; else if (kind === "note") sp.className = "ro-note"; sp.textContent = s; body.appendChild(sp); };
  /* Run code and stream into a panel. opts: { tests, label, href } */
  P.run = async function (code, panel, opts = {}) {
    const body = panel.querySelector(".ro-body"), status = panel.querySelector(".ro-status");
    panel.hidden = false; body.textContent = ""; panel.classList.remove("ok", "fail");
    const res = await A.runPython(code, { tests: opts.tests, onOut: (k, s) => append(body, k, s), onStatus: (t) => (status.textContent = t) });
    if (res.tb) append(body, "err", (body.textContent && !body.textContent.endsWith("\n") ? "\n" : "") + res.tb + "\n");
    else if (!res.ok && res.summary) append(body, "err", res.summary + "\n");
    if (res.note) append(body, "note", "\n" + res.note + "\n");
    if (!body.textContent) append(body, "note", opts.tests ? "" : "(no output)");
    const secs = res.ms >= 1000 ? (res.ms / 1000).toFixed(1) + " s" : res.ms + " ms";
    status.textContent = res.ok ? `Finished in ${secs}` : "Stopped with an error";
    panel.classList.add(res.ok ? "ok" : "fail");
    A.track("run", 1, { label: opts.label || "Ran Python code", href: opts.href || location.hash });
    return res;
  };
  const heading = (el) => { const ch = el.closest(".chapter"); const h = ch ? ch.querySelector("h2") : document.querySelector("#main h1"); return h ? h.textContent.trim() : document.title; };
  P.label = (el) => "Ran code in " + heading(el);

  /* ---------- code-block behaviour (event delegation) ---------- */
  const activeLang = (block) => { const b = block.querySelector(".ct-head button[data-lang].active"); return b ? { lang: b.dataset.lang, hl: b.dataset.hl || b.dataset.lang } : null; };
  const editorFor = (block, lang) => block.querySelector(`textarea.code-editor[data-lang="${lang}"]`);
  P.syncBlock = function (block) {
    const a = activeLang(block); if (!a) return;
    block.querySelectorAll(".ct-act").forEach((s) => (s.hidden = s.dataset.for !== a.hl));
    const reset = block.querySelector("[data-reset]"), edit = block.querySelector("[data-edit]");
    const editing = !!editorFor(block, a.lang);
    if (reset) reset.hidden = !editing;
    if (edit) edit.textContent = editing ? "Editing" : "Edit";
  };
  const codeOf = (block) => {
    const a = activeLang(block); if (!a) return "";
    const ta = editorFor(block, a.lang); if (ta) return ta.value;
    const pre = block.querySelector(`pre[data-lang="${a.lang}"]`); return pre ? pre.textContent : "";
  };
  const JAVA_HOWTO = `<div class="howto" data-howto-panel><b>Run this Java example on your computer</b>
    <ol><li>Install a JDK, version 21 or newer (for example Eclipse Temurin from adoptium.net). Check it with <code>java -version</code>.</li>
    <li>Save the code in a file such as <code>Main.java</code>.</li>
    <li>Run <code>java Main.java</code> in a terminal. Since Java 11 the launcher compiles a single source file in memory and runs its first class, so you do not need <code>javac</code> for small examples.</li></ol>
    <p class="small">Spring Boot examples need a real project: create one at <a href="https://start.spring.io" target="_blank" rel="noopener noreferrer">start.spring.io</a> with the dependencies the lesson names, put the class under <code>src/main/java</code>, and start it with <code>./mvnw spring-boot:run</code> or <code>./gradlew bootRun</code>.</p></div>`;
  P.JAVA_HOWTO = JAVA_HOWTO;

  function copyText(text, btn) {
    const done = () => { btn.textContent = "Copied"; setTimeout(() => (btn.textContent = "Copy"), 1200); };
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, () => {}); return; }
    try { const t = document.createElement("textarea"); t.value = text; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); done(); } catch (e) {}
  }

  document.addEventListener("click", (e) => {
    const t = e.target;
    const tabBtn = t.closest(".ct-head button[data-cb][data-lang]");
    if (tabBtn) {
      const block = tabBtn.closest(".code-tabs"), lang = tabBtn.dataset.lang;
      block.querySelectorAll(".ct-head button[data-lang]").forEach((b) => { const on = b.dataset.lang === lang; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
      block.querySelectorAll("pre[data-lang]").forEach((p) => (p.hidden = p.dataset.lang !== lang || !!editorFor(block, p.dataset.lang)));
      block.querySelectorAll("textarea.code-editor[data-lang]").forEach((ta) => (ta.hidden = ta.dataset.lang !== lang));
      P.syncBlock(block);
      return;
    }
    const cp = t.closest("button.copy[data-copy]");
    if (cp) { copyText(codeOf(cp.closest(".code-tabs")), cp); return; }
    const run = t.closest("button[data-run]");
    if (run) {
      const block = run.closest(".code-tabs");
      run.disabled = true; const old = run.textContent; run.textContent = "Running…";
      P.run(codeOf(block), P.panelAfter(block, run.dataset.run), { label: P.label(block) }).finally(() => { run.disabled = false; run.textContent = old; });
      return;
    }
    const ed = t.closest("button[data-edit]");
    if (ed) {
      const block = ed.closest(".code-tabs"), a = activeLang(block);
      let ta = editorFor(block, a.lang);
      if (!ta) {
        const pre = block.querySelector(`pre[data-lang="${a.lang}"]`);
        const wrap = document.createElement("div");
        wrap.innerHTML = P.editorHtml(pre.textContent, `data-lang="${esc(a.lang)}" aria-label="Edit the example code"`);
        ta = wrap.firstElementChild; pre.after(ta); pre.hidden = true;
      }
      P.syncBlock(block); P.autosize(ta); ta.focus();
      return;
    }
    const rs = t.closest("button[data-reset]");
    if (rs) {
      const block = rs.closest(".code-tabs"), a = activeLang(block), ta = editorFor(block, a.lang);
      if (ta) ta.remove();
      const pre = block.querySelector(`pre[data-lang="${a.lang}"]`); if (pre) pre.hidden = false;
      P.syncBlock(block);
      const runBtn = block.querySelector("[data-run]"); if (runBtn) runBtn.focus();
      return;
    }
    const how = t.closest("button[data-howto]");
    if (how) {
      const block = how.closest(".code-tabs");
      const next = block.nextElementSibling;
      if (next && next.hasAttribute("data-howto-panel")) { next.remove(); how.setAttribute("aria-expanded", "false"); }
      else { block.insertAdjacentHTML("afterend", JAVA_HOWTO); how.setAttribute("aria-expanded", "true"); }
      return;
    }
    const clr = t.closest("[data-clear-out]");
    if (clr) { const p = clr.closest(".run-out"); p.querySelector(".ro-body").textContent = ""; p.querySelector(".ro-status").textContent = ""; p.classList.remove("ok", "fail"); return; }
  });

  /* Editor keys: Tab inserts four spaces (press Escape first to move focus with Tab), Ctrl/Cmd+Enter runs. */
  let escaped = null;
  document.addEventListener("keydown", (e) => {
    const ta = e.target;
    if (!ta || !ta.matches || !ta.matches("textarea.code-editor")) return;
    if (e.key === "Escape") { escaped = ta; return; }
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      const scope = ta.closest(".code-tabs, .exercise, .scratch");
      const btn = scope && scope.querySelector("[data-run], .js-run");
      if (btn && !btn.disabled) btn.click();
      return;
    }
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey && !e.altKey && !e.metaKey) {
      if (escaped === ta) { escaped = null; return; }
      e.preventDefault();
      const s = ta.selectionStart, en = ta.selectionEnd;
      ta.value = ta.value.slice(0, s) + "    " + ta.value.slice(en);
      ta.selectionStart = ta.selectionEnd = s + 4;
      ta.dispatchEvent(new Event("input", { bubbles: true }));
    }
  });
  document.addEventListener("input", (e) => { if (e.target.matches && e.target.matches("textarea.code-editor")) { escaped = null; P.autosize(e.target); } });
})();
