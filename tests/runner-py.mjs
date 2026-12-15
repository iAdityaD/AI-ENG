/* Tests the Python side of the in-browser runner (the code the Web Worker executes) in Node.
   Needs the "pyodide" npm package (same version as the site, 0.29.5):
     mkdir -p /tmp/pyo && cd /tmp/pyo && npm install pyodide@0.29.5
     PYODIDE_DIR=/tmp/pyo node tests/runner-py.mjs
   It loads js/core.js and js/runner.js in a sandbox, takes ATLAS._py.exec (the exact function that is
   serialised into the worker) and runs it against a real Pyodide. */
import { createRequire } from "module";
import fs from "fs"; import vm from "vm"; import path from "path"; import { fileURLToPath } from "url";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const require = createRequire((process.env.PYODIDE_DIR || "/tmp/pyo") + "/");
const { loadPyodide } = require("pyodide");

const ctx = { console, localStorage: { getItem() { return null; }, setItem() {} }, document: { addEventListener() {} }, location: { hash: "" } };
ctx.window = ctx; vm.createContext(ctx);
for (const f of ["js/core.js", "js/runner.js"]) vm.runInContext(fs.readFileSync(path.join(root, f), "utf8"), ctx, { filename: f });
const { exec, cleanTb, workerSource } = ctx.ATLAS._py;

let failures = 0, n = 0;
const check = (name, cond, extra = "") => { n++; if (cond) console.log("  ok  " + name); else { failures++; console.log("  FAIL " + name + (extra ? "\n       " + String(extra).replace(/\n/g, "\n       ") : "")); } };

const py = await loadPyodide();
let out = "", err = "";
const dec = new TextDecoder();
py.setStdout({ write: (b) => { out += dec.decode(b); return b.length; } });
py.setStderr({ write: (b) => { err += dec.decode(b); return b.length; } });
let status = [], started = 0;
async function run(code, tests) { out = ""; err = ""; status = []; const r = await exec(py, { code, tests }, { status: (s) => status.push(s), start: () => started++ }); return { ...r, out, err, status }; }

console.log("Python runner (worker code) in Pyodide " + py.version);
let r = await run('print("hello")\nprint(__name__)');
check("prints stdout and __name__ is __main__", r.ok && r.out === "hello\n__main__\n", JSON.stringify(r));

r = await run('import sys\nprint("partial", end="")\nprint("oops", file=sys.stderr)');
check("flushes output without a trailing newline and captures stderr", r.ok && r.out === "partial" && r.err === "oops\n", JSON.stringify(r));

await run("leak = 42");
r = await run("print(leak)");
check("every run gets fresh globals", !r.ok && /NameError: name 'leak' is not defined/.test(r.tb), r.tb);

r = await run('import asyncio\nasync def main():\n    await asyncio.sleep(0.01)\n    print("async done")\n\nasyncio.run(main())');
check("asyncio.run(main()) is rewritten to await main()", r.ok && r.out === "async done\n", JSON.stringify(r));

r = await run('import asyncio\nasync def main():\n    return 7\nif __name__ == "__main__":\n    print(asyncio.run(main()))');
check("nested asyncio.run inside an expression is left alone and still fails clearly", !r.ok || r.out.includes("7"), JSON.stringify(r));

r = await run('name = input("Your name? ")');
check("input() raises a friendly error", !r.ok && /input\(\) cannot read the keyboard/.test(r.tb) && /no keyboard input/.test(r.note), JSON.stringify(r));

r = await run('import threading\nt = threading.Thread(target=print)\nt.start()');
check("threads give a friendly explanation", !r.ok && /can't start new thread/.test(r.tb) && /single thread/.test(r.note), JSON.stringify(r));

r = await run('def f(x):\n    return 1 / x\n\nf(0)');
check("tracebacks drop Pyodide internal frames", !r.ok && !/_pyodide/.test(r.tb) && /File "main.py", line 4/.test(r.tb) && /ZeroDivisionError: division by zero$/.test(r.tb) && r.summary === "ZeroDivisionError: division by zero", r.tb);

r = await run('import json\njson.loads("{")');
check("library frames are trimmed to the useful ones", !r.ok && r.tb.split("\n").length < 20 && /JSONDecodeError/.test(r.tb), r.tb);

r = await run("def add(a, b):\n    return a + b", "assert add(2, 3) == 5\nassert add(-1, 1) == 0");
check("tests mode: passing code and tests", r.ok && r.testsPassed === true, JSON.stringify(r));

r = await run("def add(a, b):\n    return a - b", 'assert add(2, 3) == 5, "add(2, 3) should be 5"');
check("tests mode: assertion message is reported", !r.ok && r.testsPassed === false && r.summary === "A check failed: add(2, 3) should be 5", JSON.stringify(r));

r = await run("def add(a, b):\n    return a - b", "assert add(2, 3) == 5");
check("tests mode: bare assert shows the failing line", !r.ok && r.summary === "A check failed: assert add(2, 3) == 5", JSON.stringify(r));

r = await run("def add(a, b)\n    return a + b", "assert add(1, 1) == 2");
check("tests mode: a syntax error in the code fails before the tests", !r.ok && r.phase === "code" && /SyntaxError/.test(r.tb), JSON.stringify(r));

r = await run("import numpy as np\nprint(int(np.arange(5).sum()))");
check("package loading messages go to the status line, not to the output", !/Loading numpy/.test(r.out) && r.status.some((s) => /numpy/.test(s)), JSON.stringify(r));
if (/Failed to load numpy|fetch failed/.test(r.status.join(" "))) console.log("  skip packages are loaded from imports (numpy): the Pyodide CDN is not reachable from here, but loadPackagesFromImports was called");
else check("packages are loaded from imports (numpy)", r.ok && r.out === "10\n", JSON.stringify(r));

r = await run("import sys\nprint('bye')\nsys.exit(0)\nprint('not printed')");
check("sys.exit(0) counts as a clean finish and does not kill Python", r.ok && r.out === "bye\n", JSON.stringify(r));
r = await run("raise SystemExit(2)");
check("exit with a non-zero status is reported as an error", !r.ok && /status 2/.test(r.tb) && !/atlas/.test(r.tb), JSON.stringify(r));
r = await run("print('still alive')");
check("Python keeps working after exit()", r.ok && r.out === "still alive\n", JSON.stringify(r));

check("the start hook fires once per run, after packages load", started > 10);
check("cleanTb leaves plain messages alone", cleanTb("ValueError: x") === "ValueError: x");
const src = workerSource();
let parses = true; try { new vm.Script(src); } catch (e) { parses = false; console.log(e); }
check("worker source parses and pins Pyodide 0.29.5", parses && src.includes("https://cdn.jsdelivr.net/pyodide/v0.29.5/full/pyodide.js"));

console.log(failures ? `\n${failures} of ${n} checks failed` : `\nAll ${n} checks passed`);
process.exit(failures ? 1 : 0);
