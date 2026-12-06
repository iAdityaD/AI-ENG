/* Subject: Python for AI engineering */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "python", title: "Python for AI", icon: "Py", group: "Foundations",
  blurb: "The language of AI research and most AI products. From your first variable to typed, tested, async, vectorised code that calls models and processes data at scale.",
  whyLearn: "Every major framework (PyTorch, TensorFlow, JAX, Hugging Face, LangGraph, vLLM's API, every model SDK) is used from Python. You will read other people's research code in Python every week. Fluency here is what lets you spend your attention on the model rather than on the language.",
  outcomes: ["Set up reproducible projects with uv and pyproject.toml", "Write idiomatic Python: comprehensions, generators, decorators, context managers, dataclasses", "Use type hints and pydantic to validate model inputs and outputs", "Replace loops with NumPy vectorisation and analyse data with pandas or Polars", "Call LLM APIs concurrently with asyncio, retries and rate limits", "Test, log, profile and package your code"],
  chapters: [
  {
    id: "setup", title: "Setup: interpreters, environments and uv",
    lead: "Before writing code, make it reproducible. Most 'it works on my machine' bugs in AI are environment bugs.",
    body: `<p>Python code runs on an <b>interpreter</b> (CPython is the standard one). Packages are installed into an <b>environment</b>. If every project shares one global environment, upgrading PyTorch for project A silently breaks project B. The fix is one <b>virtual environment per project</b>, with dependencies pinned in a file.</p>
<p>In 2026 the standard tool is <b>uv</b> (written in Rust by Astral). It replaces pip, pip-tools, virtualenv, pyenv and poetry with one fast binary: it installs Python versions, creates <code>.venv</code>, resolves dependencies, and writes a lock file (<code>uv.lock</code>) so everyone gets the exact same versions.</p>
<table class="mini-table"><thead><tr><th>File</th><th>What it holds</th></tr></thead><tbody>
<tr><td><code>pyproject.toml</code></td><td>Project name, Python version, direct dependencies, tool config (ruff, pytest)</td></tr>
<tr><td><code>uv.lock</code></td><td>Exact resolved versions of every package, including transitive ones. Commit it.</td></tr>
<tr><td><code>.venv/</code></td><td>The environment itself. Never commit it.</td></tr>
<tr><td><code>.env</code></td><td>Secrets such as API keys. Never commit it; add to <code>.gitignore</code>.</td></tr></tbody></table>
<p><b>Notebooks vs scripts.</b> Jupyter notebooks are excellent for exploration and plots, but hidden state (cells run out of order) makes them unreliable for anything you ship. Explore in a notebook, then move working code into <code>.py</code> modules with tests.</p>
<p><b>GPU note.</b> PyTorch wheels are built per CUDA version. On a GPU machine, install the wheel matching the driver (the PyTorch site gives the exact index URL), then check <code>torch.cuda.is_available()</code>.</p>`,
    code: { title: "A new AI project in five commands", sh: R`
# install uv once (macOS/Linux)
curl -LsSf https://astral.sh/uv/install.sh | sh

uv init rag-demo && cd rag-demo        # creates pyproject.toml, .python-version
uv python pin 3.12                      # choose the interpreter
uv add numpy pandas httpx pydantic      # adds deps + writes uv.lock
uv add --dev pytest ruff ipykernel      # dev-only tools
uv run python main.py                   # runs inside .venv automatically
uv run pytest -q                        # tests, same environment
`, py: R`
# check what you are running on
import sys, platform
print(sys.version)            # 3.12.x
print(sys.executable)         # .../rag-demo/.venv/bin/python  <- must be the venv
print(platform.machine())     # x86_64 / arm64

try:
    import torch
    print("CUDA available:", torch.cuda.is_available())
    if torch.cuda.is_available():
        print(torch.cuda.get_device_name(0))
except ImportError:
    print("torch not installed in this environment")
` },
    scenario: `<p>A teammate's fine-tuning script crashes on your laptop with <code>AttributeError: module 'transformers' has no attribute ...</code>. You check <code>uv.lock</code>: they had transformers 4.57, you have 5.x where the API moved. Running <code>uv sync</code> installs exactly the locked versions and the error disappears. Lesson: pin and lock, always.</p>`,
    pitfalls: ["Installing packages with a global <code>pip install</code> and wondering why the notebook cannot import them (the notebook kernel is a different interpreter).", "Committing API keys in notebooks or <code>.env</code> files.", "Mixing conda and pip in the same environment without knowing which one owns which package."],
    why: [["Why commit the lock file but not the virtual environment?", "<p>The lock file is a small text recipe that recreates the environment on any OS. The <code>.venv</code> folder is large, contains platform-specific binaries and absolute paths, and is cheap to rebuild from the lock.</p>"],
          ["Why are notebooks risky for production code?", "<p>Cells can be run in any order, so the variables in memory may not correspond to the code on screen. There is no test runner, diffs are noisy JSON, and imports are implicit. Production code needs determinism.</p>"]],
    recall: [["What three things does uv replace?", "pip/pip-tools (installing and locking), virtualenv (environments), pyenv (Python versions), and largely poetry (project management)."],
             ["Which file pins the exact transitive versions?", "<code>uv.lock</code> (or <code>requirements.txt</code> generated with hashes in older setups)."],
             ["How do you confirm PyTorch sees the GPU?", "<code>torch.cuda.is_available()</code> returns True; <code>torch.cuda.get_device_name(0)</code> names it."]],
  },
  {
    id: "types", title: "Core types, mutability and memory",
    lead: "Every value in Python is an object with a type, an identity and a value. Knowing which types are mutable prevents a whole class of bugs.",
    body: `<p><b>Built-in types you use daily:</b> <code>int</code> (arbitrary precision), <code>float</code> (64-bit IEEE 754), <code>bool</code>, <code>str</code> (immutable Unicode), <code>bytes</code>, <code>list</code> (ordered, mutable), <code>tuple</code> (ordered, immutable), <code>dict</code> (hash map, insertion-ordered since 3.7), <code>set</code> (unique, unordered), and <code>None</code>.</p>
<p><b>Names are labels, not boxes.</b> <code>a = [1, 2]; b = a</code> makes two names point to the same list. <code>b.append(3)</code> changes what <code>a</code> sees. With immutable types (int, str, tuple) "changing" always creates a new object, so this surprise cannot happen.</p>
<table class="mini-table"><thead><tr><th>Operation</th><th>list</th><th>dict / set</th></tr></thead><tbody>
<tr><td>Lookup by index / key</td><td>O(1) by index</td><td>O(1) average by key</td></tr>
<tr><td><code>x in container</code></td><td>O(n) scan</td><td>O(1) hash lookup</td></tr>
<tr><td>Append / insert at end</td><td>O(1) amortised</td><td>O(1)</td></tr>
<tr><td>Insert at front</td><td>O(n)</td><td>n/a (use <code>collections.deque</code>)</td></tr></tbody></table>
<p><b>Floats are approximate.</b> <code>0.1 + 0.2 == 0.30000000000000004</code>. In ML this matters: compare with <code>math.isclose</code> or <code>np.allclose</code>, and remember that GPUs use even smaller formats (float16, bfloat16, FP8) with far less precision.</p>
<p><b>Strings and tokens.</b> A Python <code>str</code> is a sequence of Unicode code points; <code>len("héllo")</code> is 5 but its UTF-8 encoding is 6 bytes. LLM tokenizers work on bytes, which is why emoji and non-Latin scripts cost more tokens.</p>`,
    code: { title: "Aliasing, copying and hashing", py: R`
import copy, math

a = [[0, 0], [0, 0]]
b = a                  # same object
c = a.copy()           # shallow copy: new outer list, SAME inner lists
d = copy.deepcopy(a)   # fully independent
a[0][0] = 99
print(b[0][0], c[0][0], d[0][0])   # 99 99 0

# the classic default-argument trap
def add_item(x, bucket=[]):        # [] is created ONCE, at definition time
    bucket.append(x); return bucket
print(add_item(1), add_item(2))    # [1, 2] [1, 2]  <- surprise
def add_item_ok(x, bucket=None):
    bucket = [] if bucket is None else bucket
    bucket.append(x); return bucket

# membership: list vs set
vocab_list = [f"tok{i}" for i in range(100_000)]
vocab_set = set(vocab_list)
print("tok99999" in vocab_set)      # instant; the list version scans 100k items

print(0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3))   # False True
print(len("héllo"), len("héllo".encode("utf-8")))        # 5 6
` },
    scenario: `<p>A data-cleaning function receives a list of documents and "removes" stop words by mutating the list in place. The caller later reuses the original list for evaluation and gets inexplicably low scores, because the documents were already modified. Returning a new list (or using tuples for read-only data) makes the bug impossible.</p>`,
    why: [["Why can a list not be a dictionary key, but a tuple can?", "<p>Dict keys must be hashable, and the hash must never change while the key is in the dict. A list can be mutated, which would change its hash and lose the entry. A tuple of hashable items is immutable, so its hash is stable.</p>"],
          ["Why does <code>bucket=[]</code> as a default argument leak state between calls?", "<p>Default values are evaluated once when the <code>def</code> runs, not on every call. The same list object is reused, so appends accumulate. Use <code>None</code> as the sentinel and create a new list inside.</p>"]],
    recall: [["Shallow vs deep copy?", "Shallow copies the outer container but shares inner objects; deep copy recursively copies everything."],
             ["Time complexity of <code>x in my_set</code> vs <code>x in my_list</code>?", "O(1) average for a set (hashing), O(n) for a list (linear scan)."],
             ["Which built-in types are immutable?", "int, float, bool, str, bytes, tuple, frozenset, None."]],
  },
  {
    id: "functions", title: "Control flow, functions and comprehensions",
    lead: "Write small functions that do one thing, and let comprehensions express transformations in one readable line.",
    body: `<p><b>Functions are objects.</b> You can pass them as arguments, return them, and store them in dicts. This is how you register metrics, callbacks and tool handlers in agent frameworks.</p>
<p><b>Parameters:</b> positional, keyword, defaults, <code>*args</code> (extra positional as a tuple), <code>**kwargs</code> (extra keyword as a dict), keyword-only (after <code>*</code>) and positional-only (before <code>/</code>). Keyword-only parameters make call sites self-documenting: <code>train(model, lr=3e-4, epochs=5)</code>.</p>
<p><b>Comprehensions</b> build lists, dicts, sets and generators: <code>[f(x) for x in xs if cond(x)]</code>. They are faster than an equivalent loop with <code>.append</code> and read like set-builder notation from maths. Keep them to one condition and one loop; nest further and a normal loop is clearer.</p>
<p><b>Scope:</b> LEGB (Local, Enclosing, Global, Built-in). Closures capture variables from enclosing functions; <code>nonlocal</code> lets you rebind them.</p>
<p><b>Structural pattern matching</b> (<code>match</code>/<code>case</code>, Python 3.10+) is ideal for routing LLM tool calls or parsing messages by shape.</p>`,
    code: { title: "A tiny tool router using first-class functions and match", py: R`
from typing import Any, Callable

TOOLS: dict[str, Callable[..., Any]] = {}

def tool(name: str):
    """Decorator factory: registers a function under a tool name."""
    def register(fn):
        TOOLS[name] = fn
        return fn
    return register

@tool("add")
def add(a: float, b: float) -> float:
    return a + b

@tool("word_count")
def word_count(text: str, *, unique: bool = False) -> int:
    words = text.lower().split()
    return len(set(words)) if unique else len(words)

def dispatch(call: dict) -> Any:
    match call:
        case {"name": str(name), "args": dict(args)} if name in TOOLS:
            return TOOLS[name](**args)
        case {"name": str(name)}:
            return f"unknown tool {name!r}"
        case _:
            return "malformed call"

print(dispatch({"name": "add", "args": {"a": 2, "b": 3}}))                              # 5
print(dispatch({"name": "word_count", "args": {"text": "to be or not to be", "unique": True}}))  # 4
print(dispatch({"name": "search"}))                                                     # unknown tool 'search'

# comprehensions
lengths = {w: len(w) for w in ["attention", "is", "all"]}
squares_of_evens = [n * n for n in range(10) if n % 2 == 0]
print(lengths, squares_of_evens)
` },
    why: [["Why prefer keyword-only arguments for hyperparameters?", "<p><code>train(m, 0.001, 10, 32)</code> is unreadable and fragile when parameters are reordered. Forcing <code>lr=</code>, <code>epochs=</code>, <code>batch_size=</code> makes calls self-documenting and safe to refactor.</p>"]],
    recall: [["What do <code>*args</code> and <code>**kwargs</code> collect?", "Extra positional arguments into a tuple, extra keyword arguments into a dict."],
             ["What is LEGB?", "Name lookup order: Local, Enclosing function, Global (module), Built-in."],
             ["Write a dict comprehension mapping each word to its length.", "<code>{w: len(w) for w in words}</code>"]],
  },
  {
    id: "oop", title: "Classes, dataclasses and protocols",
    lead: "Bundle data with the behaviour that belongs to it. Most AI code uses classes for models, datasets, configs and clients.",
    body: `<p>A <b>class</b> defines a type; an <b>instance</b> holds the state. <code>__init__</code> sets up state; methods take <code>self</code>. <b>Dunder methods</b> plug your class into Python syntax: <code>__len__</code> and <code>__getitem__</code> make it work with <code>len()</code> and indexing (exactly what a PyTorch <code>Dataset</code> needs), <code>__call__</code> makes instances callable (how <code>model(x)</code> works in PyTorch), <code>__repr__</code> gives a useful debug string.</p>
<p><b>dataclasses</b> remove boilerplate for classes that are mostly data, such as configs: you list typed fields and get <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code> for free. <code>frozen=True</code> makes them immutable.</p>
<p><b>Inheritance vs composition.</b> Inherit when the child truly <i>is a</i> parent and reuses its contract (<code>class MyNet(nn.Module)</code>). Otherwise compose: a <code>RAGPipeline</code> <i>has</i> a retriever and <i>has</i> an LLM client. Deep inheritance trees are hard to follow.</p>
<p><b>Protocols</b> (structural typing) say "anything with an <code>embed(texts)</code> method works", without forcing a common base class. This is Python's version of Rust traits and Go interfaces.</p>`,
    code: { title: "A config, a dataset and a pluggable embedder", py: R`
from dataclasses import dataclass, field
from typing import Protocol, Sequence

@dataclass(frozen=True)
class TrainConfig:
    lr: float = 3e-4
    batch_size: int = 32
    epochs: int = 3
    tags: tuple[str, ...] = field(default_factory=tuple)

class TextDataset:
    """Works with len() and [] exactly like torch.utils.data.Dataset."""
    def __init__(self, texts: Sequence[str], labels: Sequence[int]):
        assert len(texts) == len(labels)
        self.texts, self.labels = list(texts), list(labels)
    def __len__(self) -> int:
        return len(self.texts)
    def __getitem__(self, i: int) -> tuple[str, int]:
        return self.texts[i], self.labels[i]
    def __repr__(self) -> str:
        return f"TextDataset(n={len(self)})"

class Embedder(Protocol):
    def embed(self, texts: list[str]) -> list[list[float]]: ...

class CharCountEmbedder:            # no inheritance needed: it just has .embed
    def embed(self, texts):
        return [[len(t), t.count(" ") + 1] for t in texts]

def index_corpus(e: Embedder, docs: list[str]):
    return list(zip(docs, e.embed(docs)))

cfg = TrainConfig(lr=1e-3, tags=("baseline",))
ds = TextDataset(["great film", "awful plot"], [1, 0])
print(cfg, ds, ds[0], len(ds))
print(index_corpus(CharCountEmbedder(), ["hello world", "hi"]))
` },
    why: [["Why does PyTorch use <code>model(x)</code> instead of <code>model.forward(x)</code>?", "<p><code>nn.Module.__call__</code> wraps <code>forward</code> with hooks, autocast and bookkeeping. Calling <code>forward</code> directly skips those, which can silently break things like gradient hooks.</p>"],
          ["Why make configs frozen?", "<p>Runs should be reproducible. If any function can mutate the config mid-training, the logged config no longer matches what was actually used.</p>"]],
    recall: [["Which two dunder methods make an object a map-style dataset?", "<code>__len__</code> and <code>__getitem__</code>."],
             ["What does <code>@dataclass</code> generate?", "<code>__init__</code>, <code>__repr__</code>, <code>__eq__</code> (and ordering / hashing with options such as <code>order=True</code>, <code>frozen=True</code>)."],
             ["Protocol vs abstract base class?", "A Protocol is satisfied by any object with matching methods (structural); an ABC requires explicit inheritance (nominal)."]],
  },
  {
    id: "iterators", title: "Iterators, generators, decorators and context managers",
    lead: "Four features that separate beginner Python from the code inside real libraries.",
    body: `<p><b>Iterators</b> produce values one at a time (<code>__iter__</code> / <code>__next__</code>). <b>Generators</b> are functions with <code>yield</code>; they pause and resume, holding only the current item in memory. This is how you stream a 200 GB dataset or stream LLM tokens to a user without loading everything.</p>
<p><b>Decorators</b> wrap a function to add behaviour: timing, caching (<code>functools.lru_cache</code>), retries, logging, registering tools. <code>@decorator</code> above <code>def f</code> is just <code>f = decorator(f)</code>. Use <code>functools.wraps</code> to keep the original name and docstring.</p>
<p><b>Context managers</b> (<code>with</code>) guarantee setup and teardown even when errors occur: closing files, releasing locks, timing blocks, <code>torch.no_grad()</code>, <code>torch.autocast</code>. Write your own with <code>contextlib.contextmanager</code>.</p>`,
    code: { title: "Streaming batches, retrying calls and timing blocks", py: R`
import functools, random, time
from contextlib import contextmanager
from typing import Iterable, Iterator

def read_lines(path: str) -> Iterator[str]:
    with open(path, encoding="utf-8") as f:   # file closed even on error
        for line in f:                          # files are lazy iterators
            yield line.rstrip("\n")

def batched(items: Iterable, n: int) -> Iterator[list]:
    batch = []
    for x in items:
        batch.append(x)
        if len(batch) == n:
            yield batch; batch = []
    if batch:
        yield batch

def retry(times=3, base_delay=0.2):
    def deco(fn):
        @functools.wraps(fn)
        def wrapper(*a, **kw):
            for attempt in range(times):
                try:
                    return fn(*a, **kw)
                except ConnectionError:
                    if attempt == times - 1: raise
                    time.sleep(base_delay * 2 ** attempt)   # exponential back-off
        return wrapper
    return deco

@retry(times=4)
def flaky_llm_call(prompt: str) -> str:
    if random.random() < 0.5: raise ConnectionError("503")
    return prompt.upper()

@contextmanager
def timer(label: str):
    t0 = time.perf_counter()
    try:
        yield
    finally:
        print(f"{label}: {time.perf_counter() - t0:.3f}s")

with timer("batching"):
    for b in batched(range(10), 4):
        print(b)          # [0..3] [4..7] [8, 9]
print(flaky_llm_call("hello"))
` },
    why: [["Why use a generator to feed training data?", "<p>Memory stays constant regardless of dataset size, the first batch is available immediately, and you can chain transformations lazily (read → tokenize → batch) without intermediate lists.</p>"],
          ["Why exponential back-off rather than retrying immediately?", "<p>Rate-limit and overload errors mean the server is busy. Hammering it immediately makes things worse and gets you throttled harder. Waiting 0.2, 0.4, 0.8 s (plus random jitter) spreads load and usually succeeds.</p>"]],
    recall: [["What does <code>@d</code> above <code>def f</code> desugar to?", "<code>f = d(f)</code>"],
             ["Why use <code>functools.wraps</code>?", "It copies the wrapped function's name, docstring and signature metadata onto the wrapper."],
             ["Name three context managers common in PyTorch.", "<code>torch.no_grad()</code>, <code>torch.autocast(...)</code>, <code>torch.inference_mode()</code> (also profiler contexts)."]],
  },
  {
    id: "typing", title: "Errors, type hints and pydantic",
    lead: "LLM outputs and user inputs are untrusted. Types and validation turn silent garbage into loud, early errors.",
    body: `<p><b>Exceptions:</b> catch the specific exception you can handle, never a bare <code>except:</code>. Use <code>raise ... from err</code> to keep the cause. <code>else</code> runs if nothing failed; <code>finally</code> always runs.</p>
<p><b>Type hints</b> (<code>def f(x: list[int]) -> float</code>) do nothing at runtime but let tools like <b>mypy</b>, <b>pyright</b> and your editor catch mistakes before you run. Useful forms: <code>X | None</code>, <code>Literal["a","b"]</code>, <code>TypedDict</code>, <code>Callable[[int], str]</code>, generics with <code>TypeVar</code>.</p>
<p><b>pydantic</b> validates data at runtime against a typed model and produces a JSON Schema. That schema is exactly what you give an LLM for <b>structured output</b> or <b>tool calling</b>, and pydantic then validates what the model returned. FastAPI uses it for request bodies; most agent frameworks use it for tool arguments.</p>`,
    code: { title: "Validate an LLM's JSON answer with pydantic", py: R`
import json
from typing import Literal
from pydantic import BaseModel, Field, ValidationError

class Ticket(BaseModel):
    category: Literal["billing", "bug", "feature", "other"]
    priority: int = Field(ge=1, le=5, description="1 = low, 5 = urgent")
    summary: str = Field(max_length=120)
    customer_email: str | None = None

print(json.dumps(Ticket.model_json_schema(), indent=1)[:300], "...")  # send this to the LLM

raw_good = '{"category": "bug", "priority": 4, "summary": "App crashes on login"}'
raw_bad  = '{"category": "complaint", "priority": 9, "summary": "x"}'

for raw in (raw_good, raw_bad):
    try:
        t = Ticket.model_validate_json(raw)
        print("OK:", t)
    except ValidationError as err:
        # feed these errors back to the model and ask it to fix its output
        print("Invalid:", [(e["loc"], e["msg"]) for e in err.errors()])
` },
    scenario: `<p>A support bot classifies tickets with an LLM. One day it returns <code>"priority": "high"</code> instead of a number and the downstream dashboard crashes at 2 a.m. With a pydantic model in the loop, the bad output is caught at the boundary, the error message is sent back to the model for one automatic repair attempt, and only validated tickets reach the database.</p>`,
    why: [["Why validate even when the API offers 'structured outputs'?", "<p>Constrained decoding guarantees the JSON shape, not business rules (a valid email, a date in the future, a product id that exists). Validation is cheap insurance, and older or open models may not support strict schemas.</p>"]],
    recall: [["What does <code>raise NewError(...) from err</code> do?", "Chains exceptions: the traceback shows the original cause."],
             ["Do type hints affect runtime behaviour?", "No (except for libraries like pydantic that read them on purpose). Static checkers use them."],
             ["Which pydantic method gives you a JSON Schema?", "<code>Model.model_json_schema()</code>"]],
  },
  {
    id: "io", title: "Files, JSON, paths and regular expressions",
    lead: "Most AI work starts with messy data on disk. Read it safely and parse it predictably.",
    body: `<p>Use <b>pathlib</b> (<code>Path("data") / "train.jsonl"</code>) instead of string concatenation; it works across operating systems. Always pass <code>encoding="utf-8"</code> when opening text.</p>
<p><b>JSON Lines</b> (<code>.jsonl</code>, one JSON object per line) is the standard format for training data, evaluation sets and chat logs because you can stream it line by line and append safely. <b>Parquet</b> is the columnar format for large tabular data. <b>safetensors</b> is the safe format for model weights (pickle-based <code>.bin</code> files can execute code when loaded).</p>
<p><b>Regular expressions</b> (<code>re</code>) extract and clean text: emails, dates, code fences in LLM output. Compile patterns you reuse, prefer raw strings <code>r"..."</code>, and do not use regex to parse HTML or nested JSON.</p>`,
    code: { title: "Clean a JSONL dataset and pull code out of an LLM answer", py: R`
import json, re
from pathlib import Path

data = Path("data"); data.mkdir(exist_ok=True)
src = data / "raw.jsonl"
src.write_text('{"q": "2+2?", "a": "4"}\n{"q": "", "a": "x"}\nnot json\n', encoding="utf-8")

clean, skipped = [], 0
with src.open(encoding="utf-8") as f:
    for line_no, line in enumerate(f, 1):
        try:
            row = json.loads(line)
        except json.JSONDecodeError:
            skipped += 1; continue
        if row.get("q", "").strip():
            clean.append(row)
(data / "clean.jsonl").write_text("".join(json.dumps(r) + "\n" for r in clean), encoding="utf-8")
print(len(clean), "kept,", skipped, "unparseable")

answer = "Here you go:\n~~~python\nprint('hi')\n~~~\nand also an email bob@example.com"
FENCE = re.compile(r"~~~(\w+)?\n(.*?)~~~", re.S)        # many LLMs use triple backticks; same idea
EMAIL = re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+")
print(FENCE.findall(answer))   # [('python', "print('hi')\n")]
print(EMAIL.findall(answer))   # ['bob@example.com']
` },
    why: [["Why is JSONL preferred over one big JSON array for datasets?", "<p>You can stream it without loading the whole file, append new rows without rewriting, recover from a corrupt line by skipping it, and split it into shards trivially.</p>"],
          ["Why prefer safetensors over pickle for weights?", "<p>Unpickling can execute arbitrary code embedded in the file, so loading a downloaded <code>.bin</code> is a security risk. safetensors stores raw tensors plus a JSON header, loads with memory mapping, and cannot run code.</p>"]],
    recall: [["How do you join paths portably?", "<code>Path(a) / b</code> with pathlib."], ["What is JSONL?", "One JSON object per line; streamable and appendable."], ["What does <code>re.S</code> change?", "Makes <code>.</code> match newlines too (DOTALL)."]],
  },
  {
    id: "numpy", title: "NumPy: arrays, broadcasting and vectorisation",
    lead: "NumPy is the array language underneath pandas, scikit-learn, PyTorch and JAX. Think in whole arrays, not loops.",
    body: `<p>An <code>ndarray</code> is a block of memory with a <b>dtype</b> (float32, int64...), a <b>shape</b> (e.g. <code>(batch, features)</code>) and <b>strides</b> (bytes to step along each axis). Operations run in compiled C over the whole block, typically 10–100× faster than a Python loop.</p>
<p><b>Broadcasting</b> lets arrays of different shapes combine: shapes are compared from the right; dimensions match if equal or one of them is 1. So <code>(64, 10) - (10,)</code> subtracts a per-feature mean from every row. The same rules apply in PyTorch and TensorFlow.</p>
<p><b>Axis semantics:</b> <code>x.sum(axis=0)</code> collapses rows (one result per column); <code>axis=-1</code> collapses the last dimension (per-row). Softmax over a vocabulary uses <code>axis=-1</code>.</p>
<p><b>Views vs copies:</b> slicing returns a view (shares memory); fancy indexing with lists or boolean masks returns a copy.</p>
<div class="eq">shape (32, 1, 64) ⊕ shape (8, 64) → (32, 8, 64)<small>align right: 64=64, 1→8, missing→32</small></div>`,
    code: { title: "Loop vs vectorised: cosine similarity for retrieval", py: R`
import numpy as np, time
rng = np.random.default_rng(0)
docs = rng.normal(size=(50_000, 384)).astype(np.float32)   # 50k embeddings
query = rng.normal(size=(384,)).astype(np.float32)

def cos_loop(docs, q):
    out = []
    for d in docs:
        out.append(sum(a * b for a, b in zip(d, q)) /
                   ((sum(a * a for a in d) ** .5) * (sum(b * b for b in q) ** .5)))
    return out

def cos_vec(docs, q):
    docs_n = docs / np.linalg.norm(docs, axis=1, keepdims=True)  # (N,384)/(N,1) broadcast
    q_n = q / np.linalg.norm(q)
    return docs_n @ q_n                                          # (N,384)@(384,) -> (N,)

t = time.perf_counter(); s = cos_vec(docs, query); print(f"vectorised {time.perf_counter()-t:.4f}s")
t = time.perf_counter(); cos_loop(docs[:2000], query); print(f"loop on only 2k rows {time.perf_counter()-t:.2f}s")

top5 = np.argpartition(-s, 5)[:5]             # O(N) partial sort
top5 = top5[np.argsort(-s[top5])]
print("best docs:", top5, s[top5].round(3))

x = rng.normal(size=(4, 3))
x_centered = x - x.mean(axis=0)               # (4,3) - (3,) broadcasting
print(x_centered.mean(axis=0).round(6))       # ~[0 0 0]
` },
    pitfalls: ["Forgetting <code>keepdims=True</code>, so <code>(N,)</code> broadcasts against the wrong axis.", "Using float64 by default and doubling memory; ML usually wants float32.", "Modifying a slice and accidentally changing the original array (it was a view)."],
    why: [["Why is vectorised NumPy so much faster than a Python loop?", "<p>A Python loop does type checks, reference counting and bytecode dispatch for every element. NumPy runs one tight compiled loop over contiguous memory, often using SIMD instructions and optimised BLAS for matrix products.</p>"]],
    recall: [["State the broadcasting rule.", "Align shapes from the right; each dimension must be equal or one of them must be 1 (or missing)."], ["What does <code>axis=0</code> mean in <code>sum</code>?", "Reduce over the first axis (down the rows), giving one value per column."], ["Slice vs boolean-mask indexing: view or copy?", "Slice → view; boolean or list indexing → copy."]],
    next: ["classical-ml"],
  },
  {
    id: "pandas", title: "pandas and Polars for data analysis",
    lead: "Tabular data is where most real ML projects start: logs, transactions, labels, evaluation results.",
    body: `<p><b>pandas</b> gives you the <code>DataFrame</code>: labelled columns of NumPy-like arrays. Core moves: select (<code>df[["a","b"]]</code>, <code>df.loc[mask, "col"]</code>), filter, <code>groupby().agg()</code>, <code>merge</code> (SQL joins), <code>pivot_table</code>, handle missing values (<code>isna</code>, <code>fillna</code>, <code>dropna</code>), and datetime ops.</p>
<p><b>Polars</b> (written in Rust) is the modern alternative: multi-threaded, columnar (Apache Arrow), with a lazy query optimiser. It is often 5–20× faster than pandas on large data and uses less memory. The expression API (<code>pl.col("x").mean().over("group")</code>) is close to SQL.</p>
<p>Rule of thumb: pandas for small, interactive work and library compatibility; Polars for anything above a few million rows or in pipelines.</p>`,
    code: { title: "Analyse evaluation results: pandas and Polars side by side", tabs: [["pandas", "py", R`
import pandas as pd
df = pd.DataFrame({
    "model": ["A", "A", "B", "B", "B", "A"],
    "task":  ["math", "code", "math", "code", "code", "math"],
    "correct": [1, 0, 1, 1, 1, 1],
    "latency_ms": [820, 1400, 610, 900, None, 760],
})
df["latency_ms"] = df["latency_ms"].fillna(df["latency_ms"].median())
summary = (df.groupby(["model", "task"])
             .agg(acc=("correct", "mean"), p50=("latency_ms", "median"), n=("correct", "size"))
             .reset_index())
print(summary)
print(df.pivot_table(index="model", columns="task", values="correct", aggfunc="mean"))
`], ["Polars", "py", R`
import polars as pl
df = pl.DataFrame({
    "model": ["A", "A", "B", "B", "B", "A"],
    "task":  ["math", "code", "math", "code", "code", "math"],
    "correct": [1, 0, 1, 1, 1, 1],
    "latency_ms": [820, 1400, 610, 900, None, 760],
})
out = (df.lazy()
         .with_columns(pl.col("latency_ms").fill_null(pl.col("latency_ms").median()))
         .group_by("model", "task")
         .agg(acc=pl.col("correct").mean(), p50=pl.col("latency_ms").median(), n=pl.len())
         .sort("model", "task")
         .collect())            # the optimiser plans the whole query, then runs it in parallel
print(out)
`]] },
    why: [["Why does Polars' lazy mode help?", "<p>It sees the whole query before running it, so it can push filters down to the file reader, read only needed columns, and fuse operations, avoiding intermediate tables.</p>"]],
    recall: [["pandas equivalent of SQL GROUP BY with two aggregates?", "<code>df.groupby(keys).agg(name=(col, func), ...)</code>"], ["What memory format does Polars use?", "Apache Arrow columnar format."]],
  },
  {
    id: "viz", title: "Plotting with Matplotlib",
    lead: "Loss curves, confusion matrices and embedding plots are how you debug models. You must be able to draw them in a minute.",
    body: `<p>Matplotlib has two layers: the quick <code>plt.plot</code> state machine and the explicit <b>Figure/Axes</b> API (<code>fig, ax = plt.subplots()</code>). Use the explicit API in real code. Seaborn adds statistical plots on top; Plotly makes interactive ones.</p>
<p><b>Plots every ML engineer draws:</b> training vs validation loss per step (spot overfitting and learning-rate problems), learning-rate schedule, confusion matrix, precision–recall curve, histogram of predictions or token lengths, 2-D projection of embeddings (PCA/UMAP), and latency percentiles.</p>
<p>Always label axes with units, use a log scale for loss and for quantities that span orders of magnitude, and smooth noisy curves with a moving average while keeping the raw curve faint behind it.</p>`,
    code: { title: "Train/validation loss with smoothing", py: R`
import numpy as np, matplotlib.pyplot as plt
rng = np.random.default_rng(1)
steps = np.arange(1, 2001)
train = 2.5 * steps ** -0.25 + rng.normal(0, 0.05, steps.size)
val = 2.5 * steps ** -0.22 + 0.002 * np.maximum(steps - 1200, 0) ** 0.6   # starts overfitting

def ema(x, alpha=0.02):
    out, m = np.empty_like(x), x[0]
    for i, v in enumerate(x):
        m = alpha * v + (1 - alpha) * m; out[i] = m
    return out

fig, ax = plt.subplots(figsize=(7, 4))
ax.plot(steps, train, alpha=0.25, lw=1, label="train (raw)")
ax.plot(steps, ema(train), lw=2, label="train (EMA)")
ax.plot(steps, val, lw=2, label="validation")
ax.axvline(val.argmin() + 1, ls="--", c="gray"); ax.text(val.argmin() + 30, 1.0, "best checkpoint")
ax.set(xlabel="step", ylabel="cross-entropy loss", yscale="log", title="Where to stop training")
ax.legend(); fig.tight_layout(); fig.savefig("loss.png", dpi=150)
` },
    recall: [["Why plot loss on a log scale?", "Loss falls quickly then slowly; log scale shows both phases and makes power-law behaviour a straight line."], ["What does a widening gap between train and validation loss mean?", "Overfitting: the model memorises training data. Use early stopping, regularisation or more data."]],
  },
  {
    id: "async", title: "Concurrency: asyncio, threads, processes and the GIL",
    lead: "LLM apps spend most of their time waiting on the network. Concurrency turns 500 sequential seconds into 10.",
    body: `<p><b>I/O-bound</b> work (HTTP calls to model APIs, database queries) is mostly waiting. <b>asyncio</b> runs many waits at once in one thread: <code>async def</code> defines a coroutine, <code>await</code> yields control while waiting, <code>asyncio.gather</code> runs many together. Limit concurrency with an <code>asyncio.Semaphore</code> to respect rate limits.</p>
<p><b>CPU-bound</b> pure-Python work (tokenising, parsing) is limited by the <b>GIL</b> (global interpreter lock), which lets only one thread run Python bytecode at a time. Use <code>ProcessPoolExecutor</code> / <code>multiprocessing</code> for parallelism, or push the work into NumPy, Polars, PyTorch or Rust extensions, which release the GIL.</p>
<p><b>Free-threaded Python</b> (PEP 703, the <code>python3.13t</code>/<code>3.14t</code> builds) removes the GIL optionally; library support is growing through 2026 but most production stacks still assume the GIL.</p>
<table class="mini-table"><thead><tr><th>Workload</th><th>Tool</th></tr></thead><tbody><tr><td>Many API/network calls</td><td>asyncio + httpx / async SDK</td></tr><tr><td>Blocking library you cannot change</td><td>threads (<code>asyncio.to_thread</code>)</td></tr><tr><td>Heavy pure-Python CPU work</td><td>processes</td></tr><tr><td>Numeric work</td><td>NumPy / PyTorch (already parallel in C/CUDA)</td></tr></tbody></table>`,
    code: { title: "500 LLM calls with a concurrency limit, retries and cost tracking", py: R`
import asyncio, random

PRICE_IN, PRICE_OUT = 3.00 / 1e6, 15.00 / 1e6   # example USD per token
sem = asyncio.Semaphore(20)                      # at most 20 requests in flight
totals = {"in": 0, "out": 0, "fail": 0}

async def fake_llm(prompt: str) -> tuple[str, int, int]:
    await asyncio.sleep(random.uniform(0.2, 0.6))          # network latency
    if random.random() < 0.05: raise TimeoutError
    return prompt[::-1], len(prompt) // 4, 50

async def call(prompt: str, retries: int = 3) -> str | None:
    async with sem:
        for attempt in range(retries):
            try:
                text, tin, tout = await asyncio.wait_for(fake_llm(prompt), timeout=5)
                totals["in"] += tin; totals["out"] += tout
                return text
            except TimeoutError:
                await asyncio.sleep(0.1 * 2 ** attempt + random.random() * 0.1)
        totals["fail"] += 1
        return None

async def main():
    prompts = [f"summarise document {i} " * 20 for i in range(500)]
    results = await asyncio.gather(*(call(p) for p in prompts))
    cost = totals["in"] * PRICE_IN + totals["out"] * PRICE_OUT
    print(f"{sum(r is not None for r in results)} ok, {totals['fail']} failed, cost USD {cost:.4f}")

asyncio.run(main())   # ~10 s instead of ~200 s sequentially
` },
    why: [["Why doesn't threading speed up a pure-Python tokenizer?", "<p>The GIL allows only one thread to execute Python bytecode at a time, so CPU-bound threads take turns. Threads help only when they wait on I/O or call C code that releases the GIL. Hugging Face tokenizers are fast precisely because they are written in Rust and release the GIL.</p>"]],
    recall: [["What limits concurrent requests in asyncio?", "<code>asyncio.Semaphore(n)</code> used with <code>async with</code>."], ["I/O-bound vs CPU-bound: which tool for each?", "I/O → asyncio or threads; CPU → processes or native code."], ["What does <code>asyncio.gather</code> return?", "A list of results in the same order as the awaitables passed in."]],
  },
  {
    id: "quality", title: "Testing, logging, profiling and packaging",
    lead: "The habits that make your code trustworthy enough for other people to depend on.",
    body: `<p><b>pytest:</b> plain <code>assert</code>, fixtures for setup, <code>parametrize</code> for many cases, and markers to skip slow GPU tests. For ML, test shapes, value ranges, determinism with a fixed seed, and that loss decreases on a tiny batch (the "overfit one batch" test).</p>
<p><b>Lint and format:</b> <b>ruff</b> (Rust-based) does both in milliseconds. Add a type checker (mypy, pyright, or Astral's <b>ty</b>).</p>
<p><b>logging</b> instead of print: levels (DEBUG, INFO, WARNING, ERROR), timestamps, and structured (JSON) logs that your observability stack can search. Never log secrets or full user PII.</p>
<p><b>Profiling:</b> <code>cProfile</code>/<code>py-spy</code> for CPU hotspots, <code>tracemalloc</code>/<code>memray</code> for memory, <code>torch.profiler</code> for GPU. Measure before optimising.</p>
<p><b>Packaging:</b> a <code>pyproject.toml</code> with a build backend lets <code>uv build</code> create a wheel you can publish or install elsewhere.</p>`,
    code: { title: "Tests for a tiny ML component", py: R`
# file: test_metrics.py   run with: uv run pytest -q
import math
import numpy as np
import pytest

def softmax(x: np.ndarray) -> np.ndarray:
    z = x - x.max(axis=-1, keepdims=True)        # stability trick
    e = np.exp(z)
    return e / e.sum(axis=-1, keepdims=True)

@pytest.mark.parametrize("shape", [(3,), (2, 5), (4, 3, 7)])
def test_softmax_rows_sum_to_one(shape):
    x = np.random.default_rng(0).normal(size=shape)
    assert np.allclose(softmax(x).sum(axis=-1), 1.0)

def test_softmax_is_stable_for_huge_logits():
    p = softmax(np.array([1000.0, 1000.0]))
    assert not np.isnan(p).any() and math.isclose(p[0], 0.5)

def test_shift_invariance():
    x = np.array([1.0, 2.0, 3.0])
    assert np.allclose(softmax(x), softmax(x + 100))
` },
    recall: [["What is the 'overfit one batch' test?", "Train on a single small batch; loss should go near zero. If it does not, the model or training loop has a bug."], ["Which tool lints and formats Python extremely fast?", "ruff."], ["Why subtract the max before exp in softmax?", "Prevents overflow; softmax is unchanged by adding a constant to all logits."]],
  },
  ],
  cheats: [
    ["New project", "<code>uv init</code>, <code>uv add pkg</code>, <code>uv run</code>, <code>uv sync</code>"],
    ["Mutable / immutable", "mutable: list, dict, set, most objects · immutable: int, float, str, tuple, bytes, frozenset"],
    ["Complexities", "dict/set lookup O(1) avg · list <code>in</code> O(n) · list append O(1) amortised"],
    ["Comprehensions", "<code>[f(x) for x in xs if p(x)]</code> · <code>{k: v for ...}</code> · <code>(x for x in xs)</code> generator"],
    ["Decorator", "<code>@d def f</code> ≡ <code>f = d(f)</code>; use <code>functools.wraps</code>"],
    ["Context manager", "<code>with</code> guarantees cleanup; <code>@contextmanager</code> + <code>yield</code>"],
    ["Dataset protocol", "<code>__len__</code> + <code>__getitem__</code>"],
    ["Validation", "pydantic <code>BaseModel</code>, <code>model_validate_json</code>, <code>model_json_schema</code>"],
    ["Broadcasting", "compare shapes right-to-left; equal or 1"],
    ["Concurrency", "I/O → asyncio + Semaphore · CPU → processes / native libs · GIL limits threads"],
    ["Quality", "pytest, ruff, mypy/pyright, logging, py-spy, memray"],
  ],
  projects: [["Async batch evaluator", "Read 1,000 questions from JSONL, call a model API with 20 concurrent requests, validate answers with pydantic, compute accuracy with pandas and plot latency percentiles."],
             ["Mini vector search", "Embed 50k sentences, store as float32 NumPy, implement cosine top-k, and benchmark against a loop and against FAISS."],
             ["Packaged CLI", "Turn a data-cleaning script into an installable package with a <code>uv</code> entry point, tests and a GitHub Actions CI job."]],
  resources: [["Official Python tutorial", "https://docs.python.org/3/tutorial/"], ["uv documentation", "https://docs.astral.sh/uv/"], ["NumPy: the absolute basics", "https://numpy.org/doc/stable/user/absolute_beginners.html"], ["Polars user guide", "https://docs.pola.rs/"], ["Fluent Python, 2nd ed. (Ramalho)", "https://www.oreilly.com/library/view/fluent-python-2nd/9781492056348/", "the best intermediate book"], ["pydantic docs", "https://docs.pydantic.dev/"]],
});
})();
