/* Subject: Advanced Python, part 2 (chapters 6-11). Appends to "python-adv". */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subj("python-adv").chapters.push(
  {
    id: "generators-adv", title: "Advanced generators, pattern matching and functional tools",
    lead: "yield from, two-way generators, structural pattern matching on real data, and the functools toolkit.",
    sections: [
      { t: "yield from and delegating generators", body: `<p><code>yield from sub</code> yields every value from another iterable or generator, and (for generators) returns the sub-generator's <code>return</code> value. Use it to split a generator into pieces or to walk recursive structures lazily.</p>`, code: R`
def walk(tree, depth=0):
    """Lazily yield (depth, name) for a nested dict tree."""
    for name, child in tree.items():
        yield depth, name
        if isinstance(child, dict):
            yield from walk(child, depth + 1)

project = {"src": {"rag": {"ingest.py": None, "search.py": None}}, "README.md": None}
for depth, name in walk(project):
    print("  " * depth + name)`, output: R`
src
  rag
    ingest.py
    search.py
README.md` },
      { t: "send(): generators as coroutines", body: `<p>A generator can also <b>receive</b> values: <code>value = yield result</code> hands out <code>result</code> and pauses; <code>gen.send(x)</code> resumes it with <code>value = x</code>. Prime it with <code>next(gen)</code> first. This was the foundation of Python's original coroutines and is still a neat way to keep running state (moving averages, streaming aggregators).</p>`, code: R`
def running_mean():
    total, n, mean = 0.0, 0, None
    while True:
        x = yield mean
        total += x; n += 1
        mean = total / n

ema = running_mean()
next(ema)                        # prime: run to the first yield
for loss in [2.0, 1.0, 0.6]:
    print(round(ema.send(loss), 3))`, output: R`
2.0
1.5
1.2` },
      { t: "Structural pattern matching on real data", body: `<p><code>match</code> (Python 3.10+) does much more than switch on values: it <b>destructures</b>. Patterns can match sequences (<code>[first, *rest]</code>), mappings (<code>{"type": "tool_call", "name": n}</code>), class instances (<code>Point(x=0)</code>), alternatives (<code>"a" | "b"</code>), and add guards with <code>if</code>. It shines when handling heterogeneous JSON events, such as a streaming LLM response or agent messages.</p>`, code: R`
events = [
    {"type": "text", "delta": "Hel"},
    {"type": "text", "delta": "lo"},
    {"type": "tool_call", "name": "search", "args": {"q": "GPU prices"}},
    {"type": "usage", "input": 120, "output": 45},
    {"type": "error", "code": 429},
    ["unexpected", "shape"],
]
text = ""
for ev in events:
    match ev:
        case {"type": "text", "delta": str(d)}:
            text += d
        case {"type": "tool_call", "name": name, "args": {"q": q}}:
            print(f"call {name}({q!r})")
        case {"type": "usage", "input": i, "output": o} if i + o > 100:
            print("tokens:", i + o)
        case {"type": "error", "code": 429 | 503 as code}:
            print("retryable error", code)
        case [first, *rest]:
            print("list starting with", first, "plus", len(rest))
        case _:
            print("unknown", ev)
print(text)`, output: R`
call search('GPU prices')
tokens: 165
retryable error 429
list starting with unexpected plus 1
Hello` },
      { t: "functools and operator", body: `<p><code>functools.partial</code> pre-fills arguments, <code>reduce</code> folds, <code>singledispatch</code> picks an implementation by the type of the first argument, and <code>cmp_to_key</code> adapts old comparison functions. The <code>operator</code> module offers fast function versions of operators: <code>itemgetter</code> and <code>attrgetter</code> are faster, clearer replacements for many lambdas in sort keys.</p>`, code: R`
from functools import singledispatch, partial
from operator import itemgetter, attrgetter, mul
from functools import reduce

@singledispatch
def to_text(x):
    return str(x)
@to_text.register
def _(x: list):
    return ", ".join(to_text(i) for i in x)
@to_text.register
def _(x: dict):
    return "; ".join(f"{k}={to_text(v)}" for k, v in x.items())
print(to_text({"models": ["a", "b"], "k": 5}))

rows = [("b", 0.9), ("a", 0.7), ("c", 0.95)]
print(sorted(rows, key=itemgetter(1), reverse=True)[0])
print(reduce(mul, [1, 2, 3, 4]))
int2 = partial(int, base=2)
print(int2("1011"))`, output: R`
models=a, b; k=5
('c', 0.95)
24
11` },
    ],
    pitfalls: ["Calling send() with a value before priming the generator (TypeError).", "Writing case x: as the first case: a bare name captures everything; match constants with dotted names or literals.", "Using match where a dict lookup would be simpler."],
    recall: [["What does yield from do?", "Yields every item of a sub-iterable and returns the sub-generator's return value."], ["How do you prime a generator before send()?", "Call next(gen) once."], ["Match a dict with key type equal to 'text'?", "case {\"type\": \"text\"}:"], ["Faster alternative to lambda r: r[1]?", "operator.itemgetter(1)."]],
  },
  {
    id: "concurrency", title: "Concurrency: threads, processes and the GIL",
    lead: "Do many things at once correctly: when threads help, when you need processes, and why.",
    sections: [
      { t: "Concurrency vs parallelism, I/O-bound vs CPU-bound", body: `<p><b>Concurrency</b> is dealing with many tasks in overlapping time periods (switching while one waits). <b>Parallelism</b> is doing several computations at the same instant on several cores. What helps depends on where time goes: an <b>I/O-bound</b> task (calling an LLM API, downloading files, querying a database) spends most time waiting, so overlapping the waits gives huge speed-ups even on one core. A <b>CPU-bound</b> task (tokenizing a corpus in pure Python, image augmentation, feature engineering) needs real parallel cores.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 600 200" role="img" aria-label="sequential vs concurrent">
<text x="10" y="30" class="dg-sub" text-anchor="start">Sequential</text>
<rect x="110" y="18" width="40" height="22" class="dg-box acc"/><rect x="150" y="18" width="100" height="22" class="dg-box"/>
<rect x="250" y="18" width="40" height="22" class="dg-box acc"/><rect x="290" y="18" width="100" height="22" class="dg-box"/>
<rect x="390" y="18" width="40" height="22" class="dg-box acc"/><rect x="430" y="18" width="100" height="22" class="dg-box"/>
<text x="10" y="90" class="dg-sub" text-anchor="start">Concurrent</text>
<rect x="110" y="70" width="40" height="22" class="dg-box acc"/><rect x="150" y="70" width="100" height="22" class="dg-box"/>
<rect x="150" y="98" width="40" height="22" class="dg-box acc"/><rect x="190" y="98" width="100" height="22" class="dg-box"/>
<rect x="190" y="126" width="40" height="22" class="dg-box acc"/><rect x="230" y="126" width="100" height="22" class="dg-box"/>
<rect x="110" y="172" width="20" height="12" class="dg-box acc"/><text x="136" y="178" class="dg-sub" text-anchor="start" dominant-baseline="middle">CPU work</text>
<rect x="220" y="172" width="20" height="12" class="dg-box"/><text x="246" y="178" class="dg-sub" text-anchor="start" dominant-baseline="middle">waiting on network</text>
</svg>`), caption: "Three API calls: overlapping the waiting cuts the total time by more than half, with no extra CPU." },
      { t: "The GIL and free-threaded Python", body: `<p>CPython has a <b>Global Interpreter Lock</b> (GIL): only one thread executes Python bytecode at a time in a process. Threads still help I/O-bound work, because a thread releases the GIL while it waits on the network or disk, and many C extensions (NumPy, PyTorch, tokenizers) release it during heavy computation. But pure-Python CPU work does not speed up with threads; use processes. Python 3.13 introduced an optional <b>free-threaded</b> build (PEP 703, "python3.13t") without the GIL, and 3.14 made it officially supported; library support is growing, but the default build still has the GIL in 2026.</p>`,
        diagram: D.stack([{ t: "Pure-Python CPU work → processes (or NumPy / Rust / C)", c: "hi" }, { t: "Many network calls, high concurrency → asyncio", c: "alt" }, { t: "Some blocking I/O, simple code → threads", c: "acc" }, { t: "Question: where does the time go?" }].reverse(), { label: "choosing concurrency" }), caption: "A rule of thumb for choosing the tool." },
      { t: "concurrent.futures: the easy, high-level API", body: `<p><code>ThreadPoolExecutor</code> and <code>ProcessPoolExecutor</code> share one interface: <code>submit</code> a function and get a <b>Future</b> (a placeholder for a result), or <code>map</code> a function over inputs. <code>as_completed</code> yields futures as they finish. Limit <code>max_workers</code> to respect API rate limits.</p>`, code: R`
import time
from concurrent.futures import ThreadPoolExecutor, as_completed

def fake_llm_call(prompt):
    time.sleep(0.2)                     # network wait
    return f"answer to {prompt}"

prompts = [f"q{i}" for i in range(8)]

start = time.perf_counter()
results = [fake_llm_call(p) for p in prompts]
print(f"sequential: {time.perf_counter() - start:.1f}s")

start = time.perf_counter()
with ThreadPoolExecutor(max_workers=8) as pool:
    results = list(pool.map(fake_llm_call, prompts))   # keeps input order
print(f"threads:    {time.perf_counter() - start:.1f}s", results[0])

with ThreadPoolExecutor(max_workers=4) as pool:
    futures = {pool.submit(fake_llm_call, p): p for p in prompts[:3]}
    for fut in as_completed(futures):
        print("done", futures[fut])`, output: R`
sequential: 1.6s
threads:    0.2s answer to q0
done q0
done q1
done q2`, tip: "pool.map returns results in input order; as_completed gives them in finishing order (the 'done' order above can vary)." },
      { t: "Processes for CPU-bound work", body: `<p><code>ProcessPoolExecutor</code> (or <code>multiprocessing</code>) runs functions in separate Python processes, each with its own interpreter and GIL, so they use several cores in parallel. Costs: arguments and results are <b>pickled</b> and copied between processes, so send small inputs and do big work; functions must be importable top-level functions; and on macOS/Windows the main module is re-imported, so the <code>if __name__ == "__main__":</code> guard is mandatory. PyTorch <code>DataLoader(num_workers=N)</code> uses exactly this to parallelise data loading.</p>`, code: R`
import time
from concurrent.futures import ProcessPoolExecutor

def cpu_heavy(n):
    return sum(i * i for i in range(n))

if __name__ == "__main__":
    jobs = [3_000_000] * 4
    start = time.perf_counter()
    [cpu_heavy(n) for n in jobs]
    seq = time.perf_counter() - start
    start = time.perf_counter()
    with ProcessPoolExecutor(max_workers=4) as pool:
        list(pool.map(cpu_heavy, jobs))
    par = time.perf_counter() - start
    print(f"processes faster: {par < seq}")`, output: R`
processes faster: True` },
      { t: "Shared state: race conditions and locks", body: `<p>Threads share memory. When two threads read-modify-write the same variable, updates can be lost: a <b>race condition</b>. Protect shared state with a <code>threading.Lock</code> (used as a context manager), or avoid sharing by passing messages through a <code>queue.Queue</code>, which is thread-safe. The safest design is for each worker to return its result and let the main thread combine them.</p>`, code: R`
import threading
from queue import Queue

counter = 0
lock = threading.Lock()

def work():
    global counter
    for _ in range(100_000):
        with lock:                 # remove the lock and the total can come out wrong
            counter += 1

threads = [threading.Thread(target=work) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print(counter)

q = Queue()
def producer():
    for i in range(3):
        q.put(f"doc{i}")
    q.put(None)                    # sentinel: no more items
def consumer():
    while (item := q.get()) is not None:
        print("embedding", item)
tp, tc = threading.Thread(target=producer), threading.Thread(target=consumer)
tp.start(); tc.start(); tp.join(); tc.join()`, output: R`
400000
embedding doc0
embedding doc1
embedding doc2` },
    ],
    pitfalls: ["Using threads for pure-Python CPU work and seeing no speed-up.", "Unbounded thread pools that hammer an API into rate limits.", "Forgetting the __main__ guard with processes.", "Sharing mutable state without a lock."],
    why: [["Why does the GIL exist?", "It made CPython's reference counting and C-extension ecosystem simple and fast for single-threaded code; removing it needs atomic refcounts and careful library changes (the free-threaded build)."], ["Why do threads still help with API calls?", "A thread waiting on a socket releases the GIL, so other threads run during the wait."]],
    recall: [["Threads or processes for many HTTP calls?", "Threads (or asyncio): the work is I/O-bound."], ["Threads or processes for pure-Python number crunching?", "Processes (or vectorised/compiled code)."], ["What is a Future?", "A placeholder for a result that will be available later."], ["What prevents lost updates on shared counters?", "A Lock around the read-modify-write."], ["Thread-safe way to pass work between threads?", "queue.Queue."]],
  },
  {
    id: "asyncio", title: "asyncio: async and await",
    lead: "Run thousands of concurrent I/O operations in one thread: the model behind FastAPI, async SDKs and agent runtimes.",
    sections: [
      { t: "The event loop and coroutines", body: `<p><code>async def</code> defines a <b>coroutine function</b>; calling it returns a coroutine object that does nothing until awaited. <code>await x</code> pauses the current coroutine until <code>x</code> is ready and gives control back to the <b>event loop</b>, which runs other ready coroutines in the meantime. Everything runs in one thread; switching happens only at <code>await</code> points, so there are no surprise interleavings. <code>asyncio.run(main())</code> starts the loop.</p>`,
        diagram: D.cycle(["run coroutine A", "A hits await (I/O)", "loop runs B, C …", "A's I/O ready → resume A"], "event loop", { label: "event loop" }), caption: "Cooperative multitasking: coroutines yield control at each await.",
        syntax: R`
import asyncio

async def fetch(x):
    await asyncio.sleep(1)       # any awaitable: network, sleep, queue
    return x

async def main():
    r = await fetch(1)                              # one at a time
    rs = await asyncio.gather(fetch(1), fetch(2))   # concurrently

asyncio.run(main())`, code: R`
import asyncio, time

async def call_model(prompt, delay=0.2):
    await asyncio.sleep(delay)          # stands in for an HTTP request
    return f"<{prompt}>"

async def main():
    start = time.perf_counter()
    a = await call_model("a"); b = await call_model("b")
    print(a, b, f"sequential {time.perf_counter() - start:.1f}s")
    start = time.perf_counter()
    results = await asyncio.gather(*(call_model(f"q{i}") for i in range(50)))
    print(len(results), results[:2], f"gather {time.perf_counter() - start:.1f}s")

asyncio.run(main())`, output: R`
<a> <b> sequential 0.4s
50 ['<q0>', '<q1>'] gather 0.2s` },
      { t: "Tasks, timeouts and cancellation", body: `<p><code>asyncio.create_task(coro)</code> schedules a coroutine to run in the background and returns a <b>Task</b>. <code>asyncio.TaskGroup</code> (3.11+) runs a group of tasks and cancels the rest if one fails: structured concurrency, preferred over bare <code>gather</code>. <code>asyncio.timeout(s)</code> cancels slow work. Cancellation raises <code>CancelledError</code> inside the coroutine at its current <code>await</code>.</p>`, code: R`
import asyncio

async def step(name, delay, fail=False):
    await asyncio.sleep(delay)
    if fail:
        raise ValueError(f"{name} failed")
    return name

async def main():
    async with asyncio.TaskGroup() as tg:
        t1 = tg.create_task(step("retrieve", 0.1))
        t2 = tg.create_task(step("rerank", 0.05))
    print(t1.result(), t2.result())

    try:
        async with asyncio.timeout(0.1):
            await step("slow-llm", 1.0)
    except TimeoutError:
        print("timed out")

    try:
        async with asyncio.TaskGroup() as tg:
            tg.create_task(step("a", 0.05, fail=True))
            tg.create_task(step("b", 1.0))
    except* ValueError as eg:
        print("group failed:", [str(e) for e in eg.exceptions])

asyncio.run(main())`, output: R`
retrieve rerank
timed out
group failed: ['a failed']` },
      { t: "Limiting concurrency with a Semaphore", body: `<p>Firing 10,000 requests at once will hit rate limits and exhaust sockets. An <code>asyncio.Semaphore(n)</code> lets at most <code>n</code> coroutines into a section at once. This, plus retries with backoff, is the standard pattern for batch-processing a dataset through an LLM API.</p>`, code: R`
import asyncio, time

active = 0; peak = 0
async def call(i, sem):
    global active, peak
    async with sem:
        active += 1; peak = max(peak, active)
        await asyncio.sleep(0.05)
        active -= 1
        return i * 2

async def main():
    sem = asyncio.Semaphore(10)
    start = time.perf_counter()
    out = await asyncio.gather(*(call(i, sem) for i in range(100)))
    print(sum(out), "peak concurrency:", peak, f"{time.perf_counter() - start:.1f}s")

asyncio.run(main())`, output: R`
9900 peak concurrency: 10 0.5s` },
      { t: "Async iterators and streaming", body: `<p><code>async for</code> loops over an <b>async iterator</b>, which can await between items. An <code>async def</code> function containing <code>yield</code> is an <b>async generator</b>. Streaming LLM responses are exposed this way in async SDKs: you get each chunk as it arrives. Async context managers (<code>async with</code>) handle clients and connections.</p>`, code: R`
import asyncio

async def stream_tokens(text):
    for tok in text.split():
        await asyncio.sleep(0.01)       # tokens arrive over the network
        yield tok

async def main():
    received = []
    async for tok in stream_tokens("streaming makes apps feel fast"):
        received.append(tok)
        print(tok, end=" ", flush=True)
    print("\n", len(received), "tokens")

asyncio.run(main())

# With a real async SDK the shape is the same, for example:
# async with client.messages.stream(model=..., messages=...) as stream:
#     async for text in stream.text_stream:
#         print(text, end="")`, output: R`
streaming makes apps feel fast
 5 tokens` },
      { t: "Never block the event loop", body: `<p>The loop is a single thread: a blocking call (<code>time.sleep</code>, <code>requests.get</code>, heavy CPU work, a sync DB driver) freezes <i>every</i> coroutine. Use async libraries (<code>httpx.AsyncClient</code>, <code>asyncpg</code>, <code>aiofiles</code>), and push unavoidable blocking work to a thread with <code>asyncio.to_thread</code> (or a process pool for CPU work).</p>`, code: R`
import asyncio, time

def blocking_parse(n):
    time.sleep(0.2)                    # e.g. a sync library call
    return n

async def heartbeat():
    for _ in range(3):
        print("tick"); await asyncio.sleep(0.07)

async def main():
    result, _ = await asyncio.gather(asyncio.to_thread(blocking_parse, 7), heartbeat())
    print("parsed", result)

asyncio.run(main())`, output: R`
tick
tick
tick
parsed 7`, warn: "Calling time.sleep or requests.get directly inside async def would stop the ticks until it finished." },
    ],
    pitfalls: ["Calling a coroutine without await (it never runs; Python warns 'coroutine was never awaited').", "Blocking calls inside async code.", "Unbounded gather over huge lists; use a Semaphore or batches.", "Mixing asyncio.run inside an already running loop (Jupyter has a loop: just use await at top level)."],
    why: [["Why asyncio instead of threads for 10,000 connections?", "Coroutines cost a few KB each and switch cheaply in one thread; 10,000 OS threads would cost far more memory and scheduling overhead."], ["Why is async code easier to reason about than threads?", "Switches only happen at await, so code between awaits runs without interruption."]],
    recall: [["What does calling an async def function return?", "A coroutine object; it runs only when awaited or scheduled."], ["Run many coroutines concurrently and collect results?", "asyncio.gather or a TaskGroup."], ["Limit concurrency to N?", "asyncio.Semaphore(N)."], ["Run blocking code from async code?", "await asyncio.to_thread(fn, ...)."], ["Cancel work that takes too long?", "async with asyncio.timeout(seconds)."]],
  },
  {
    id: "performance", title: "Performance: measuring and speeding up Python",
    lead: "Measure first, then fix the right thing: algorithms, data structures, vectorisation, caching and compiled code.",
    sections: [
      { t: "Measure before optimising", body: `<p>Intuition about speed is usually wrong. Use <code>timeit</code> for small snippets, <code>cProfile</code> to find which functions take the time, and sampling profilers (<b>py-spy</b>, <b>scalene</b>) on real running programs. <code>tracemalloc</code> finds memory hogs. For GPU code use the PyTorch profiler, since GPU work is asynchronous.</p>`, code: R`
import timeit, cProfile, pstats, io

print(round(timeit.timeit("sum(range(1000))", number=10_000), 2) < 1)

def slow_tokenize(docs):
    out = []
    for d in docs:
        for w in d.split():
            out.append(w.lower())
    return out

def pipeline():
    docs = ["The Quick brown fox"] * 20_000
    toks = slow_tokenize(docs)
    return len(set(toks))

pr = cProfile.Profile(); pr.enable(); pipeline(); pr.disable()
s = io.StringIO()
pstats.Stats(pr, stream=s).sort_stats("cumulative").print_stats(3)
print("slow_tokenize" in s.getvalue())`, output: R`
True
True`, syntax: R`
python -m cProfile -s cumulative app.py      # profile a script
py-spy top --pid 12345                        # live view of a running process
python -m timeit "'-'.join(map(str, range(100)))"`, lang: "py" },
      { t: "Big-O of built-in operations", body: `<p>The biggest wins come from choosing the right data structure.</p><table class="mini-table"><thead><tr><th>Operation</th><th>list</th><th>dict / set</th><th>deque</th></tr></thead><tbody>
<tr><td>x in c</td><td>O(n)</td><td>O(1)</td><td>O(n)</td></tr><tr><td>append / add</td><td>O(1)</td><td>O(1)</td><td>O(1) both ends</td></tr>
<tr><td>insert / pop at front</td><td>O(n)</td><td>n/a</td><td>O(1)</td></tr><tr><td>index c[i]</td><td>O(1)</td><td>O(1) by key</td><td>O(n)</td></tr>
<tr><td>sort</td><td>O(n log n)</td><td>n/a</td><td>n/a</td></tr></tbody></table>`, code: R`
import timeit
ids_list = list(range(100_000)); ids_set = set(ids_list)
t_list = timeit.timeit(lambda: 99_999 in ids_list, number=200)
t_set = timeit.timeit(lambda: 99_999 in ids_set, number=200)
print(t_list > 50 * t_set)`, output: R`
True` },
      { t: "Faster pure Python: idioms that matter", body: `<p>Inside hot loops: use built-ins (<code>sum</code>, <code>max</code>, <code>sorted</code>, <code>"".join</code>), which run in C; prefer comprehensions to <code>append</code> loops; avoid repeated attribute lookups and string concatenation with <code>+=</code> in loops; cache expensive pure functions with <code>lru_cache</code>; and avoid work you don't need (generators, early exits).</p>`, code: R`
import timeit
words = ["token"] * 100_000

def concat():
    s = ""
    for w in words:
        s += w + " "
    return s

def join():
    return " ".join(words)

def loop_squares():
    out = []
    for i in range(100_000):
        out.append(i * i)
    return out

def comp_squares():
    return [i * i for i in range(100_000)]

print(timeit.timeit(join, number=20) < timeit.timeit(concat, number=20))
print(timeit.timeit(comp_squares, number=20) < timeit.timeit(loop_squares, number=20))`, output: R`
True
True` },
      { t: "Vectorisation: the biggest lever for numeric code", body: `<p>For numbers, stop looping in Python. NumPy (and pandas, Polars, PyTorch) apply one operation to whole arrays in optimised C/SIMD code: typically 10–100× faster. Learning to "think in arrays" (broadcasting, masks, reductions) is the core numeric skill; Milestone 4 covers it in depth.</p>`, code: R`
import timeit
import numpy as np

xs = list(range(1_000_000))
arr = np.arange(1_000_000)
t_py = timeit.timeit(lambda: sum(x * x for x in xs), number=5)
t_np = timeit.timeit(lambda: int((arr * arr).sum()), number=5)
print(sum(x * x for x in xs) == int((arr.astype(np.int64) ** 2).sum()))
print("numpy at least 10x faster:", t_py / t_np > 10)`, output: R`
True
numpy at least 10x faster: True` },
      { t: "When Python is still too slow", body: `<p>Options, from least to most effort: <b>Numba</b> (<code>@njit</code> compiles numeric Python functions to machine code); <b>Cython</b> (Python with C types); writing the hot part in <b>Rust</b> with <b>PyO3</b> and <b>maturin</b> (how tokenizers, Polars, pydantic-core, ruff and uv are built; see the Rust track); <b>PyPy</b>, an alternative JIT interpreter; and moving work to the GPU with PyTorch, CuPy or JAX. Also check the boring things first: caching, batching API calls, and not doing the work at all.</p>`,
        diagram: D.stack([{ t: "Better algorithm / data structure (biggest win)", c: "alt" }, { t: "Built-ins, comprehensions, caching" }, { t: "Vectorise: NumPy, Polars, PyTorch", c: "acc" }, { t: "Compile: Numba, Cython", c: "vio" }, { t: "Rust via PyO3 / GPU kernels", c: "hi" }], { label: "speed-up ladder" }), caption: "Climb only as far as you need: each step costs more effort." },
    ],
    pitfalls: ["Optimising without profiling.", "Micro-optimising Python loops that should be vectorised.", "Timing GPU code without torch.cuda.synchronize().", "Membership tests on large lists inside loops (use a set)."],
    why: [["Why are Python loops slow?", "Each iteration runs many bytecode instructions with dynamic type checks and boxed objects; C loops in NumPy work on raw typed memory."], ["Why profile instead of guessing?", "Time is usually concentrated in a few places you did not expect; optimising elsewhere changes nothing."]],
    recall: [["Tool to find which functions take the time?", "cProfile (or py-spy / scalene)."], ["Time of x in set vs x in list?", "O(1) vs O(n)."], ["Fastest way to build a long string from pieces?", "\"\".join(pieces)."], ["Biggest speed lever for numeric loops?", "Vectorise with NumPy/PyTorch."], ["How are fast Python libraries like Polars and tokenizers built?", "Rust cores exposed with PyO3."]],
  },
  {
    id: "testing", title: "Testing with pytest",
    lead: "Write tests that catch regressions in data code, prompts and model wrappers without calling paid APIs.",
    sections: [
      { t: "Why test, and what pytest gives you", body: `<p>Tests are code that checks code. They let you refactor without fear, document intended behaviour and catch regressions in CI. <b>pytest</b> is the standard tool: write functions named <code>test_*</code> in files named <code>test_*.py</code>, use plain <code>assert</code>, and pytest finds and runs them, showing exactly what differed when an assert fails.</p>`, syntax: R`
uv add --dev pytest
pytest                     # run everything
pytest tests/test_chunk.py::test_overlap -x -q   # one test, stop at first failure
pytest -k "chunk and not slow"                   # select by name`, lang: "sh" },
      { t: "Your first tests", code: R`
# src/textutils.py
def chunk(text, size, overlap=0):
    if overlap >= size:
        raise ValueError("overlap must be smaller than size")
    step = size - overlap
    return [text[i:i + size] for i in range(0, len(text), step)]

# tests/test_textutils.py
import pytest
# from textutils import chunk

def test_basic_chunking():
    assert chunk("abcdef", 2) == ["ab", "cd", "ef"]

def test_overlap():
    assert chunk("abcde", 3, overlap=1) == ["abc", "cde", "e"]

def test_bad_overlap_raises():
    with pytest.raises(ValueError, match="overlap"):
        chunk("abc", 2, overlap=2)

@pytest.mark.parametrize("text,size,expected", [
    ("", 3, []),
    ("abc", 5, ["abc"]),
    ("abcd", 2, ["ab", "cd"]),
])
def test_cases(text, size, expected):
    assert chunk(text, size) == expected`, output: R`
$ pytest -q
......                                                   [100%]
6 passed in 0.02s` },
      { t: "Fixtures: reusable setup", body: `<p>A <b>fixture</b> is a function decorated with <code>@pytest.fixture</code> that provides a value (a temporary directory, a sample dataset, a fake client). Tests ask for it by naming it as a parameter. Fixtures can clean up after <code>yield</code>, have scopes (function, module, session) and live in <code>conftest.py</code> to be shared. Built-ins include <code>tmp_path</code>, <code>monkeypatch</code> and <code>capsys</code>.</p>`, code: R`
import json, pytest

@pytest.fixture
def dataset_file(tmp_path):
    p = tmp_path / "train.jsonl"
    p.write_text("\n".join(json.dumps({"q": f"q{i}", "a": str(i)}) for i in range(3)))
    return p

def load(path):
    return [json.loads(line) for line in path.read_text().splitlines() if line]

def test_load_counts(dataset_file):
    assert len(load(dataset_file)) == 3

def test_env(monkeypatch):
    monkeypatch.setenv("MODEL", "tiny")
    import os
    assert os.environ["MODEL"] == "tiny"     # restored after the test`, output: R`
$ pytest -q
..                                                       [100%]
2 passed in 0.01s` },
      { t: "Mocking external services", body: `<p>Unit tests must not call real LLM APIs: they would be slow, flaky and cost money. Design code so the client is <b>injected</b> (a parameter or attribute typed as a Protocol), then pass a fake in tests. When you cannot, <code>unittest.mock.patch</code> or <code>monkeypatch.setattr</code> replace the function temporarily, and <code>MagicMock</code> records calls so you can assert on them.</p>`, code: R`
from unittest.mock import MagicMock

class Summarizer:
    def __init__(self, client):
        self.client = client
    def summarize(self, text):
        prompt = f"Summarize in one line:\n{text}"
        reply = self.client.complete(prompt, max_tokens=50)
        return reply.strip()

def test_summarize_uses_client():
    fake = MagicMock()
    fake.complete.return_value = "  A short summary.  "
    s = Summarizer(fake)
    assert s.summarize("long text") == "A short summary."
    fake.complete.assert_called_once()
    prompt = fake.complete.call_args.args[0]
    assert "long text" in prompt and fake.complete.call_args.kwargs["max_tokens"] == 50

test_summarize_uses_client(); print("passed")`, output: R`
passed` },
      { t: "Testing AI code: what is different", body: `<p>Model outputs are non-deterministic, so split tests into layers: <b>unit tests</b> for deterministic code (parsing, chunking, prompt building, tool dispatch) with fakes; <b>contract tests</b> that check a recorded real response still parses (VCR-style cassettes); and <b>evals</b>, a separate suite that runs a dataset through the real model and scores results with metrics or LLM judges, tracked over time rather than pass/fail. Also use <code>hypothesis</code> for property-based tests (generate many random inputs and check invariants, such as "chunks joined without overlap reproduce the text"), and measure coverage with <code>pytest-cov</code>.</p>`,
        diagram: D.stack([{ t: "Evals on real models (scored, tracked over time)", c: "hi" }, { t: "Contract tests on recorded responses", c: "vio" }, { t: "Unit tests with fakes (fast, many)", c: "acc" }].reverse(), { label: "test pyramid for AI" }), caption: "Many fast deterministic tests at the bottom, fewer slow model-dependent checks at the top." },
    ],
    pitfalls: ["Tests that hit real APIs or depend on network.", "Asserting exact LLM output text.", "Tests that depend on each other's order or shared state.", "Only testing the happy path."],
    recall: [["How does pytest find tests?", "Files test_*.py and functions test_*."], ["Check that code raises?", "with pytest.raises(ErrorType):"], ["Run one test many times with different inputs?", "@pytest.mark.parametrize."], ["Built-in fixture for a temp directory?", "tmp_path."], ["How do you avoid calling a paid API in tests?", "Inject a fake client or patch it with unittest.mock."]],
  },
  {
    id: "tooling", title: "Packaging, tooling and production-ready code",
    lead: "pyproject.toml, uv, ruff, logging, configuration and the habits that make Python projects maintainable.",
    sections: [
      { t: "pyproject.toml: one file for the project", body: `<p><code>pyproject.toml</code> is the standard project file: name, version, Python requirement, dependencies, optional dependency groups, entry-point scripts, the build backend, and tool configuration (ruff, pytest, mypy). <b>uv</b> manages it and a <code>uv.lock</code> lockfile that pins every transitive version, so every machine and CI run gets identical environments.</p>`, syntax: R`
[project]
name = "rag-kit"
version = "0.1.0"
requires-python = ">=3.12"
dependencies = ["httpx>=0.27", "pydantic>=2.8", "numpy>=2.0"]

[project.optional-dependencies]
gpu = ["torch>=2.5"]

[project.scripts]
rag = "rag_kit.cli:main"        # installs a 'rag' command

[dependency-groups]
dev = ["pytest", "ruff", "mypy"]

[build-system]
requires = ["hatchling"]
build-backend = "hatchling.build"

[tool.ruff]
line-length = 100
[tool.ruff.lint]
select = ["E", "F", "I", "B", "UP"]`, lang: "sh" },
      { t: "The modern toolchain", body: `<table class="mini-table"><thead><tr><th>Job</th><th>Tool</th></tr></thead><tbody>
<tr><td>Python versions, venvs, deps, lockfile, running</td><td>uv (uv python install, uv sync, uv run, uv add)</td></tr>
<tr><td>Lint + format (replaces flake8, isort, black)</td><td>ruff check --fix, ruff format</td></tr>
<tr><td>Type checking</td><td>mypy, pyright (and the new ty / pyrefly)</td></tr>
<tr><td>Tests</td><td>pytest (+ pytest-cov, hypothesis)</td></tr>
<tr><td>Run checks on every commit</td><td>pre-commit</td></tr>
<tr><td>Build and publish</td><td>uv build, uv publish (to PyPI)</td></tr>
<tr><td>Containers</td><td>Docker with uv sync --frozen in the image</td></tr></tbody></table>`, syntax: R`
uv init --package rag-kit && cd rag-kit
uv add httpx pydantic
uv add --dev pytest ruff mypy
uv run ruff check --fix . && uv run ruff format .
uv run mypy src && uv run pytest
uv build                      # dist/rag_kit-0.1.0-py3-none-any.whl`, lang: "sh" },
      { t: "Configuration and secrets", body: `<p>Never hard-code API keys or environment-specific values. Read them from <b>environment variables</b> (loaded from a git-ignored <code>.env</code> file in development), validate them at startup, and fail fast with a clear message. <code>pydantic-settings</code> does this with types; a small dataclass works too.</p>`, code: R`
import os
from dataclasses import dataclass

@dataclass(frozen=True)
class Settings:
    api_key: str
    model: str = "small-model"
    timeout_s: float = 30.0

    @classmethod
    def from_env(cls):
        key = os.environ.get("LLM_API_KEY")
        if not key:
            raise RuntimeError("LLM_API_KEY is not set (add it to .env or your shell)")
        return cls(api_key=key,
                   model=os.environ.get("LLM_MODEL", cls.model),
                   timeout_s=float(os.environ.get("LLM_TIMEOUT_S", cls.timeout_s)))

os.environ["LLM_API_KEY"] = "sk-test"; os.environ["LLM_TIMEOUT_S"] = "10"
s = Settings.from_env()
print(s.model, s.timeout_s, s.api_key[:3] + "***")`, output: R`
small-model 10.0 sk-***` },
      { t: "Logging properly", body: `<p>Libraries call <code>logging.getLogger(__name__)</code> and never configure handlers; applications configure logging once at startup. In services, log <b>structured</b> (JSON) lines with context such as request id, model, token counts and latency, so you can search and aggregate them. Never log secrets or full user data.</p>`, code: R`
import logging, json, sys, time

class JsonFormatter(logging.Formatter):
    def format(self, record):
        data = {"level": record.levelname, "logger": record.name, "msg": record.getMessage()}
        data.update(getattr(record, "ctx", {}))
        return json.dumps(data)

handler = logging.StreamHandler(sys.stdout)
handler.setFormatter(JsonFormatter())
logging.basicConfig(level=logging.INFO, handlers=[handler])
log = logging.getLogger("rag.api")

log.info("completion", extra={"ctx": {"model": "small", "in_tokens": 812, "out_tokens": 95, "ms": 640}})`, output: R`
{"level": "INFO", "logger": "rag.api", "msg": "completion", "model": "small", "in_tokens": 812, "out_tokens": 95, "ms": 640}` },
      { t: "A production checklist for Python services", body: `<ol><li>Pinned dependencies (lockfile) and a reproducible container image.</li><li>Settings from the environment, validated at startup; secrets in a secret manager.</li><li>Type hints plus a checker, ruff and tests in CI on every pull request.</li><li>Timeouts on every network call, retries with backoff for transient errors, bounded concurrency.</li><li>Structured logs, metrics (latency, errors, tokens, cost) and tracing.</li><li>Input validation at the edges (Pydantic), clear error responses.</li><li>Graceful shutdown: finish in-flight requests, close clients (context managers).</li><li>Health check endpoint and a documented way to run locally (<code>uv run ...</code>).</li></ol>` },
    ],
    pitfalls: ["Committing .env files or keys.", "Unpinned dependencies, so builds change silently.", "Configuring logging inside a library.", "No timeouts on HTTP calls."],
    recall: [["Which file defines a modern Python project?", "pyproject.toml."], ["What does uv.lock do?", "Pins every dependency version so environments are reproducible."], ["Tool that lints and formats?", "ruff."], ["Where should API keys come from?", "Environment variables or a secret manager, never source code."], ["How should a library get its logger?", "logging.getLogger(__name__), without configuring handlers."]],
  }
);
const s = ATLAS.subj("python-adv");
s.cheats.push(
  ["Generators+", "yield from · send() after next() · match on dicts/lists with guards · singledispatch · itemgetter"],
  ["Concurrency", "I/O-bound → threads/asyncio · CPU-bound → processes · GIL · ThreadPoolExecutor.map · Lock · Queue"],
  ["asyncio", "async def/await · asyncio.run · gather / TaskGroup · Semaphore · timeout · to_thread · async for"],
  ["Performance", "profile first (cProfile, py-spy) · set for membership · join · comprehensions · vectorise · Numba/Rust"],
  ["Testing", "pytest · assert · raises · parametrize · fixtures (tmp_path, monkeypatch) · mock clients · evals separate"],
  ["Tooling", "pyproject.toml · uv sync/add/run · uv.lock · ruff · mypy/pyright · pre-commit · env settings · JSON logs"]
);
s.projects.push(["Async batch evaluator", "Run a JSONL dataset through a (fake or real) LLM client with asyncio, a Semaphore, retries with backoff, a timeout per call, structured logs, and pytest tests using a fake client."]);
})();
