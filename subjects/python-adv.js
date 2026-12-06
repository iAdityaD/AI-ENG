/* Subject: Advanced Python, part 1 (chapters 1-5). Later chapters are appended in python-adv-2.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "python-adv", title: "Advanced Python", icon: "Py2", group: "Foundations",
  blurb: "The Python that production AI code is written in: the object model, decorators, context managers, typing and protocols, advanced OOP, concurrency with threads, processes and asyncio, performance, memory, testing and packaging. Each concept is explained with syntax, a verified example and diagrams.",
  whyLearn: "Libraries like PyTorch, FastAPI, Pydantic and LangGraph are built from decorators, context managers, protocols, descriptors and async code. Understanding these lets you read their source, debug them, and write tools and services that hold up under real load.",
  outcomes: ["Explain Python's object model: references, identity, mutability, garbage collection", "Write decorators (with arguments) and context managers", "Type real code with generics, Protocols, TypedDict and overloads", "Use ABCs, MRO, descriptors, __slots__ and the data model to design classes", "Choose correctly between threads, processes and asyncio, and call LLM APIs concurrently", "Profile and speed up code, write pytest suites, and package a library"],
  chapters: [
  {
    id: "object-model", title: "The object model: names, references and memory",
    lead: "What really happens when you assign, copy, compare and delete in Python.",
    sections: [
      { t: "Every value is an object with identity, type and value", body: `<p>Every Python object has three things: an <b>identity</b> (<code>id(x)</code>, its address in CPython, fixed for its lifetime), a <b>type</b> (<code>type(x)</code>, fixed, which decides what operations work) and a <b>value</b> (which can change only if the type is mutable). Variables are <b>names</b> pointing at objects; many names can point at one object. <code>is</code> compares identity; <code>==</code> compares value via <code>__eq__</code>.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 520 170" role="img" aria-label="names and objects">
<rect x="20" y="30" width="70" height="34" rx="8" class="dg-box acc"/><text x="55" y="47" class="dg-text" text-anchor="middle" dominant-baseline="middle">a</text>
<rect x="20" y="100" width="70" height="34" rx="8" class="dg-box acc"/><text x="55" y="117" class="dg-text" text-anchor="middle" dominant-baseline="middle">b</text>
<rect x="220" y="55" width="200" height="60" rx="10" class="dg-box alt"/><text x="320" y="75" class="dg-text" text-anchor="middle" dominant-baseline="middle">list object [1, 2, 3]</text><text x="320" y="97" class="dg-sub" text-anchor="middle" dominant-baseline="middle">id 0x7f… · type list · refcount 2</text>
<path d="M90,47 L216,78 M90,117 L216,94" class="dg-arrow"/>
<text x="150" y="150" class="dg-sub" text-anchor="middle">b = a copies the arrow, not the list</text></svg>`), caption: "Two names, one object. Mutating through b is visible through a.", code: R`
a = [1, 2, 3]
b = a
c = [1, 2, 3]
b.append(4)
print(a, a is b, a == c, a is c)
print(type(a).__name__, id(a) == id(b))`, output: R`
[1, 2, 3, 4] True False False
list True` },
      { t: "Mutable vs immutable, and why it matters", body: `<p>Immutable types (int, float, str, tuple, frozenset, bytes) can never change; "modifying" creates a new object. Mutable types (list, dict, set, most class instances) change in place. Consequences: only immutable (hashable) objects can be dict keys or set members; <code>+=</code> on a list mutates it but on a tuple or string creates a new object; a tuple holding a list is not truly frozen.</p>`, code: R`
s = "hi"; before = id(s)
s += "!"
print(id(s) == before)          # new object

lst = [1]; before = id(lst)
lst += [2]
print(id(lst) == before)        # same object, mutated

t = ([1], 2)
t[0].append(99)
print(t)
try:
    hash(t)
except TypeError as e:
    print("TypeError:", e)`, output: R`
False
True
([1, 99], 2)
TypeError: unhashable type: 'list'` },
      { t: "Shallow vs deep copy", body: `<p>A <b>shallow copy</b> (<code>list(x)</code>, <code>x.copy()</code>, <code>x[:]</code>, <code>copy.copy</code>) makes a new outer container that still points to the same inner objects. A <b>deep copy</b> (<code>copy.deepcopy</code>) recursively copies everything. Nested configs and batches of dicts are where this bites.</p>`,
        code: R`
import copy
cfg = {"model": "m", "layers": [64, 64]}
shallow = cfg.copy()
deep = copy.deepcopy(cfg)
shallow["layers"].append(128)
print(cfg["layers"], deep["layers"])`, output: R`
[64, 64, 128] [64, 64]` },
      { t: "Reference counting and garbage collection", body: `<p>CPython frees memory mainly by <b>reference counting</b>: each object counts the references to it, and when the count drops to zero it is freed immediately (this is why files closed in <code>__del__</code> often "just work"). Reference cycles (a list containing itself, parent ↔ child objects) never reach zero, so a <b>cyclic garbage collector</b> (<code>gc</code> module) runs periodically to find them. <code>del x</code> deletes a <i>name</i>, not the object. <code>weakref</code> lets you refer to an object without keeping it alive (caches, observers). In ML, holding a reference to a large tensor (for example in a list of losses that still have gradients) keeps GPU memory alive.</p>`, code: R`
import sys, gc, weakref

x = [0] * 1000
print(sys.getrefcount(x) - 1)     # minus the temporary argument reference
y = x
print(sys.getrefcount(x) - 1)
del y
print(sys.getrefcount(x) - 1)

class Node:
    pass
n = Node(); n.self_ref = n        # a cycle
w = weakref.ref(n)
del n
print(w() is not None)            # still alive: cycle keeps it
gc.collect()
print(w() is None)                # collector freed it`, output: R`
1
2
1
True
True`, tip: "In PyTorch, store loss.item() (a float), not loss (a tensor attached to the whole computation graph)." },
      { t: "Interning, small ints and why is is not ==", body: `<p>CPython caches small integers (−5 to 256) and some strings, so <code>is</code> can appear to work for equality by accident. Never rely on it: use <code>is</code> only for singletons (<code>None</code>, <code>True</code>, <code>False</code>, sentinel objects) and <code>==</code> for values.</p>`, code: R`
a = 256; b = 256
c = int("1000"); d = int("1000")
print(a is b, c is d, c == d)`, output: R`
True False True` },
      { t: "Everything is an object, including functions and classes", body: `<p>Functions, classes, modules and types are objects too: they have attributes, can be stored and passed, and have types themselves. A class is an instance of <code>type</code>. Attributes live in a <code>__dict__</code>. This uniformity is what makes decorators, frameworks and metaprogramming possible.</p>`, code: R`
def greet(name):
    "Say hi."
    return "hi " + name

class Model: pass

print(type(greet).__name__, greet.__name__, greet.__doc__)
greet.calls = 0                     # functions can hold attributes
print(type(Model), type(type))
print(Model.__name__, Model.__mro__)
import math
print(type(math).__name__, "sqrt" in vars(math))`, output: R`
function greet Say hi.
<class 'type'> <class 'type'>
Model (<class '__main__.Model'>, <class 'object'>)
module True` },
    ],
    pitfalls: ["Aliasing: passing a list to two places and mutating it in one.", "Shallow-copying nested structures and expecting independence.", "Using is to compare numbers or strings.", "Keeping references to large objects (tensors, DataFrames) in long-lived lists."],
    why: [["Why does Python use reference counting plus a GC?", "Refcounting frees most objects immediately and predictably; the cycle collector catches the cases refcounting cannot."], ["Why must dict keys be immutable?", "The key's hash decides where it is stored; if the key could change, its hash would change and the entry would be lost."]],
    recall: [["What three properties does every object have?", "Identity, type and value."], ["What does b = a copy?", "Only the reference; both names point to the same object."], ["Shallow vs deep copy?", "Shallow copies the container; deep copies everything recursively."], ["How does CPython free most objects?", "Reference counting, plus a cyclic garbage collector."], ["When should you use is?", "For singletons like None, True, False and sentinels."]],
  },
  {
    id: "decorators", title: "Decorators",
    lead: "Wrap functions to add behaviour (timing, caching, retries, registration) without touching their code.",
    sections: [
      { t: "What a decorator is", body: `<p>A <b>decorator</b> is a function that takes a function and returns a (usually wrapped) function. The <code>@name</code> line above a <code>def</code> is shorthand: <code>@timer</code> on <code>def f</code> means <code>f = timer(f)</code>. It relies on two earlier ideas: functions are objects, and closures remember the wrapped function. You use decorators constantly: <code>@app.get</code> (FastAPI), <code>@tool</code> (agent frameworks), <code>@torch.no_grad()</code>, <code>@property</code>, <code>@dataclass</code>, <code>@lru_cache</code>, <code>@pytest.fixture</code>.</p>`,
        diagram: D.flow([{ t: "caller", s: "f(x)" }, { t: "wrapper", s: "before: start timer", c: "acc" }, { t: "original f", s: "real work", c: "alt" }, { t: "wrapper", s: "after: log time", c: "acc" }, { t: "result" }]), caption: "The name f now points at wrapper, which calls the original f inside.",
        syntax: R`
import functools

def decorator(func):
    @functools.wraps(func)            # keep name, docstring, signature
    def wrapper(*args, **kwargs):
        # before
        result = func(*args, **kwargs)
        # after
        return result
    return wrapper

@decorator
def f(x): ...`, code: R`
import functools, time

def timer(func):
    @functools.wraps(func)
    def wrapper(*args, **kwargs):
        start = time.perf_counter()
        result = func(*args, **kwargs)
        ms = (time.perf_counter() - start) * 1000
        print(f"{func.__name__} took {ms:.0f} ms")
        return result
    return wrapper

@timer
def embed(texts):
    time.sleep(0.05)
    return [[0.1, 0.2] for _ in texts]

out = embed(["a", "b"])
print(len(out), embed.__name__)`, output: R`
embed took 50 ms
2 embed`, tip: "Always use functools.wraps. Without it the wrapped function reports its name as 'wrapper' and loses its docstring, which breaks help(), logs and frameworks that inspect signatures." },
      { t: "Decorators with arguments", body: `<p>A decorator that takes arguments (<code>@retry(times=3)</code>) is a function that <i>returns a decorator</i>: three levels of nesting. The outer level receives the settings, the middle receives the function, the inner is the wrapper.</p>`, code: R`
import functools

def retry(times=3, exceptions=(Exception,)):
    def decorator(func):
        @functools.wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except exceptions as e:
                    print(f"attempt {attempt}: {e}")
                    if attempt == times:
                        raise
        return wrapper
    return decorator

state = {"n": 0}
@retry(times=4, exceptions=(ConnectionError,))
def call_api():
    state["n"] += 1
    if state["n"] < 3:
        raise ConnectionError("reset by peer")
    return "200 OK"

print(call_api())`, output: R`
attempt 1: reset by peer
attempt 2: reset by peer
200 OK` },
      { t: "Registration decorators: how @app.get and @tool work", body: `<p>A decorator does not have to wrap anything: it can record the function somewhere and return it unchanged. Web frameworks map URLs to handlers this way, and agent frameworks build the list of tools the model can call, often reading the function's name, docstring and type hints to generate a JSON schema.</p>`, code: R`
import inspect

TOOLS = {}

def tool(func):
    params = {name: p.annotation.__name__ for name, p in inspect.signature(func).parameters.items()}
    TOOLS[func.__name__] = {"fn": func, "description": func.__doc__, "parameters": params}
    return func

@tool
def get_weather(city: str, days: int) -> str:
    """Forecast for a city."""
    return f"{city}: sunny for {days} days"

@tool
def add(a: float, b: float) -> float:
    """Add two numbers."""
    return a + b

for name, spec in TOOLS.items():
    print(name, "|", spec["description"], "|", spec["parameters"])
call = {"name": "add", "arguments": {"a": 2, "b": 40}}       # what a model returns
print(TOOLS[call["name"]]["fn"](**call["arguments"]))`, output: R`
get_weather | Forecast for a city. | {'city': 'str', 'days': 'int'}
add | Add two numbers. | {'a': 'float', 'b': 'float'}
42` },
      { t: "Built-in decorators worth knowing", body: `<table class="mini-table"><thead><tr><th>Decorator</th><th>What it does</th></tr></thead><tbody>
<tr><td>@functools.cache / @lru_cache(maxsize=N)</td><td>Memoise results by arguments (arguments must be hashable)</td></tr>
<tr><td>@functools.cached_property</td><td>Compute an attribute once per instance, then store it</td></tr>
<tr><td>@functools.singledispatch</td><td>Choose an implementation by the type of the first argument</td></tr>
<tr><td>@property, @classmethod, @staticmethod</td><td>Method kinds (Core Python ch. 12)</td></tr>
<tr><td>@dataclass</td><td>Generate __init__, __repr__, __eq__</td></tr>
<tr><td>@contextlib.contextmanager</td><td>Build a context manager from a generator (next chapter)</td></tr>
<tr><td>@abc.abstractmethod</td><td>Force subclasses to implement a method</td></tr>
<tr><td>@typing.overload, @typing.final, @override</td><td>Information for type checkers</td></tr></tbody></table>`, code: R`
from functools import lru_cache, cached_property

@lru_cache(maxsize=None)
def fib(n):
    return n if n < 2 else fib(n - 1) + fib(n - 2)
print(fib(80), fib.cache_info().hits)

class Dataset:
    def __init__(self, rows):
        self.rows = rows
    @cached_property
    def vocab(self):
        print("  building vocab...")
        return sorted({w for r in self.rows for w in r.split()})

ds = Dataset(["a b", "b c"])
print(ds.vocab); print(ds.vocab)`, output: R`
23416728348467685 78
  building vocab...
['a', 'b', 'c']
['a', 'b', 'c']` },
      { t: "Stacking decorators and class decorators", body: `<p>Decorators stack bottom-up: the one closest to <code>def</code> is applied first. <code>@a @b def f</code> means <code>f = a(b(f))</code>. A decorator can also take a class (like <code>@dataclass</code>) and modify or register it.</p>`, code: R`
def bold(f):
    return lambda: "<b>" + f() + "</b>"
def italic(f):
    return lambda: "<i>" + f() + "</i>"

@bold
@italic
def hello():
    return "hello"
print(hello())

REGISTRY = []
def register(cls):
    REGISTRY.append(cls.__name__)
    return cls

@register
class Retriever: pass
print(REGISTRY)`, output: R`
<b><i>hello</i></b>
['Retriever']` },
    ],
    pitfalls: ["Forgetting functools.wraps.", "Forgetting to return the result inside the wrapper (the function now returns None).", "Using @retry instead of @retry() when the decorator expects arguments.", "lru_cache on functions with unhashable arguments (lists) or on methods (it keeps self alive)."],
    why: [["Why are decorators useful?", "They separate cross-cutting concerns (timing, retries, auth, caching, registration) from the business logic and apply them with one line."], ["Why three levels for decorators with arguments?", "@retry(times=3) is evaluated first and must return the actual decorator that then receives the function."]],
    recall: [["What does @d above def f mean?", "f = d(f)."], ["Why use functools.wraps?", "To copy the original name, docstring and signature onto the wrapper."], ["Order of @a @b def f?", "f = a(b(f)): b is applied first."], ["Decorator that memoises?", "functools.cache or lru_cache."], ["How do agent frameworks build tool schemas from decorators?", "They inspect the function's name, docstring and type hints with inspect.signature."]],
  },
  {
    id: "context-managers", title: "Context managers and the with statement",
    lead: "Guarantee setup and cleanup: files, locks, GPU modes, timers, database transactions.",
    sections: [
      { t: "The protocol: __enter__ and __exit__", body: `<p><code>with expr as x:</code> calls <code>expr.__enter__()</code> and binds its return value to <code>x</code>, runs the block, and then <b>always</b> calls <code>__exit__(exc_type, exc, tb)</code>, whether the block finished normally, returned, or raised. If <code>__exit__</code> returns <code>True</code> the exception is suppressed. Anything with a "setup, use, always clean up" shape should be a context manager: <code>open</code>, <code>threading.Lock</code>, <code>torch.no_grad()</code>, <code>torch.autocast</code>, database sessions, HTTP clients, temporary directories.</p>`,
        diagram: D.flow([{ t: "__enter__()", s: "acquire / set up", c: "acc" }, { t: "with block", s: "your code", c: "alt" }, { t: "__exit__()", s: "release, even on error", c: "vio" }]), caption: "Cleanup is guaranteed, like try/finally but reusable.", code: R`
import time

class Timer:
    def __init__(self, label):
        self.label = label
    def __enter__(self):
        self.start = time.perf_counter()
        return self
    def __exit__(self, exc_type, exc, tb):
        self.ms = (time.perf_counter() - self.start) * 1000
        status = "failed" if exc_type else "ok"
        print(f"{self.label}: {status} after {self.ms:.0f} ms")
        return False                 # do not suppress errors

with Timer("retrieval") as t:
    time.sleep(0.03)
try:
    with Timer("generation"):
        raise RuntimeError("model timeout")
except RuntimeError as e:
    print("caught:", e)`, output: R`
retrieval: ok after 30 ms
generation: failed after 0 ms
caught: model timeout` },
      { t: "@contextmanager: a context manager from a generator", body: `<p>Writing a class is verbose. <code>contextlib.contextmanager</code> turns a generator into a context manager: code before <code>yield</code> is the setup, the yielded value is bound by <code>as</code>, and code after <code>yield</code> is the cleanup. Put the yield inside <code>try/finally</code> so cleanup runs on errors.</p>`, code: R`
from contextlib import contextmanager
import os

@contextmanager
def env_var(name, value):
    old = os.environ.get(name)
    os.environ[name] = value
    try:
        yield value
    finally:
        if old is None:
            del os.environ[name]
        else:
            os.environ[name] = old

with env_var("MODEL", "small") as m:
    print("inside:", os.environ["MODEL"], m)
print("after:", os.environ.get("MODEL"))`, output: R`
inside: small small
after: None` },
      { t: "Useful context managers in the standard library", code: R`
from contextlib import suppress, ExitStack, redirect_stdout, nullcontext
import tempfile, io, pathlib

with suppress(FileNotFoundError):            # ignore one specific error
    pathlib.Path("missing.txt").unlink()

with tempfile.TemporaryDirectory() as d:     # deleted afterwards
    p = pathlib.Path(d) / "x.txt"; p.write_text("tmp")
    print(p.exists())
print(p.exists())

buf = io.StringIO()
with redirect_stdout(buf):
    print("captured")
print(repr(buf.getvalue()))

names = ["a.txt", "b.txt"]
with ExitStack() as stack:                   # a dynamic number of contexts
    files = [stack.enter_context(open(n, "w")) for n in names]
    for f in files: f.write("hi")
print(all(f.closed for f in files))

use_lock = False
with (nullcontext() if not use_lock else open("x")):   # optional context
    print("ran without a lock")`, output: R`
True
False
'captured\n'
True
ran without a lock` },
      { t: "Multiple managers and async context managers", body: `<p>One <code>with</code> can hold several managers (parenthesised over several lines since Python 3.10). Async code uses <code>async with</code>, calling <code>__aenter__</code>/<code>__aexit__</code>; HTTP clients like <code>httpx.AsyncClient</code> and DB pools work this way (see the asyncio chapter).</p>`, syntax: R`
with (
    open("in.txt") as src,
    open("out.txt", "w") as dst,
):
    dst.write(src.read())

async with httpx.AsyncClient() as client:
    r = await client.get(url)

# PyTorch
with torch.no_grad(), torch.autocast("cuda", dtype=torch.bfloat16):
    logits = model(x)` },
    ],
    pitfalls: ["Writing cleanup after the block instead of in __exit__/finally, so it is skipped on errors.", "Returning True from __exit__ by accident and silently swallowing exceptions.", "Using a yield-based manager without try/finally."],
    why: [["Why prefer with over try/finally?", "The cleanup logic is written once inside the manager and reused everywhere, instead of repeated (and sometimes forgotten) at each call site."]],
    recall: [["Which two methods make a context manager?", "__enter__ and __exit__."], ["What does the yield in a @contextmanager generator separate?", "Setup (before) from cleanup (after)."], ["How do you suppress one exception type?", "contextlib.suppress(ErrorType)."], ["Manage a variable number of contexts?", "contextlib.ExitStack."]],
  },
  {
    id: "typing", title: "Type hints in depth",
    lead: "Annotations that catch bugs before you run the code and power Pydantic, FastAPI and structured LLM output.",
    sections: [
      { t: "Why type hints", body: `<p>Type hints are optional annotations. Python ignores them at runtime, but a <b>type checker</b> (mypy, pyright, or the newer fast checkers ty and pyrefly) reads them to find bugs like passing a <code>str</code> where a <code>list[str]</code> is expected, or forgetting that a value can be <code>None</code>. Editors use them for autocompletion. Libraries read them at runtime: Pydantic validates data against them, FastAPI builds request parsing and docs from them, and LLM SDKs turn them into JSON schemas for structured output and tools.</p>` },
      { t: "The basic vocabulary", syntax: R`
x: int = 3
names: list[str]
scores: dict[str, float]
pair: tuple[int, str]            # fixed length
coords: tuple[float, ...]        # any length
maybe: str | None = None         # Optional[str]
num: int | float
from collections.abc import Callable, Iterable, Iterator, Sequence, Mapping
fn: Callable[[str, int], bool]   # takes (str, int) returns bool
from typing import Any, Literal, Final
mode: Literal["train", "eval"]
MAX: Final = 10
def f(xs: Iterable[int]) -> Iterator[int]: ...`, body: `<p>Prefer abstract types for parameters (<code>Iterable</code>, <code>Sequence</code>, <code>Mapping</code>) so callers can pass any suitable object, and concrete types for return values. <code>Any</code> switches checking off; use it sparingly.</p>` },
      { t: "Type checking in action", code: R`
def mean(xs: list[float]) -> float:
    return sum(xs) / len(xs)

def find_user(uid: int) -> str | None:
    return {1: "ada"}.get(uid)

name = find_user(2)
# A checker flags the next line: "upper" is not a known attribute of "None"
# print(name.upper())
if name is not None:              # narrowing: inside, name is str
    print(name.upper())
else:
    print("no user")
print(mean([1.0, 2.0]), mean.__annotations__)`, output: R`
no user
1.5 {'xs': list[float], 'return': <class 'float'>}`, tip: "Run a checker in your editor and CI: uv add --dev mypy then mypy src/ (or pyright). It is the cheapest bug finder you will ever add." },
      { t: "Generics and type variables", body: `<p>A <b>generic</b> function or class works with many types while keeping the relationship between them: <code>first(xs: list[T]) -> T</code> returns whatever type the list holds. Python 3.12 added compact syntax: <code>def first[T](xs: list[T]) -> T</code> and <code>class Box[T]:</code>.</p>`, code: R`
from collections.abc import Sequence

def first[T](xs: Sequence[T]) -> T:
    return xs[0]

class Cache[K, V]:
    def __init__(self) -> None:
        self._d: dict[K, V] = {}
    def put(self, k: K, v: V) -> None:
        self._d[k] = v
    def get(self, k: K) -> V | None:
        return self._d.get(k)

c: Cache[str, list[float]] = Cache()
c.put("doc1", [0.1, 0.9])
print(first("abc"), first([3, 4]), c.get("doc1"))`, output: R`
a 3 [0.1, 0.9]` },
      { t: "Protocols: typed duck typing", body: `<p>A <code>Protocol</code> describes the methods an object must have, without requiring inheritance. Any class with matching methods satisfies it (<b>structural typing</b>). This is how you type "anything with an <code>embed</code> method" so that OpenAI, local and fake embedders are all accepted.</p>`, code: R`
from typing import Protocol, runtime_checkable

@runtime_checkable
class Embedder(Protocol):
    def embed(self, texts: list[str]) -> list[list[float]]: ...

class FakeEmbedder:                    # no inheritance needed
    def embed(self, texts: list[str]) -> list[list[float]]:
        return [[float(len(t))] for t in texts]

def index_corpus(e: Embedder, docs: list[str]) -> int:
    return len(e.embed(docs))

print(index_corpus(FakeEmbedder(), ["a", "bb"]))
print(isinstance(FakeEmbedder(), Embedder), isinstance("x", Embedder))`, output: R`
2
True False` },
      { t: "TypedDict, Literal, overload and dataclass vs Pydantic", body: `<p><code>TypedDict</code> types plain dicts with fixed keys, such as JSON payloads and chat messages. <code>Literal</code> restricts values to specific constants. <code>@overload</code> describes functions whose return type depends on argument types. For data coming from outside (HTTP bodies, LLM output) use <b>Pydantic</b>, which validates at runtime and converts types, while dataclasses trust their input.</p>`, code: R`
from typing import TypedDict, Literal, NotRequired

class ChatMessage(TypedDict):
    role: Literal["system", "user", "assistant", "tool"]
    content: str
    name: NotRequired[str]

msgs: list[ChatMessage] = [
    {"role": "system", "content": "Be brief."},
    {"role": "user", "content": "Hi", "name": "ada"},
]
print([m["role"] for m in msgs], type(msgs[0]).__name__)

# Pydantic (pip install pydantic) validates and coerces at runtime:
# from pydantic import BaseModel
# class Answer(BaseModel):
#     label: Literal["spam", "ham"]
#     confidence: float
# Answer.model_validate_json('{"label": "spam", "confidence": "0.9"}')
#   -> Answer(label='spam', confidence=0.9)
# Answer.model_json_schema()  -> JSON schema you pass to an LLM for structured output`, output: R`
['system', 'user'] dict` },
    ],
    pitfalls: ["Believing hints are enforced at runtime (they are not, without Pydantic or a checker).", "Overusing Any so the checker can check nothing.", "Using list for parameters that only need to be iterated (use Iterable or Sequence)."],
    why: [["Why Protocol instead of an abstract base class?", "Third-party classes you cannot modify can still satisfy a Protocol; ABCs require inheritance or registration."], ["Why do AI libraries care about type hints?", "They are a machine-readable description of data, which can be turned into validation and into JSON schemas for tool calling and structured output."]],
    recall: [["Modern spelling of Optional[str]?", "str | None."], ["What enforces type hints?", "Nothing at runtime; type checkers check them statically, and libraries like Pydantic validate with them."], ["What is a Protocol?", "A structural type: any object with the listed methods matches."], ["Type a dict with fixed keys?", "TypedDict."], ["Restrict a value to fixed strings?", "Literal[\"a\", \"b\"]."]],
  },
  {
    id: "oop-advanced", title: "Advanced OOP and the data model",
    lead: "Abstract base classes, multiple inheritance and the MRO, descriptors, __slots__, and the protocols that make objects feel built in.",
    sections: [
      { t: "Abstract base classes", body: `<p>An <b>abstract base class</b> (ABC) defines an interface with <code>@abstractmethod</code>s. You cannot instantiate it, and subclasses cannot be instantiated until they implement every abstract method. Use it when you own the hierarchy and want to share code plus enforce an interface (a base <code>VectorStore</code> with concrete <code>FaissStore</code> and <code>PgvectorStore</code>). The <code>collections.abc</code> module provides ABCs such as <code>Sequence</code> and <code>Mapping</code> that give you many methods for free once you implement a few.</p>`, code: R`
from abc import ABC, abstractmethod

class VectorStore(ABC):
    @abstractmethod
    def add(self, id: str, vec: list[float]) -> None: ...
    @abstractmethod
    def search(self, vec: list[float], k: int) -> list[str]: ...
    def add_many(self, items):                  # shared concrete method
        for id, vec in items:
            self.add(id, vec)

class MemoryStore(VectorStore):
    def __init__(self):
        self.data = {}
    def add(self, id, vec):
        self.data[id] = vec
    def search(self, vec, k):
        dot = lambda a, b: sum(x * y for x, y in zip(a, b))
        return sorted(self.data, key=lambda i: -dot(self.data[i], vec))[:k]

try:
    VectorStore()
except TypeError as e:
    print("TypeError:", e)
s = MemoryStore()
s.add_many([("cat", [1, 0]), ("car", [0, 1]), ("kitten", [0.9, 0.1])])
print(s.search([1, 0], k=2))`, output: R`
TypeError: Can't instantiate abstract class VectorStore without an implementation for abstract methods 'add', 'search'
['cat', 'kitten']` },
      { t: "Multiple inheritance, the MRO and mixins", body: `<p>A class can inherit from several bases. Python linearises the hierarchy into the <b>method resolution order</b> (MRO, computed with the C3 algorithm): attribute lookup walks this list left to right, and <code>super()</code> calls the <i>next class in the MRO</i>, not simply "the parent". This is what makes cooperative <b>mixins</b> work: small classes adding one capability (logging, serialisation) that each call <code>super()</code>.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 420 200" role="img" aria-label="diamond inheritance">
<rect x="160" y="10" width="100" height="34" rx="8" class="dg-box"/><text x="210" y="27" class="dg-text" text-anchor="middle" dominant-baseline="middle">Base</text>
<rect x="40" y="80" width="130" height="34" rx="8" class="dg-box acc"/><text x="105" y="97" class="dg-text" text-anchor="middle" dominant-baseline="middle">LoggingMixin</text>
<rect x="250" y="80" width="130" height="34" rx="8" class="dg-box vio"/><text x="315" y="97" class="dg-text" text-anchor="middle" dominant-baseline="middle">JSONMixin</text>
<rect x="150" y="150" width="120" height="34" rx="8" class="dg-box alt"/><text x="210" y="167" class="dg-text" text-anchor="middle" dominant-baseline="middle">Client</text>
<path d="M105,80 L190,44 M315,80 L230,44 M190,150 L115,114 M230,150 L305,114" class="dg-arrow"/>
</svg>`), caption: "Diamond: Client(LoggingMixin, JSONMixin). MRO: Client → LoggingMixin → JSONMixin → Base → object.", code: R`
class Base:
    def save(self):
        return ["Base"]

class LoggingMixin(Base):
    def save(self):
        return ["Logging"] + super().save()

class JSONMixin(Base):
    def save(self):
        return ["JSON"] + super().save()

class Client(LoggingMixin, JSONMixin):
    pass

print([c.__name__ for c in Client.__mro__])
print(Client().save())`, output: R`
['Client', 'LoggingMixin', 'JSONMixin', 'Base', 'object']
['Logging', 'JSON', 'Base']`, tip: "LoggingMixin's super() went to JSONMixin, a class it knows nothing about. That is the MRO at work." },
      { t: "Attribute lookup and descriptors", body: `<p>When you read <code>obj.x</code>, Python checks the class (and MRO) for a <b>data descriptor</b> (an object with <code>__get__</code> and <code>__set__</code>), then the instance <code>__dict__</code>, then non-data descriptors and plain class attributes, and finally calls <code>__getattr__</code> if defined. Descriptors are the machinery behind <code>property</code>, methods (functions are descriptors that bind <code>self</code>), <code>classmethod</code>, and field types in ORMs and Pydantic. Write your own to reuse validation across many attributes.</p>`, code: R`
class Range:
    """Reusable validated attribute (a data descriptor)."""
    def __init__(self, lo, hi):
        self.lo, self.hi = lo, hi
    def __set_name__(self, owner, name):
        self.name = "_" + name
    def __get__(self, obj, objtype=None):
        return getattr(obj, self.name)
    def __set__(self, obj, value):
        if not self.lo <= value <= self.hi:
            raise ValueError(f"{self.name[1:]} must be in [{self.lo}, {self.hi}], got {value}")
        setattr(obj, self.name, value)

class Sampling:
    temperature = Range(0, 2)
    top_p = Range(0, 1)
    def __init__(self, temperature, top_p):
        self.temperature = temperature
        self.top_p = top_p

s = Sampling(0.7, 0.9)
print(s.temperature, s.top_p)
try:
    s.top_p = 1.5
except ValueError as e:
    print(e)`, output: R`
0.7 0.9
top_p must be in [0, 1], got 1.5` },
      { t: "__getattr__, __slots__ and memory", body: `<p><code>__getattr__</code> runs only when normal lookup fails; use it for proxies and lazy loading (it is how some SDKs expose many endpoints). <code>__slots__</code> replaces each instance's <code>__dict__</code> with fixed storage: faster attribute access and much less memory per object, useful when you create millions of small objects (tokens, graph nodes). The trade-off: you cannot add new attributes. <code>@dataclass(slots=True)</code> does it for you.</p>`, code: R`
import sys
from dataclasses import dataclass

class Lazy:
    def __getattr__(self, name):
        print(f"  loading {name}...")
        value = name.upper()
        setattr(self, name, value)      # cache: next time normal lookup finds it
        return value
l = Lazy()
print(l.weights); print(l.weights)

@dataclass
class P:
    x: int; y: int
@dataclass(slots=True)
class PS:
    x: int; y: int
p, ps = P(1, 2), PS(1, 2)
print(hasattr(p, "__dict__"), hasattr(ps, "__dict__"))
print(sys.getsizeof(p) + sys.getsizeof(p.__dict__) > sys.getsizeof(ps))
try:
    ps.z = 3
except AttributeError as e:
    print("AttributeError")`, output: R`
  loading weights...
WEIGHTS
WEIGHTS
True False
True
AttributeError` },
      { t: "The data model: making objects feel built in", body: `<p>Implementing special methods plugs your class into Python syntax. Common groups:</p><table class="mini-table"><thead><tr><th>You want</th><th>Implement</th></tr></thead><tbody>
<tr><td>Printing, debugging</td><td>__repr__, __str__, __format__</td></tr><tr><td>==, sorting, dict keys</td><td>__eq__, __lt__ (+ functools.total_ordering), __hash__</td></tr>
<tr><td>len, indexing, slicing, in</td><td>__len__, __getitem__, __setitem__, __contains__</td></tr><tr><td>for loops</td><td>__iter__ (and __next__ on the iterator)</td></tr>
<tr><td>Arithmetic, @ (matmul)</td><td>__add__, __mul__, __matmul__, __radd__, __iadd__, __neg__</td></tr><tr><td>Call like a function</td><td>__call__</td></tr>
<tr><td>with blocks</td><td>__enter__, __exit__</td></tr><tr><td>Truthiness</td><td>__bool__ (or __len__)</td></tr></tbody></table>`, code: R`
from functools import total_ordering

@total_ordering
class Version:
    def __init__(self, s):
        self.parts = tuple(int(p) for p in s.split("."))
    def __repr__(self):
        return "Version(" + ".".join(map(str, self.parts)) + ")"
    def __eq__(self, other):
        return self.parts == other.parts
    def __lt__(self, other):
        return self.parts < other.parts
    def __hash__(self):
        return hash(self.parts)

class Matrix:
    def __init__(self, rows): self.rows = rows
    def __matmul__(self, other):
        cols = list(zip(*other.rows))
        return Matrix([[sum(a * b for a, b in zip(r, c)) for c in cols] for r in self.rows])
    def __repr__(self): return f"Matrix({self.rows})"

vs = [Version("2.10.0"), Version("2.9.1"), Version("2.10.0")]
print(sorted(set(vs)), Version("3.0") >= Version("2.99"))
print(Matrix([[1, 2], [3, 4]]) @ Matrix([[1, 0], [0, 1]]))`, output: R`
[Version(2.9.1), Version(2.10.0)] True
Matrix([[1, 2], [3, 4]])` },
      { t: "Enums", body: `<p>An <code>Enum</code> is a fixed set of named constants: safer than bare strings because typos fail loudly and editors autocomplete. <code>StrEnum</code> members are also strings, so they serialise to JSON naturally.</p>`, code: R`
from enum import Enum, StrEnum, auto

class Split(StrEnum):
    TRAIN = auto()
    VALID = auto()
    TEST = auto()

class Device(Enum):
    CPU = "cpu"
    CUDA = "cuda"

print(Split.TRAIN, Split.TRAIN == "train", [s.value for s in Split])
print(Device("cuda"), Device.CUDA.name)
try:
    Device("tpu")
except ValueError as e:
    print(e)`, output: R`
train True ['train', 'valid', 'test']
Device.CUDA CUDA
'tpu' is not a valid Device` },
    ],
    pitfalls: ["Defining __eq__ without __hash__ (instances become unhashable).", "Assuming super() means 'my parent' in multiple inheritance.", "Infinite recursion in __getattr__ by reading a missing attribute inside it.", "Deep inheritance where composition would be simpler."],
    why: [["Why is super() 'next in the MRO' rather than 'parent'?", "So that in multiple inheritance every class's method runs exactly once in a predictable order, enabling cooperative mixins."], ["Why are functions descriptors?", "Their __get__ binds the instance, which is how obj.method becomes a bound method with self filled in."]],
    recall: [["What does @abstractmethod enforce?", "A subclass cannot be instantiated until it implements the method."], ["What is the MRO?", "The order Python searches classes for attributes; see Class.__mro__."], ["Which methods make a data descriptor?", "__get__ and __set__ (or __delete__)."], ["Benefit of __slots__?", "Less memory per instance and faster attribute access."], ["Which dunder implements the @ operator?", "__matmul__."]],
  },
  ],
  cheats: [
    ["Object model", "names → objects · id/type/value · is vs == · refcount + cyclic GC · copy vs deepcopy"],
    ["Decorators", "@d ≡ f = d(f) · functools.wraps · args → 3 levels · registration · lru_cache, cached_property"],
    ["Context managers", "__enter__/__exit__ · @contextmanager + try/finally · suppress, ExitStack, TemporaryDirectory"],
    ["Typing", "list[str] · X | None · Callable · Literal · TypedDict · Protocol · def f[T](x: T) -> T · mypy/pyright"],
    ["OOP", "ABC + abstractmethod · MRO / super() · descriptors · __getattr__ · __slots__ · Enum/StrEnum"],
  ],
  projects: [["Tool registry", "Build a @tool decorator that records functions with JSON schemas generated from type hints, and a dispatcher that validates and calls them from a model's tool-call JSON."], ["Instrumented client", "Write a model-client class with a retry decorator, a timing context manager, validated sampling parameters (descriptors) and a Protocol so a fake client can be swapped in for tests."]],
  resources: [["Fluent Python, 2nd ed. (Ramalho)", "https://www.oreilly.com/library/view/fluent-python-2nd/9781492056348/"], ["Python data model reference", "https://docs.python.org/3/reference/datamodel.html"], ["typing documentation", "https://docs.python.org/3/library/typing.html"], ["Descriptor HowTo Guide", "https://docs.python.org/3/howto/descriptor.html"]],
});
})();
