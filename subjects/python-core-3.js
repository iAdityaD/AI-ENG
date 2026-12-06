/* Subject: Core Python, part 3 (chapters 11-14). Appends to the "python-core" subject. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subj("python-core").chapters.push(
  {
    id: "errors", title: "Errors, exceptions and debugging",
    lead: "Read tracebacks, handle failures deliberately, raise your own errors, and log what happened.",
    sections: [
      { t: "Syntax errors vs exceptions", body: `<p>A <b>syntax error</b> means Python cannot parse the code; nothing runs until you fix it. An <b>exception</b> happens at runtime when an operation cannot proceed: dividing by zero, a missing key, a file that does not exist, a network timeout. An unhandled exception stops the program and prints a <b>traceback</b>.</p>` },
      { t: "Reading a traceback", body: `<p>Read a traceback from the <b>bottom up</b>. The last line names the exception type and message. The lines above show the chain of calls, most recent call last, with file, line number and the code on that line. The bottom-most frame in <i>your</i> code is usually where to look.</p>`, code: R`
def load_config(cfg):
    return cfg["model"]["name"]

def main():
    return load_config({"model": {}})

main()`, output: R`
Traceback (most recent call last):
  File "app.py", line 7, in <module>
    main()
  File "app.py", line 5, in main
    return load_config({"model": {}})
  File "app.py", line 2, in load_config
    return cfg["model"]["name"]
KeyError: 'name'`, tip: "Bottom line first: KeyError 'name'. One line up: it happened in load_config on line 2. The config is missing model.name." },
      { t: "The exception hierarchy", body: `<p>Exceptions are classes arranged in a tree. Catching a class also catches all its subclasses, so <code>except LookupError</code> catches both <code>KeyError</code> and <code>IndexError</code>, and <code>except OSError</code> catches <code>FileNotFoundError</code> and <code>PermissionError</code>. <code>Exception</code> is the base of all ordinary errors; <code>KeyboardInterrupt</code> and <code>SystemExit</code> sit outside it so that Ctrl-C and <code>sys.exit()</code> still work.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 640 250" role="img" aria-label="exception hierarchy">
<rect x="250" y="10" width="140" height="34" rx="8" class="dg-box"/><text x="320" y="27" class="dg-text" text-anchor="middle" dominant-baseline="middle">BaseException</text>
<rect x="20" y="80" width="170" height="34" rx="8" class="dg-box hi"/><text x="105" y="97" class="dg-sub" text-anchor="middle" dominant-baseline="middle">KeyboardInterrupt, SystemExit</text>
<rect x="320" y="80" width="140" height="34" rx="8" class="dg-box acc"/><text x="390" y="97" class="dg-text" text-anchor="middle" dominant-baseline="middle">Exception</text>
<path d="M300,44 L105,80 M340,44 L390,80" class="dg-arrow"/>
<rect x="20" y="160" width="110" height="34" rx="8" class="dg-box vio"/><text x="75" y="177" class="dg-sub" text-anchor="middle" dominant-baseline="middle">ValueError</text>
<rect x="140" y="160" width="110" height="34" rx="8" class="dg-box vio"/><text x="195" y="177" class="dg-sub" text-anchor="middle" dominant-baseline="middle">TypeError</text>
<rect x="260" y="160" width="120" height="34" rx="8" class="dg-box vio"/><text x="320" y="177" class="dg-sub" text-anchor="middle" dominant-baseline="middle">LookupError</text>
<rect x="390" y="160" width="110" height="34" rx="8" class="dg-box vio"/><text x="445" y="177" class="dg-sub" text-anchor="middle" dominant-baseline="middle">OSError</text>
<rect x="510" y="160" width="120" height="34" rx="8" class="dg-box vio"/><text x="570" y="177" class="dg-sub" text-anchor="middle" dominant-baseline="middle">ArithmeticError</text>
<path d="M390,114 L75,160 M390,114 L195,160 M390,114 L320,160 M390,114 L445,160 M390,114 L570,160" class="dg-arrow"/>
<text x="320" y="214" class="dg-sub" text-anchor="middle">KeyError, IndexError</text>
<text x="445" y="214" class="dg-sub" text-anchor="middle">FileNotFoundError,</text><text x="445" y="230" class="dg-sub" text-anchor="middle">PermissionError, TimeoutError</text>
<text x="570" y="214" class="dg-sub" text-anchor="middle">ZeroDivisionError</text>
</svg>`), caption: "Part of the built-in exception tree. Catch the most specific class that you can actually handle." },
      { t: "try / except / else / finally", body: `<p>Put the code that might fail in <code>try</code>. Each <code>except</code> handles one or more exception types; <code>as e</code> gives you the exception object. <code>else</code> runs only if no exception happened (keep the try block small and put follow-up work here). <code>finally</code> always runs, error or not, for cleanup.</p>`,
        diagram: D.flow([{ t: "try", s: "risky code", c: "acc" }, { t: "except", s: "only on error", c: "hi" }, { t: "else", s: "only on success", c: "alt" }, { t: "finally", s: "always", c: "vio" }]), caption: "Exactly one of except/else runs; finally always runs last.",
        syntax: R`
try:
    risky()
except (ValueError, TypeError) as e:
    handle(e)
except FileNotFoundError:
    ...
else:
    use_result()
finally:
    cleanup()`, code: R`
def parse_score(raw):
    try:
        value = float(raw)
    except ValueError as e:
        print("bad input:", e)
        return None
    else:
        print("parsed", value)
        return value
    finally:
        print("done with", repr(raw))

parse_score("0.87")
parse_score("n/a")`, output: R`
parsed 0.87
done with '0.87'
bad input: could not convert string to float: 'n/a'
done with 'n/a'` },
      { t: "EAFP vs LBYL", body: `<p>Two styles: <b>LBYL</b> (look before you leap) checks first: <code>if key in d:</code>. <b>EAFP</b> (easier to ask forgiveness than permission) just tries and handles the failure. Python favours EAFP when the failure is rare, because it avoids races (the file could vanish between the check and the open) and double work.</p>`, code: R`
config = {"temperature": 0.2}
# LBYL
if "max_tokens" in config:
    mt = config["max_tokens"]
else:
    mt = 256
# EAFP
try:
    mt2 = config["max_tokens"]
except KeyError:
    mt2 = 256
# Best here: the API made for it
print(mt, mt2, config.get("max_tokens", 256))`, output: R`
256 256 256` },
      { t: "Raising exceptions and custom exception classes", body: `<p><code>raise</code> signals an error from your own code. Raise early with a clear message when input is invalid, instead of returning a bad value that fails later far away. Define your own exception classes (subclass <code>Exception</code>) so callers can catch your library's errors specifically. <code>raise ... from e</code> chains the original cause, keeping both tracebacks.</p>`, code: R`
class ModelError(Exception):
    """Base class for errors from our model client."""

class RateLimitError(ModelError):
    def __init__(self, retry_after):
        super().__init__(f"rate limited, retry after {retry_after}s")
        self.retry_after = retry_after

def set_temperature(t):
    if not 0 <= t <= 2:
        raise ValueError(f"temperature must be in [0, 2], got {t}")
    return t

try:
    set_temperature(3)
except ValueError as e:
    print("ValueError:", e)

try:
    raise RateLimitError(retry_after=20)
except ModelError as e:          # catches the subclass
    print(type(e).__name__, e, e.retry_after)

try:
    try:
        int("x")
    except ValueError as e:
        raise ModelError("could not parse model output") from e
except ModelError as e:
    print(e, "| caused by:", repr(e.__cause__))`, output: R`
ValueError: temperature must be in [0, 2], got 3
RateLimitError rate limited, retry after 20s 20
could not parse model output | caused by: ValueError("invalid literal for int() with base 10: 'x'")` },
      { t: "Retrying transient failures", body: `<p>Network calls to model APIs fail transiently (timeouts, 429 rate limits, 5xx). The standard pattern is <b>retry with exponential backoff and jitter</b>: wait 1s, 2s, 4s... plus randomness, give up after a few attempts, and only retry errors that can succeed on retry (never a 400 bad request). Libraries like <code>tenacity</code> package this, and most SDKs have it built in.</p>`, code: R`
import random, time

class TransientError(Exception): pass

attempts = {"n": 0}
def flaky_call():
    attempts["n"] += 1
    if attempts["n"] < 3:
        raise TransientError("503 service unavailable")
    return "ok"

def with_retries(fn, max_tries=5, base=0.01):
    for attempt in range(1, max_tries + 1):
        try:
            return fn()
        except TransientError as e:
            if attempt == max_tries:
                raise
            delay = base * 2 ** (attempt - 1) * (1 + random.random())
            print(f"attempt {attempt} failed ({e}); retrying")
            time.sleep(delay)

print(with_retries(flaky_call))`, output: R`
attempt 1 failed (503 service unavailable); retrying
attempt 2 failed (503 service unavailable); retrying
ok` },
      { t: "assert, logging and debugging", body: `<p><code>assert condition, message</code> checks assumptions during development (shapes, invariants). Asserts can be disabled with <code>python -O</code>, so never use them to validate user input. <code>logging</code> replaces stray prints: levels (DEBUG, INFO, WARNING, ERROR, CRITICAL), timestamps and module names, configurable without code changes; <code>logger.exception</code> logs the traceback too. To debug, put <code>breakpoint()</code> in the code: it opens <code>pdb</code> where <code>n</code> steps, <code>s</code> steps in, <code>p x</code> prints, <code>c</code> continues. IDE debuggers do the same with clicks.</p>`, code: R`
import logging
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(name)s: %(message)s")
log = logging.getLogger("trainer")

def train_step(batch):
    assert len(batch) > 0, "empty batch"
    log.debug("not shown at INFO level")
    log.info("batch of %d", len(batch))
    try:
        return sum(batch) / 0
    except ZeroDivisionError:
        log.error("step failed")
        return None

print(train_step([1, 2, 3]))`, output: R`
INFO trainer: batch of 3
ERROR trainer: step failed
None` },
    ],
    pitfalls: ["Bare except: or except Exception: pass swallows every bug silently.", "A huge try block that hides which line actually failed.", "Using assert to validate user input (disabled with -O).", "Retrying errors that can never succeed (bad request, auth failure)."],
    why: [["Why catch specific exceptions?", "You can only handle what you understand; catching everything also hides typos (NameError) and real bugs."], ["Why use else instead of putting code in try?", "It keeps the try block to the line that can fail, so an unrelated error in follow-up code is not accidentally caught."]],
    recall: [["Which line of a traceback do you read first?", "The last line: exception type and message."], ["When does finally run?", "Always, whether or not an exception occurred."], ["What does raise X from e do?", "Raises X with e recorded as its cause (__cause__)."], ["Base class for your own exceptions?", "Exception."], ["How do you open the debugger at a line?", "Call breakpoint()."]],
  },
  {
    id: "classes", title: "Classes and objects",
    lead: "Bundle data with the functions that act on it: classes, instances, methods, inheritance and special methods.",
    sections: [
      { t: "Class vs instance", body: `<p>A <b>class</b> is a blueprint that defines what data (attributes) and behaviour (methods) its objects have. An <b>instance</b> is one concrete object made from it. In Python everything is an object: <code>5</code> is an instance of <code>int</code>, <code>"hi"</code> of <code>str</code>. Writing your own classes lets you model your domain: a <code>Document</code>, a <code>Tokenizer</code>, an <code>Agent</code>, a <code>Tool</code>. PyTorch models are classes (<code>nn.Module</code> subclasses), so you need this to do deep learning.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 560 190" role="img" aria-label="class and instances">
<rect x="20" y="40" width="200" height="110" rx="10" class="dg-box acc"/>
<text x="120" y="62" class="dg-text" text-anchor="middle" dominant-baseline="middle">class Document</text>
<text x="120" y="92" class="dg-sub" text-anchor="middle" dominant-baseline="middle">attributes: id, text</text>
<text x="120" y="116" class="dg-sub" text-anchor="middle" dominant-baseline="middle">methods: word_count()</text>
<rect x="330" y="14" width="210" height="70" rx="10" class="dg-box alt"/>
<text x="435" y="38" class="dg-text" text-anchor="middle" dominant-baseline="middle">doc1</text>
<text x="435" y="62" class="dg-sub" text-anchor="middle" dominant-baseline="middle">id="d1", text="Attention is..."</text>
<rect x="330" y="106" width="210" height="70" rx="10" class="dg-box alt"/>
<text x="435" y="130" class="dg-text" text-anchor="middle" dominant-baseline="middle">doc2</text>
<text x="435" y="154" class="dg-sub" text-anchor="middle" dominant-baseline="middle">id="d2", text="BERT..."</text>
<path d="M220,80 L326,50 M220,110 L326,140" class="dg-arrow"/>
<text x="272" y="96" class="dg-sub" text-anchor="middle">Document(...)</text>
</svg>`), caption: "One class, many instances. Each instance has its own attribute values but shares the methods." },
      { t: "Defining a class: __init__ and self", body: `<p><code>class Name:</code> starts the definition. <code>__init__</code> is the <b>initialiser</b>: it runs when you call <code>Name(...)</code> and sets up the new object's attributes. <code>self</code> is the instance being created or used; Python passes it automatically as the first argument of every method, so <code>doc.word_count()</code> is really <code>Document.word_count(doc)</code>.</p>`,
        syntax: R`
class ClassName:
    def __init__(self, a, b=0):
        self.a = a            # instance attribute
        self.b = b
    def method(self, x):
        return self.a + x

obj = ClassName(1)
obj.method(2)`, code: R`
class Document:
    def __init__(self, doc_id, text):
        self.id = doc_id
        self.text = text

    def word_count(self):
        return len(self.text.split())

    def preview(self, n=20):
        return self.text[:n] + ("..." if len(self.text) > n else "")

doc = Document("d1", "Attention is all you need, said the paper.")
print(doc.id, doc.word_count(), doc.preview())
print(Document.word_count(doc))       # what doc.word_count() means
print(type(doc).__name__, isinstance(doc, Document))`, output: R`
d1 8 Attention is all you...
8
Document True` },
      { t: "Class attributes vs instance attributes", body: `<p>Attributes assigned on <code>self</code> belong to one instance. Attributes defined in the class body belong to the class and are shared by every instance (good for constants and counters). Lookup checks the instance first, then the class. As with default arguments, never put a mutable value (a list) in a class attribute if instances should each have their own.</p>`, code: R`
class Agent:
    max_steps = 10           # class attribute (shared)
    created = 0

    def __init__(self, name):
        self.name = name     # instance attribute
        self.history = []    # each agent gets its own list
        Agent.created += 1

a, b = Agent("planner"), Agent("coder")
a.history.append("step 1")
b.max_steps = 3              # creates an instance attribute on b only
print(a.max_steps, b.max_steps, Agent.max_steps, Agent.created)
print(a.history, b.history)`, output: R`
10 3 10 2
['step 1'] []` },
      { t: "Special (dunder) methods", body: `<p>Methods with double underscores (<b>dunder</b>) let your objects work with Python's syntax and built-ins. <code>__repr__</code> controls how the object prints for developers; <code>__str__</code> for users. <code>__len__</code> makes <code>len()</code> work; <code>__getitem__</code> makes indexing work (and, with <code>__len__</code>, makes the object iterable; this is exactly how a PyTorch <code>Dataset</code> works). <code>__eq__</code> defines <code>==</code>; <code>__add__</code>, <code>__mul__</code> define operators; <code>__call__</code> makes the instance callable like a function (how <code>model(x)</code> works in PyTorch).</p>`, code: R`
class Vector:
    def __init__(self, *xs):
        self.xs = list(xs)
    def __repr__(self):
        return f"Vector({', '.join(map(str, self.xs))})"
    def __len__(self):
        return len(self.xs)
    def __getitem__(self, i):
        return self.xs[i]
    def __add__(self, other):
        return Vector(*(a + b for a, b in zip(self.xs, other.xs)))
    def __mul__(self, k):
        return Vector(*(a * k for a in self.xs))
    def __eq__(self, other):
        return isinstance(other, Vector) and self.xs == other.xs
    def __call__(self, other):          # dot product when called
        return sum(a * b for a, b in zip(self.xs, other.xs))

v, w = Vector(1, 2, 3), Vector(4, 5, 6)
print(v + w, v * 2, len(v), v[0], v[-1])
print(v == Vector(1, 2, 3), v(w))
print([x for x in v])`, output: R`
Vector(5, 7, 9) Vector(2, 4, 6) 3 1 3
True 32
[1, 2, 3]`, tip: "Always write __repr__: debugging an object that prints as <__main__.Vector object at 0x7f...> is miserable." },
      { t: "Inheritance and super()", body: `<p>A <b>subclass</b> inherits all attributes and methods of its <b>base class</b> and can add new ones or <b>override</b> existing ones. <code>super()</code> calls the base class version, most often in <code>__init__</code> so the parent sets up its part. Use inheritance for a real "is-a" relationship (a <code>SearchTool</code> is a <code>Tool</code>). If you just need to use another object, hold it as an attribute instead (<b>composition</b>, "has-a").</p>`,
        diagram: D.stack([{ t: "SearchTool · CalculatorTool (override run)", c: "alt" }, { t: "Tool: name, description, run(), describe()", c: "acc" }, { t: "object (every class's root)" }].reverse(), { label: "inheritance" }), caption: "Subclasses (top) inherit from Tool, which inherits from object.", code: R`
class Tool:
    def __init__(self, name, description):
        self.name = name
        self.description = description
    def run(self, arg):
        raise NotImplementedError
    def describe(self):
        return f"{self.name}: {self.description}"

class Calculator(Tool):
    def __init__(self):
        super().__init__("calculator", "evaluates + - * / on two numbers")
    def run(self, arg):
        a, op, b = arg.split()
        a, b = float(a), float(b)
        return {"+": a + b, "-": a - b, "*": a * b, "/": a / b}[op]

class Echo(Tool):
    def __init__(self):
        super().__init__("echo", "repeats its input")
    def run(self, arg):
        return arg

tools = {t.name: t for t in [Calculator(), Echo()]}
for t in tools.values():
    print(t.describe())
print(tools["calculator"].run("6 * 7"), tools["echo"].run("hi"))
print(isinstance(tools["echo"], Tool), issubclass(Calculator, Tool))`, output: R`
calculator: evaluates + - * / on two numbers
echo: repeats its input
42.0 hi
True True` },
      { t: "Polymorphism and duck typing", body: `<p>In the loop above, each tool's <code>run</code> is called the same way but does different things: that is <b>polymorphism</b>. Python goes further with <b>duck typing</b>: any object with the right methods works, whether or not it inherits from a particular class ("if it walks like a duck..."). <code>len()</code> works on anything with <code>__len__</code>. Abstract base classes (<code>abc.ABC</code>) and <code>typing.Protocol</code> formalise these expectations (Advanced Python).</p>` },
      { t: "Properties, classmethods and staticmethods", body: `<p><code>@property</code> turns a method into a computed attribute, and with a setter lets you validate assignments, without changing how callers write <code>obj.x</code>. <code>@classmethod</code> receives the class (<code>cls</code>) instead of an instance; it is the standard way to write alternative constructors like <code>from_json</code>. <code>@staticmethod</code> receives neither; it is a plain function kept in the class namespace. A leading underscore (<code>_x</code>) marks an attribute as internal by convention.</p>`, code: R`
import json

class GenerationConfig:
    def __init__(self, temperature=1.0, max_tokens=256):
        self.temperature = temperature      # goes through the setter
        self.max_tokens = max_tokens

    @property
    def temperature(self):
        return self._temperature

    @temperature.setter
    def temperature(self, value):
        if not 0 <= value <= 2:
            raise ValueError("temperature must be in [0, 2]")
        self._temperature = value

    @property
    def is_greedy(self):                    # read-only computed attribute
        return self.temperature == 0

    @classmethod
    def from_json(cls, text):
        return cls(**json.loads(text))

    @staticmethod
    def tokens_to_words(n):
        return round(n * 0.75)

cfg = GenerationConfig.from_json('{"temperature": 0, "max_tokens": 100}')
print(cfg.temperature, cfg.is_greedy, GenerationConfig.tokens_to_words(cfg.max_tokens))
try:
    cfg.temperature = 5
except ValueError as e:
    print(e)`, output: R`
0 True 75
temperature must be in [0, 2]` },
      { t: "dataclasses: classes for data, with less typing", body: `<p>Most small classes just hold data. <code>@dataclass</code> generates <code>__init__</code>, <code>__repr__</code> and <code>__eq__</code> from type-annotated fields. Options: <code>frozen=True</code> makes instances immutable (and hashable), <code>order=True</code> adds comparisons, <code>field(default_factory=list)</code> gives each instance its own list. For data that comes from outside (API requests, LLM structured output) you will use <b>Pydantic</b>, which adds validation on top of the same idea.</p>`, code: R`
from dataclasses import dataclass, field, asdict

@dataclass
class Message:
    role: str
    content: str

@dataclass
class Conversation:
    model: str
    messages: list[Message] = field(default_factory=list)
    temperature: float = 0.7

    def add(self, role, content):
        self.messages.append(Message(role, content))
        return self

@dataclass(frozen=True)
class ModelId:
    provider: str
    name: str

conv = Conversation("small").add("user", "Hi").add("assistant", "Hello!")
print(conv.messages[1])
print(asdict(conv)["messages"][0])
print(Message("user", "a") == Message("user", "a"))
print({ModelId("acme", "m1"): "cached"})`, output: R`
Message(role='assistant', content='Hello!')
{'role': 'user', 'content': 'Hi'}
True
{ModelId(provider='acme', name='m1'): 'cached'}` },
    ],
    pitfalls: ["Forgetting self as the first method parameter (TypeError: takes 0 positional arguments but 1 was given).", "Mutable class attributes shared by every instance.", "Forgetting super().__init__() in a subclass, so base attributes are missing.", "Deep inheritance trees; prefer composition."],
    why: [["Why is self explicit in Python?", "It makes it obvious which names are instance attributes (self.x) versus locals, and shows that methods are just functions taking the instance."], ["Why do PyTorch models subclass nn.Module?", "The base class tracks parameters and submodules, moves them to GPU, saves state, and makes model(x) call your forward method through __call__."]],
    recall: [["What does __init__ do?", "Initialises a new instance's attributes when the class is called."], ["What is self?", "The instance the method is called on."], ["Which dunder makes len(obj) work?", "__len__."], ["What does super().__init__(...) do?", "Runs the base class initialiser."], ["Typical use of @classmethod?", "Alternative constructors such as from_json."], ["What does @dataclass generate?", "__init__, __repr__ and __eq__ from the annotated fields."]],
  },
  {
    id: "iteration", title: "Iterables, iterators and generators",
    lead: "How for loops really work, and how to produce values lazily so you can process data streams of any size.",
    sections: [
      { t: "The iteration protocol", body: `<p>An <b>iterable</b> is anything you can loop over: lists, strings, dicts, files, ranges. Calling <code>iter(x)</code> on it gives an <b>iterator</b>, an object that produces one value per <code>next()</code> call and raises <code>StopIteration</code> when done. A <code>for</code> loop does exactly this behind the scenes. Iterators are one-shot: once exhausted they stay empty.</p>`,
        diagram: D.flow([{ t: "iterable", s: "list, file, range", c: "acc" }, { t: "iter()", s: "make iterator" }, { t: "next() … next()", s: "one value each", c: "vio" }, { t: "StopIteration", s: "loop ends", c: "hi" }]), caption: "What for x in items: does under the hood.", code: R`
items = ["a", "b"]
it = iter(items)
print(next(it), next(it))
try:
    next(it)
except StopIteration:
    print("exhausted")

# the for loop, written out by hand
it = iter(items)
while True:
    try:
        x = next(it)
    except StopIteration:
        break
    print("got", x)`, output: R`
a b
exhausted
got a
got b` },
      { t: "Generator functions and yield", body: `<p>A function containing <code>yield</code> is a <b>generator function</b>. Calling it does not run the body; it returns a generator (an iterator). Each <code>next()</code> runs the body until the next <code>yield</code>, hands out that value, and <b>pauses</b> with all local variables intact. Values are produced lazily, one at a time, so memory stays constant. This is how you stream tokens from an LLM, read datasets in batches, and build data pipelines.</p>`,
        diagram: D.cycle(["next() resumes", "run to yield", "hand out value", "pause, keep locals"], "generator", { label: "generator lifecycle" }), caption: "A generator alternates between running and paused until the function returns.", code: R`
def batches(items, size):
    print("  (starting)")
    for i in range(0, len(items), size):
        yield items[i:i + size]
    print("  (finished)")

gen = batches(list(range(7)), 3)
print(type(gen).__name__)          # nothing has run yet
for b in gen:
    print("batch", b)`, output: R`
generator
  (starting)
batch [0, 1, 2]
batch [3, 4, 5]
batch [6]
  (finished)` },
      { t: "Generators for streams and pipelines", body: `<p>Chain generators so each stage pulls from the one before; only one item is in flight at a time. A file of any size can be read, filtered, transformed and batched with constant memory.</p>`, code: R`
import json

with open("events.jsonl", "w", encoding="utf-8") as f:
    for i in range(6):
        f.write(json.dumps({"id": i, "ok": i % 3 != 0}) + "\n")

def read_jsonl(path):
    with open(path, encoding="utf-8") as f:
        for line in f:
            yield json.loads(line)

def only_ok(records):
    for r in records:
        if r["ok"]:
            yield r

def ids(records):
    for r in records:
        yield r["id"]

pipeline = ids(only_ok(read_jsonl("events.jsonl")))
print(list(pipeline))

def fake_stream(text):              # how token streaming looks to you
    for word in text.split():
        yield word + " "
print("".join(fake_stream("tokens arrive one at a time")))`, output: R`
[1, 2, 4, 5]
tokens arrive one at a time ` },
      { t: "Generator expressions", body: `<p>A generator expression looks like a list comprehension with parentheses. It produces values lazily instead of building a list. Pass it straight into <code>sum</code>, <code>max</code>, <code>any</code>, <code>all</code>, <code>"".join</code>. Use a list when you need to index or loop more than once.</p>`, code: R`
import sys
squares_list = [x * x for x in range(100_000)]
squares_gen = (x * x for x in range(100_000))
print(sys.getsizeof(squares_list) > 100_000, sys.getsizeof(squares_gen) < 300)
print(sum(x * x for x in range(10)))
print(any(len(w) > 8 for w in ["short", "transformer"]))
g = (x for x in [1, 2])
print(list(g), list(g))         # one-shot!`, output: R`
True True
285
True
[1, 2] []` },
      { t: "Useful iteration tools: itertools and friends", body: `<p>Built-ins: <code>enumerate</code>, <code>zip</code>, <code>reversed</code>, <code>sorted</code>, <code>any</code>, <code>all</code>, <code>sum</code>, <code>min</code>, <code>max</code>. The <code>itertools</code> module adds lazy building blocks: <code>islice</code> (take the first n of any iterator), <code>chain</code> (concatenate), <code>batched</code> (Python 3.12+, fixed-size chunks), <code>product</code> (grid search), <code>combinations</code>/<code>permutations</code>, <code>groupby</code> (group consecutive items), <code>accumulate</code> (running totals), <code>count</code>/<code>cycle</code> (infinite).</p>`, code: R`
from itertools import islice, chain, product, combinations, groupby, accumulate, count, batched

print(list(islice(count(10, 5), 4)))                 # first 4 of an infinite iterator
print(list(chain([1, 2], (3, 4), "ab")))
grid = list(product([1e-3, 3e-4], [16, 32]))         # hyperparameter grid
print(len(grid), grid[1])
print(list(combinations("ABC", 2)))
print(list(accumulate([3, 1, 4, 1])))
print([list(b) for b in batched(range(7), 3)])
logs = ["INFO", "INFO", "WARN", "INFO"]
print([(k, len(list(g))) for k, g in groupby(logs)])`, output: R`
[10, 15, 20, 25]
[1, 2, 3, 4, 'a', 'b']
4 (0.001, 32)
[('A', 'B'), ('A', 'C'), ('B', 'C')]
[3, 4, 8, 9]
[[0, 1, 2], [3, 4, 5], [6]]
[('INFO', 2), ('WARN', 1), ('INFO', 1)]`, tip: "groupby only groups consecutive equal keys. Sort by the key first if you want one group per key." },
      { t: "Making your own class iterable", body: `<p>Give a class an <code>__iter__</code> method. The simplest way is to make <code>__iter__</code> a generator with <code>yield</code>. Now it works in <code>for</code> loops, comprehensions, <code>list()</code>, unpacking and every function that accepts an iterable.</p>`, code: R`
class Corpus:
    def __init__(self, docs):
        self.docs = docs
    def __iter__(self):
        for d in self.docs:
            yield d.lower().split()
    def __len__(self):
        return len(self.docs)

corpus = Corpus(["Hello World", "Deep Learning"])
for tokens in corpus:
    print(tokens)
print(len(corpus), sum(len(t) for t in corpus))`, output: R`
['hello', 'world']
['deep', 'learning']
2 4` },
    ],
    pitfalls: ["Looping over a generator or iterator twice; the second pass is empty.", "Calling a generator function and expecting it to run immediately.", "Converting a huge generator to a list and losing the memory benefit.", "groupby on unsorted data."],
    why: [["Why are generators important for AI work?", "Datasets, logs and token streams are often larger than memory or arrive over time; generators process them one item at a time."], ["Why is an iterator separate from the iterable?", "So you can loop over the same list many times, each with its own fresh iterator and position."]],
    recall: [["What does iter() return?", "An iterator."], ["What signals the end of an iterator?", "StopIteration."], ["What does yield do?", "Hands out a value and pauses the function, keeping its state."], ["Generator expression syntax?", "(expr for x in items) with parentheses."], ["Take the first n items of any iterator?", "itertools.islice(it, n)."]],
  },
  {
    id: "practice", title: "Putting it together: a small, complete program",
    lead: "Everything from chapters 1–13 in one realistic script: a keyword search engine over a folder of documents.",
    sections: [
      { t: "What we are building", body: `<p>A command-line tool that indexes <code>.txt</code> files in a folder and answers keyword queries, ranked by a simple TF-IDF-like score. It uses pathlib and file reading (ch. 10), string cleaning (ch. 3), dicts, sets and Counter (ch. 6), functions with keyword-only parameters (ch. 7), a dataclass (ch. 12), a generator (ch. 13), error handling (ch. 11), and the main guard (ch. 9). The same ideas, scaled up with embeddings, become the retrieval part of a RAG system.</p>`,
        diagram: D.flow([{ t: "docs/*.txt", s: "files" }, { t: "tokenize", s: "lower, words", c: "acc" }, { t: "inverted index", s: "word → {doc: count}", c: "vio" }, { t: "score query", s: "tf × idf", c: "alt" }, { t: "top-k results" }]), caption: "The pipeline of the mini search engine." },
      { t: "The program", code: R`
import math, re
from collections import Counter, defaultdict
from dataclasses import dataclass
from pathlib import Path

WORD = re.compile(r"[a-z0-9]+")

def tokenize(text: str) -> list[str]:
    return WORD.findall(text.lower())

@dataclass
class Hit:
    doc: str
    score: float

class SearchIndex:
    def __init__(self):
        self.postings = defaultdict(dict)        # word -> {doc: count}
        self.n_docs = 0

    def add(self, name: str, text: str) -> None:
        self.n_docs += 1
        for word, c in Counter(tokenize(text)).items():
            self.postings[word][name] = c

    def search(self, query: str, *, k: int = 3) -> list[Hit]:
        scores = Counter()
        for word in dict.fromkeys(tokenize(query)):   # unique, in order
            docs = self.postings.get(word, {})
            if not docs:
                continue
            idf = math.log(1 + self.n_docs / len(docs))
            for doc, tf in docs.items():
                scores[doc] += tf * idf
        return [Hit(d, round(s, 3)) for d, s in scores.most_common(k)]

def iter_docs(folder: Path):
    for path in sorted(folder.glob("*.txt")):
        try:
            yield path.name, path.read_text(encoding="utf-8")
        except (OSError, UnicodeDecodeError) as e:
            print(f"skipping {path.name}: {e}")

def main():
    folder = Path("docs")
    folder.mkdir(exist_ok=True)
    samples = {
        "transformer.txt": "The transformer uses attention. Attention replaces recurrence.",
        "rnn.txt": "Recurrent networks process tokens one at a time with recurrence.",
        "cnn.txt": "Convolutional networks use filters over images.",
    }
    for name, text in samples.items():
        (folder / name).write_text(text, encoding="utf-8")

    index = SearchIndex()
    for name, text in iter_docs(folder):
        index.add(name, text)
    print(f"indexed {index.n_docs} docs, {len(index.postings)} unique words")
    for q in ["attention", "recurrence networks", "quantum"]:
        print(q, "->", index.search(q) or "no results")

if __name__ == "__main__":
    main()`, output: R`
indexed 3 docs, 20 unique words
attention -> [Hit(doc='transformer.txt', score=2.773)]
recurrence networks -> [Hit(doc='rnn.txt', score=1.833), Hit(doc='transformer.txt', score=0.916), Hit(doc='cnn.txt', score=0.916)]
quantum -> no results` },
      { t: "Extend it yourself", body: `<ol><li>Add <code>argparse</code> so the folder and query come from the command line.</li><li>Remove stop words (the, a, of) using a set.</li><li>Print a snippet around the first match in each hit.</li><li>Save the index to JSON and load it on the next run instead of re-indexing.</li><li>Write three <code>pytest</code> tests for <code>tokenize</code> and <code>search</code>.</li></ol>` },
    ],
    recall: [["Which data structure maps words to documents in a search index?", "An inverted index: dict of word → {doc: count}."], ["Why is iter_docs a generator?", "So documents are read one at a time, not all loaded into memory first."], ["Why is k keyword-only in search?", "So calls read search(q, k=5) and the number cannot be confused with something else."]],
  }
);
})();
