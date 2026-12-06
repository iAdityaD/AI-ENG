/* Subject: Core Python, part 2 (chapters 7-10). Appends to the "python-core" subject defined in python-core.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subj("python-core").chapters.push(
  {
    id: "functions", title: "Functions: defining, calling, parameters",
    lead: "Package logic once, give it a name, call it anywhere. Every parameter kind explained.",
    sections: [
      { t: "Why functions exist", body: `<p>A <b>function</b> is a named block of code that takes inputs (<b>arguments</b>), does work, and gives back an output (<b>return value</b>). Functions remove duplication (write the logic once), give a name to an idea (<code>tokenize</code> says more than ten lines of string handling), and make code testable (call it with known inputs, check the output). In AI code you will write functions for loading data, preprocessing, scoring, calling a model, and every tool an agent can use.</p>`,
        diagram: D.flow([{ t: "Arguments", s: "inputs" }, { t: "def f(params):", s: "body runs", c: "acc" }, { t: "return value", s: "output", c: "alt" }]), caption: "Inputs go in through parameters, one value comes out through return." },
      { t: "Defining and calling", body: `<p><code>def</code> creates a function object and binds it to a name. The indented body runs only when the function is <b>called</b> with parentheses. <code>return</code> ends the function and sends a value back; a function with no <code>return</code> (or a bare <code>return</code>) returns <code>None</code>. To return several values, return a tuple and unpack it.</p>`,
        syntax: R`
def name(param1, param2):
    """Docstring: what the function does."""
    ...body...
    return result

value = name(arg1, arg2)`, code: R`
def count_tokens(text):
    """Rough token count: about 4 characters per token."""
    return max(1, len(text) // 4)

def stats(nums):
    return min(nums), max(nums), sum(nums) / len(nums)   # a tuple

print(count_tokens("Attention is all you need"))
lo, hi, mean = stats([3, 9, 6])
print(lo, hi, mean)

def log(msg):
    print("[log]", msg)          # no return statement
result = log("hello")
print(result)`, output: R`
6
3 9 6.0
[log] hello
None` },
      { t: "Parameters vs arguments, positional vs keyword", body: `<p><b>Parameters</b> are the names in the definition; <b>arguments</b> are the values you pass. Arguments can be passed by <b>position</b> (matched left to right) or by <b>keyword</b> (<code>name=value</code>, any order). Keywords make calls self-documenting: <code>generate(prompt, temperature=0.2)</code> is clearer than <code>generate(prompt, 0.2)</code>. Positional arguments must come before keyword arguments in a call.</p>`, code: R`
def make_request(model, prompt, max_tokens):
    return f"{model} | {max_tokens} | {prompt}"

print(make_request("small", "Hi", 64))                       # positional
print(make_request(prompt="Hi", max_tokens=64, model="big"))  # keyword, any order
print(make_request("small", max_tokens=32, prompt="Yo"))      # mixed`, output: R`
small | 64 | Hi
big | 64 | Hi
small | 32 | Yo` },
      { t: "Default values and the mutable-default trap", body: `<p>A parameter can have a <b>default</b> used when the caller omits it. Defaults are evaluated <b>once</b>, when <code>def</code> runs, not on every call. So a mutable default (list, dict) is shared across calls and accumulates state. Use <code>None</code> as the default and create the object inside.</p>`, code: R`
def add_item_bad(item, bucket=[]):
    bucket.append(item)
    return bucket
print(add_item_bad("a"), add_item_bad("b"))    # same list both times!

def add_item(item, bucket=None):
    if bucket is None:
        bucket = []
    bucket.append(item)
    return bucket
print(add_item("a"), add_item("b"))`, output: R`
['a', 'b'] ['a', 'b']
['a'] ['b']`, warn: "Never use a list, dict or set as a default value. Use None and build it inside the function." },
      { t: "*args and **kwargs: any number of arguments", body: `<p><code>*args</code> collects extra positional arguments into a <b>tuple</b>; <code>**kwargs</code> collects extra keyword arguments into a <b>dict</b>. The names are convention; the stars do the work. At the call site the stars do the reverse: <code>*seq</code> spreads a sequence into positional arguments and <code>**d</code> spreads a dict into keyword arguments. This is how wrapper functions forward everything to another function.</p>`, code: R`
def total(*args):
    print(type(args), args)
    return sum(args)
print(total(1, 2, 3))

def call_model(prompt, **kwargs):
    settings = {"temperature": 1.0, "max_tokens": 256}
    settings.update(kwargs)
    return prompt, settings
print(call_model("Hi", temperature=0.2))

nums = [4, 5]
opts = {"temperature": 0.0, "top_p": 0.9}
print(total(*nums), call_model("Yo", **opts))`, output: R`
<class 'tuple'> (1, 2, 3)
6
('Hi', {'temperature': 0.2, 'max_tokens': 256})
<class 'tuple'> (4, 5)
9 ('Yo', {'temperature': 0.0, 'max_tokens': 256, 'top_p': 0.9})` },
      { t: "Keyword-only and positional-only parameters", body: `<p>A bare <code>*</code> in the parameter list makes every parameter after it <b>keyword-only</b>: callers must name them, which prevents mixing up flags. A <code>/</code> makes parameters before it <b>positional-only</b>. The full order is: positional-only, <code>/</code>, normal, <code>*args</code> or <code>*</code>, keyword-only, <code>**kwargs</code>.</p>`,
        syntax: R`
def f(pos_only, /, normal, *, kw_only, **kwargs): ...`, code: R`
def train(model, data, *, epochs=3, lr=1e-3):
    return f"{model} on {data}: {epochs} epochs @ {lr}"

print(train("mlp", "mnist", epochs=5))
try:
    train("mlp", "mnist", 5)
except TypeError as e:
    print("TypeError:", e)`, output: R`
mlp on mnist: 5 epochs @ 0.001
TypeError: train() takes 2 positional arguments but 3 were given`, tip: "Put flags and hyperparameters after * so call sites always say what each number means." },
      { t: "Docstrings and type hints", body: `<p>A <b>docstring</b> is a string literal as the first line of the body; <code>help(f)</code> and editors show it. <b>Type hints</b> annotate expected types. Python does not enforce them at runtime, but editors, <code>mypy</code>/<code>pyright</code> and libraries like Pydantic and FastAPI use them. Modern syntax: <code>list[str]</code>, <code>dict[str, int]</code>, <code>X | None</code>.</p>`, code: R`
def chunk(text: str, size: int = 200, overlap: int = 20) -> list[str]:
    """Split text into overlapping chunks of size characters.

    Args:
        text: the document.
        size: characters per chunk.
        overlap: characters shared by neighbouring chunks.
    """
    step = size - overlap
    return [text[i:i + size] for i in range(0, len(text), step)]

parts = chunk("abcdefghij", size=4, overlap=1)
print(parts)
print(chunk.__annotations__["return"])`, output: R`
['abcd', 'defg', 'ghij', 'j']
list[str]` },
      { t: "Arguments are passed by object reference", body: `<p>Python passes a reference to the object, not a copy. If the function <b>mutates</b> a mutable argument (append to a list), the caller sees the change. If it <b>rebinds</b> the parameter name (<code>x = ...</code>), the caller does not. Prefer returning new values over mutating inputs; it makes code easier to reason about.</p>`, code: R`
def mutate(items):
    items.append(99)

def rebind(items):
    items = [0]          # local name now points elsewhere

data = [1, 2]
mutate(data); print(data)
rebind(data); print(data)`, output: R`
[1, 2, 99]
[1, 2, 99]` },
    ],
    pitfalls: ["Forgetting return, so the function gives None.", "Mutable default arguments shared across calls.", "Calling a function without parentheses (f instead of f()) gives the function object itself.", "Mutating an argument the caller did not expect to change."],
    why: [["Why are defaults evaluated once?", "def is a statement that runs once and stores default values on the function object; this is fast and simple, at the cost of the mutable-default trap."], ["Why keyword-only parameters?", "Calls like f(x, True, False, 3) are unreadable and fragile; forcing names makes intent explicit and lets you reorder parameters safely."]],
    recall: [["What does a function return with no return statement?", "None."], ["What type is *args inside the function?", "A tuple."], ["What type is **kwargs?", "A dict."], ["How do you make parameters keyword-only?", "Put them after a bare * (or after *args)."], ["Safe default for a list parameter?", "None, then create the list inside."]],
  },
  {
    id: "scope", title: "Scope, closures, lambdas and recursion",
    lead: "Where names live, functions as values, small anonymous functions, and functions that call themselves.",
    sections: [
      { t: "Scope and the LEGB rule", body: `<p>A <b>scope</b> is the region where a name is visible. When Python looks up a name it searches four scopes in order: <b>L</b>ocal (inside the current function), <b>E</b>nclosing (outer functions), <b>G</b>lobal (the module), <b>B</b>uilt-in (<code>len</code>, <code>print</code>...). The first match wins. Assigning to a name inside a function makes it local to that function unless you declare otherwise.</p>`,
        diagram: D.stack([{ t: "Built-in: len, print, range, Exception", c: "hi" }, { t: "Global: names at module top level", c: "alt" }, { t: "Enclosing: outer function's names", c: "vio" }, { t: "Local: names assigned in this function", c: "acc" }].reverse(), { label: "LEGB scopes" }), caption: "Lookup starts at Local (bottom) and moves outward until the name is found." },
      { t: "global and nonlocal", body: `<p>To <b>assign</b> to a module-level name from inside a function, declare it <code>global</code>. To assign to a variable of an enclosing function, declare it <code>nonlocal</code>. Reading never needs a declaration. Use both sparingly; global mutable state makes code hard to test.</p>`, code: R`
calls = 0
def track():
    global calls
    calls += 1
track(); track()
print(calls)

def counter():
    n = 0
    def inc():
        nonlocal n
        n += 1
        return n
    return inc
c = counter()
print(c(), c(), c())`, output: R`
2
1 2 3`, warn: "Without the declaration, calls += 1 raises UnboundLocalError: the assignment makes calls local, and it is read before being set." },
      { t: "Functions are objects; closures", body: `<p>Functions are values: you can store them in variables, lists and dicts, pass them as arguments, and return them. A function defined inside another function remembers the enclosing variables even after the outer function returns. That captured environment is a <b>closure</b>. Closures are how decorators, callbacks and factories work.</p>`, code: R`
def make_scaler(factor):
    def scale(x):
        return x * factor          # factor is captured
    return scale

double, to_percent = make_scaler(2), make_scaler(100)
print(double(21), to_percent(0.873))

ops = {"add": lambda a, b: a + b, "mul": lambda a, b: a * b}
print(ops["mul"](6, 7))`, output: R`
42 87.3
42` },
      { t: "Lambda expressions", body: `<p><code>lambda params: expression</code> creates a small anonymous function whose body is a single expression (no statements, no <code>return</code>). Use it for short throwaway functions passed to <code>sorted</code>, <code>max</code>, <code>min</code>, <code>map</code> or <code>filter</code>. If it needs a name or more than one line, use <code>def</code>.</p>`,
        syntax: R`
lambda x: x * 2
lambda a, b=1: a + b
sorted(items, key=lambda item: item["score"], reverse=True)`, code: R`
runs = [{"name": "a", "loss": 0.42}, {"name": "b", "loss": 0.31}, {"name": "c", "loss": 0.55}]
print([r["name"] for r in sorted(runs, key=lambda r: r["loss"])])
print(min(runs, key=lambda r: r["loss"])["name"])
print(list(map(lambda x: x ** 2, [1, 2, 3])))
print(list(filter(lambda r: r["loss"] < 0.5, runs)))`, output: R`
['b', 'a', 'c']
b
[1, 4, 9]
[{'name': 'a', 'loss': 0.42}, {'name': 'b', 'loss': 0.31}]`, tip: "A comprehension is usually clearer than map/filter with a lambda: [x ** 2 for x in nums]." },
      { t: "Higher-order functions", body: `<p>A <b>higher-order function</b> takes a function as an argument or returns one. Built-ins: <code>sorted(key=)</code>, <code>map</code>, <code>filter</code>, <code>max(key=)</code>. From <code>functools</code>: <code>reduce</code> (fold a sequence into one value), <code>partial</code> (pre-fill some arguments). This style shows up everywhere in ML code: you pass loss functions, metrics, callbacks and transforms.</p>`, code: R`
from functools import reduce, partial

def apply_all(x, transforms):
    for t in transforms:
        x = t(x)
    return x

pipeline = [str.strip, str.lower, lambda s: s.replace("  ", " ")]
print(repr(apply_all("  Hello  WORLD ", pipeline)))

print(reduce(lambda acc, x: acc * x, [1, 2, 3, 4], 1))
round2 = partial(round, ndigits=2)
print(round2(3.14159))`, output: R`
'hello world'
24
3.14` },
      { t: "Recursion and the call stack", body: `<p>A <b>recursive</b> function calls itself on a smaller version of the problem. It needs a <b>base case</b> that stops the recursion and a <b>recursive case</b> that moves toward it. Each call gets its own <b>frame</b> on the call stack; frames are removed as calls return. Python limits depth (about 1000 by default) and does not optimise tail calls, so deep recursion raises <code>RecursionError</code>; use a loop for long chains. Recursion is natural for trees: nested JSON, file systems, parse trees.</p>`,
        diagram: D.stack([{ t: "fact(3) → 3 * fact(2)", c: "acc" }, { t: "fact(2) → 2 * fact(1)", c: "vio" }, { t: "fact(1) → base case, return 1", c: "alt" }], { label: "call stack" }), caption: "Calls pile up until the base case, then results flow back down the stack: 1 → 2 → 6." , code: R`
def fact(n):
    if n <= 1:            # base case
        return 1
    return n * fact(n - 1)  # recursive case
print(fact(5))

def depth(obj):
    """Depth of nested lists/dicts (e.g. a JSON response)."""
    if isinstance(obj, dict):
        return 1 + max((depth(v) for v in obj.values()), default=0)
    if isinstance(obj, list):
        return 1 + max((depth(v) for v in obj), default=0)
    return 0
print(depth({"choices": [{"message": {"content": "hi"}}]}))`, output: R`
120
4` },
    ],
    pitfalls: ["UnboundLocalError from assigning to a global name without declaring it.", "Late binding in closures: lambdas created in a loop all see the final loop value; bind with a default (lambda x, i=i: ...).", "Recursion with no reachable base case (RecursionError)."],
    why: [["Why does assignment make a name local?", "Python decides scope at compile time by looking for assignments in the function body; this keeps lookups fast and predictable."], ["Why use closures instead of classes?", "For a single behaviour with a little state (a counter, a configured scaler) a closure is shorter; when there are several methods, a class is clearer."]],
    recall: [["What does LEGB stand for?", "Local, Enclosing, Global, Built-in: the name lookup order."], ["Keyword to assign to an outer function's variable?", "nonlocal."], ["What can a lambda body contain?", "A single expression."], ["What are the two parts of a recursive function?", "Base case and recursive case."], ["What is a closure?", "An inner function plus the enclosing variables it captured."]],
  },
  {
    id: "modules", title: "Modules, packages, environments and the standard library",
    lead: "Split code across files, install other people's code safely, and know the batteries Python ships with.",
    sections: [
      { t: "Modules and import", body: `<p>A <b>module</b> is any <code>.py</code> file. <code>import</code> runs the module once (the first time), caches it in <code>sys.modules</code>, and binds a name to it. Subsequent imports reuse the cached module. There are several forms; prefer importing the module or specific names, and avoid <code>from x import *</code> because it hides where names come from.</p>`,
        syntax: R`
import math                    # use as math.sqrt
import numpy as np             # alias
from pathlib import Path       # bring one name in
from collections import Counter, defaultdict
from . import utils            # relative import inside a package`, code: R`
import math
from statistics import mean, stdev
import random as rnd

rnd.seed(0)
scores = [rnd.randint(60, 100) for _ in range(5)]
print(scores, round(mean(scores), 1), round(stdev(scores), 1))
print(math.sqrt(16), math.log(math.e), math.pi)`, output: R`
[84, 86, 62, 76, 92] 80 11.6
4.0 1.0 3.141592653589793` },
      { t: "if __name__ == '__main__'", body: `<p>Every module has a <code>__name__</code>. When you run a file directly it is <code>"__main__"</code>; when it is imported it is the module's name. Guarding script code with this check lets a file be both a reusable module and a runnable script without running the script part on import.</p>`, code: R`
# tokenizer.py
def tokenize(text):
    return text.lower().split()

if __name__ == "__main__":
    # runs with: python tokenizer.py
    # does NOT run with: from tokenizer import tokenize
    print(tokenize("Hello World"))`, output: R`
['hello', 'world']` },
      { t: "Packages and project layout", body: `<p>A <b>package</b> is a directory of modules, usually with an <code>__init__.py</code> (which runs on import and can expose a public API). Import submodules with dots. Python finds modules by searching <code>sys.path</code>: the script's directory, installed packages (site-packages) and paths you add. The modern layout puts code under <code>src/</code> and metadata in <code>pyproject.toml</code>.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 460 230" role="img" aria-label="package layout"><g class="dg-mono">
<text x="20" y="28" class="dg-text" text-anchor="start">my-rag/</text>
<text x="40" y="52" class="dg-sub" text-anchor="start">pyproject.toml   ← name, version, dependencies</text>
<text x="40" y="76" class="dg-sub" text-anchor="start">src/rag/</text>
<text x="60" y="100" class="dg-sub" text-anchor="start">__init__.py      ← from .search import search</text>
<text x="60" y="124" class="dg-sub" text-anchor="start">ingest.py        ← import rag.ingest</text>
<text x="60" y="148" class="dg-sub" text-anchor="start">search.py</text>
<text x="40" y="172" class="dg-sub" text-anchor="start">tests/test_search.py</text>
<text x="40" y="196" class="dg-sub" text-anchor="start">.venv/            ← not committed</text></g></svg>`), caption: "A typical src layout. The package is rag; modules are rag.ingest and rag.search." },
      { t: "Virtual environments and installing packages", body: `<p>Each project should have its own <b>virtual environment</b>: an isolated folder with its own Python and installed packages, so project A's <code>torch 2.5</code> does not clash with project B's <code>torch 2.9</code>. <code>pip</code> installs from PyPI. <code>uv</code> (Astral) is the fast modern tool that creates environments, resolves dependencies and writes a lockfile. Record dependencies in <code>pyproject.toml</code> (or <code>requirements.txt</code>) so others can rebuild the same environment.</p>`, syntax: R`
# standard library tools
python -m venv .venv
source .venv/bin/activate          # Windows: .venv\Scripts\activate
pip install numpy pandas
pip freeze > requirements.txt
pip install -r requirements.txt

# uv (fast, lockfile-based)
uv init my-rag && cd my-rag
uv add numpy httpx                 # updates pyproject.toml + uv.lock
uv run python main.py`, lang: "sh", warn: "Never pip install into the system Python. If you see 'externally-managed-environment', that is the OS protecting itself: make a venv." },
      { t: "Standard library tour: the modules you will use constantly", body: `<table class="mini-table"><thead><tr><th>Module</th><th>Use it for</th></tr></thead><tbody>
<tr><td>pathlib</td><td>File paths that work on every OS</td></tr><tr><td>os, sys, shutil</td><td>Environment variables, argv, copying/moving files</td></tr>
<tr><td>json, csv</td><td>Reading and writing data files and API payloads</td></tr><tr><td>datetime, time</td><td>Timestamps, durations, timing code</td></tr>
<tr><td>collections</td><td>Counter, defaultdict, deque, namedtuple</td></tr><tr><td>itertools, functools</td><td>Iteration building blocks, caching, partial</td></tr>
<tr><td>math, statistics, random</td><td>Maths functions, mean/stdev, sampling and seeding</td></tr><tr><td>re</td><td>Regular expressions for text cleaning</td></tr>
<tr><td>logging</td><td>Levelled, configurable log output</td></tr><tr><td>argparse</td><td>Command-line arguments</td></tr>
<tr><td>subprocess</td><td>Running other programs</td></tr><tr><td>concurrent.futures, asyncio</td><td>Parallel and concurrent work (Advanced Python)</td></tr>
<tr><td>dataclasses, typing, enum</td><td>Structured records and type hints</td></tr><tr><td>unittest (and pytest, 3rd party)</td><td>Testing</td></tr></tbody></table>` },
      { t: "Standard library in action", code: R`
import os, re, time
from datetime import datetime, timedelta
from collections import deque

api_key = os.environ.get("MY_API_KEY", "not-set")      # read config from env
print("key set:", api_key != "not-set")

start = time.perf_counter()
cleaned = re.sub(r"\s+", " ", "too   many\n\nspaces").strip()
print(cleaned)
print(re.findall(r"\d+\.\d+", "loss 0.42 then 0.31"))

d = datetime(2026, 12, 6, 9, 30)
print(d.isoformat(), (d + timedelta(days=30)).date())

recent = deque(maxlen=3)                               # sliding window
for msg in ["m1", "m2", "m3", "m4"]:
    recent.append(msg)
print(list(recent))
print(f"took {time.perf_counter() - start:.4f}s")`, output: R`
key set: False
too many spaces
['0.42', '0.31']
2026-12-06T09:30:00 2027-01-05
['m2', 'm3', 'm4']
took 0.0002s` },
      { t: "Command-line scripts with argparse", code: R`
# train.py
import argparse

parser = argparse.ArgumentParser(description="Train a model")
parser.add_argument("data", help="path to the dataset")
parser.add_argument("--epochs", type=int, default=3)
parser.add_argument("--lr", type=float, default=1e-3)
parser.add_argument("--verbose", action="store_true")
args = parser.parse_args()
print(args.data, args.epochs, args.lr, args.verbose)

# $ python train.py data.csv --epochs 10 --verbose`, output: R`
data.csv 10 0.001 True` },
    ],
    pitfalls: ["Naming your file the same as a library (random.py, json.py) so import picks yours.", "Circular imports: a imports b and b imports a at top level.", "Installing packages globally instead of in a virtual environment.", "Committing .venv or secrets; commit pyproject.toml and the lockfile instead."],
    why: [["Why does a module only run once?", "Imports are cached in sys.modules, so repeated imports are cheap and every importer shares the same module object (and its state)."], ["Why a virtual environment per project?", "Different projects need different, conflicting versions; isolation makes each reproducible."]],
    recall: [["What is a module?", "A .py file."], ["What is a package?", "A directory of modules (usually with __init__.py)."], ["Value of __name__ when a file is run directly?", "\"__main__\"."], ["Where does Python search for imports?", "sys.path."], ["Command to create a venv?", "python -m venv .venv (or uv init / uv venv)."]],
  },
  {
    id: "files", title: "Files, paths and data formats",
    lead: "Read and write text, JSON, JSON Lines and CSV safely, with paths that work everywhere.",
    sections: [
      { t: "Opening files with with", body: `<p><code>open(path, mode, encoding=...)</code> returns a file object. Always use it in a <code>with</code> block: the file is closed automatically when the block ends, even if an error happens. Always pass <code>encoding="utf-8"</code> for text; the default differs between operating systems.</p>`,
        syntax: R`
with open(path, mode, encoding="utf-8") as f:
    ...
# modes: "r" read (default) · "w" write (truncates!) · "a" append
#        "x" create, fail if exists · "b" binary (rb, wb) · "+" read & write`, code: R`
with open("notes.txt", "w", encoding="utf-8") as f:
    f.write("first line\n")
    f.write("second line\n")
    print("lines:", 2, file=f)

with open("notes.txt", encoding="utf-8") as f:
    content = f.read()
print(repr(content))
print(f.closed)`, output: R`
'first line\nsecond line\nlines: 2\n'
True`, warn: "Mode \"w\" erases the file immediately when opened. Use \"a\" to add, or \"x\" to refuse overwriting." },
      { t: "Reading line by line (large files)", body: `<p>A file object is an iterator over lines, reading one at a time, so you can process a 50 GB log without loading it into memory. <code>f.read()</code> loads everything; <code>f.readlines()</code> loads a list of all lines. Lines keep their trailing <code>\n</code>; strip it.</p>`,
        diagram: D.flow([{ t: "50 GB file", s: "on disk" }, { t: "for line in f", s: "one line in RAM", c: "acc" }, { t: "process", s: "count / filter", c: "alt" }, { t: "small result" }]), caption: "Streaming keeps memory flat regardless of file size." , code: R`
errors = 0
with open("notes.txt", encoding="utf-8") as f:
    for lineno, line in enumerate(f, start=1):
        line = line.rstrip("\n")
        print(lineno, line)
        if "error" in line.lower():
            errors += 1
print("errors:", errors)`, output: R`
1 first line
2 second line
3 lines: 2
errors: 0` },
      { t: "pathlib: paths as objects", body: `<p><code>pathlib.Path</code> represents a file system path. Join with <code>/</code>, inspect parts, test existence, create directories and list files with glob patterns. It handles Windows vs Unix separators for you, and has shortcuts <code>read_text</code> / <code>write_text</code>.</p>`, code: R`
from pathlib import Path

root = Path("data")
(root / "raw").mkdir(parents=True, exist_ok=True)
p = root / "raw" / "doc1.txt"
p.write_text("hello corpus", encoding="utf-8")

print(p, p.name, p.stem, p.suffix, p.parent)
print(p.exists(), p.stat().st_size, "bytes")
for f in sorted(root.rglob("*.txt")):        # recursive search
    print("found", f, f.read_text(encoding="utf-8"))
print(Path.home().is_dir(), Path.cwd().is_absolute())`, output: R`
data/raw/doc1.txt doc1.txt doc1 .txt data/raw
True 12 bytes
found data/raw/doc1.txt hello corpus
True True` },
      { t: "JSON", body: `<p>JSON is the format of web APIs and LLM tool calls. It maps naturally to Python: object ↔ dict, array ↔ list, string ↔ str, number ↔ int/float, true/false ↔ True/False, null ↔ None. <code>json.dumps</code>/<code>loads</code> work on strings; <code>json.dump</code>/<code>load</code> work on files. JSON keys are always strings, and tuples become lists.</p>`, code: R`
import json

request = {"model": "small", "messages": [{"role": "user", "content": "Hi"}], "stream": False, "stop": None}
text = json.dumps(request)
print(text)
back = json.loads(text)
print(back["messages"][0]["content"], back["stop"] is None)

with open("config.json", "w", encoding="utf-8") as f:
    json.dump({"lr": 3e-4, "layers": [64, 64]}, f, indent=2)
with open("config.json", encoding="utf-8") as f:
    print(json.load(f))
print(json.dumps({"emoji": "✓"}, ensure_ascii=False))`, output: R`
{"model": "small", "messages": [{"role": "user", "content": "Hi"}], "stream": false, "stop": null}
Hi True
{'lr': 0.0003, 'layers': [64, 64]}
{"emoji": "✓"}` },
      { t: "JSON Lines (.jsonl): the dataset format", body: `<p>JSON Lines stores one JSON object per line. It streams (read one record at a time), appends cheaply and survives partial writes. Fine-tuning datasets, eval sets, batch API inputs and logs all use it.</p>`, code: R`
import json
rows = [{"prompt": "2+2?", "answer": "4"}, {"prompt": "Capital of France?", "answer": "Paris"}]
with open("train.jsonl", "w", encoding="utf-8") as f:
    for r in rows:
        f.write(json.dumps(r) + "\n")

with open("train.jsonl", encoding="utf-8") as f:
    data = [json.loads(line) for line in f if line.strip()]
print(len(data), data[1]["answer"])`, output: R`
2 Paris` },
      { t: "CSV", body: `<p>CSV is the simplest table format. Use the <code>csv</code> module (not <code>split(",")</code>), because fields can contain commas and quotes. <code>DictReader</code> gives each row as a dict keyed by the header; all values come back as strings, so convert numbers yourself. For real analysis you will use pandas or Polars (Milestone 4).</p>`, code: R`
import csv
with open("runs.csv", "w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=["run", "lr", "acc"])
    w.writeheader()
    w.writerow({"run": "a", "lr": 1e-3, "acc": 0.81})
    w.writerow({"run": "b, tuned", "lr": 3e-4, "acc": 0.86})

with open("runs.csv", newline="", encoding="utf-8") as f:
    rows = list(csv.DictReader(f))
print(rows[1])
print(max(rows, key=lambda r: float(r["acc"]))["run"])`, output: R`
{'run': 'b, tuned', 'lr': '0.0003', 'acc': '0.86'}
b, tuned`, tip: "Pass newline=\"\" when opening CSV files; the csv module handles line endings itself." },
      { t: "Binary files and bytes", body: `<p>Images, audio, model weights and pickles are binary. Open with <code>"rb"</code>/<code>"wb"</code>; you get <code>bytes</code>, not <code>str</code>. Read big binaries in chunks. Never <code>pickle.load</code> a file you did not create: unpickling can execute arbitrary code (which is why model weights moved to <b>safetensors</b>).</p>`, code: R`
import hashlib
with open("blob.bin", "wb") as f:
    f.write(bytes(range(256)) * 4)

h = hashlib.sha256()
with open("blob.bin", "rb") as f:
    while chunk := f.read(256):          # walrus: assign and test
        h.update(chunk)
print(h.hexdigest()[:16])`, output: R`
785b0751fc2c53dc` },
    ],
    pitfalls: ["Forgetting encoding=\"utf-8\" and getting garbled text on another OS.", "Opening with \"w\" and wiping data you meant to append to.", "Calling .read() on a huge file instead of iterating.", "Treating CSV values as numbers without converting them.", "Unpickling untrusted files."],
    why: [["Why use with instead of open/close?", "with guarantees the file is closed (and buffers flushed) even when an exception happens halfway through."], ["Why is JSONL preferred over one big JSON array for datasets?", "Each line is independent: you can stream, append, split and recover from a truncated file, none of which work with a single array."]],
    recall: [["Mode that appends?", "\"a\"."], ["How do you read a huge file safely?", "Iterate over the file object line by line."], ["json.dumps vs json.dump?", "dumps returns a string; dump writes to a file."], ["JSON null in Python?", "None."], ["Join paths portably?", "pathlib: Path(\"data\") / \"raw\" / \"x.txt\"."]],
  }
);
})();
