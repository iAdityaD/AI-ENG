// Practice exercises for the Python subjects (python-core, python-adv, python, python-ml).
// Each exercise runs in the browser with Pyodide: the learner's code runs first, then the tests.
(function () {
  const R = String.raw;
  const add = (key, ...exercises) => ATLAS.extend(key, { exercises });

  // ---------------------------------------------------------------- python-core
  add("python-core/start",
    {
      t: "A usage report line",
      prompt: R`<p>Write <code>report_line(model, tokens)</code> that returns a one-line usage report. Use the singular <em>token</em> when <code>tokens</code> is exactly 1.</p>
<p>Example: <code>report_line("qwen3-8b", 128)</code> returns <code>"qwen3-8b: 128 tokens"</code>, and <code>report_line("tiny", 1)</code> returns <code>"tiny: 1 token"</code>.</p>`,
      starter: R`def report_line(model, tokens):
    """Return 'model: N tokens' (or 'token' when N is 1)."""
    ...`,
      tests: R`assert report_line("qwen3-8b", 128) == "qwen3-8b: 128 tokens", "plural for 128"
assert report_line("tiny", 1) == "tiny: 1 token", "singular for exactly 1"
assert report_line("empty", 0) == "empty: 0 tokens", "0 takes the plural: '0 tokens'"
assert isinstance(report_line("a", 2), str), "return the string, do not print it"`,
      hint: "Return a value instead of printing it. An f-string plus a conditional expression for the 's' is enough.",
      solution: R`def report_line(model, tokens):
    """Return 'model: N tokens' (or 'token' when N is 1)."""
    word = "token" if tokens == 1 else "tokens"
    return f"{model}: {tokens} {word}"`,
    },
    {
      t: "Count real lines of code",
      prompt: R`<p>Write <code>count_code_lines(source)</code> that takes Python source code as one string and returns how many lines contain code. Blank lines (or lines with only spaces) and comment lines (whose first non-space character is <code>#</code>) do not count.</p>
<p>Example: <code>count_code_lines("x = 1\n\n# note\nprint(x)  # show")</code> returns <code>2</code>.</p>`,
      starter: R`def count_code_lines(source):
    """Count lines that are neither blank nor pure comments."""
    count = 0
    for line in source.splitlines():
        pass
    return count`,
      tests: R`assert count_code_lines("x = 1\n\n# note\nprint(x)  # show") == 2, "example should give 2"
assert count_code_lines("") == 0, "empty source has 0 lines of code"
assert count_code_lines("    # indented comment\n   \n\t\n") == 0, "indented comments and whitespace-only lines do not count"
assert count_code_lines("def f():\n    return 1\n") == 2, "both lines of a small function count"
assert count_code_lines("s = '#not a comment'") == 1, "a # inside a string on a code line still means the line is code"`,
      hint: "Strip each line first; then an empty result means blank and a result starting with '#' means comment.",
      solution: R`def count_code_lines(source):
    """Count lines that are neither blank nor pure comments."""
    count = 0
    for line in source.splitlines():
        stripped = line.strip()
        if stripped and not stripped.startswith("#"):
            count += 1
    return count`,
    });

  add("python-core/variables",
    {
      t: "Batches from a dataset size",
      prompt: R`<p>Write <code>batch_plan(n_examples, batch_size)</code> that returns a tuple <code>(full_batches, leftover, total_batches)</code>: how many full batches fit, how many examples are left over, and how many batches you need if the last partial batch is kept. Raise <code>ValueError</code> if <code>batch_size</code> is not positive.</p>
<p>Example: <code>batch_plan(1000, 64)</code> returns <code>(15, 40, 16)</code>.</p>`,
      starter: R`def batch_plan(n_examples, batch_size):
    """Return (full_batches, leftover, total_batches)."""
    ...`,
      tests: R`assert batch_plan(1000, 64) == (15, 40, 16), "1000 examples / 64 should be (15, 40, 16)"
assert batch_plan(1024, 64) == (16, 0, 16), "an exact fit has no partial batch"
assert batch_plan(0, 32) == (0, 0, 0), "an empty dataset needs 0 batches"
assert batch_plan(5, 10) == (0, 5, 1), "fewer examples than one batch still need 1 batch"
for bad in (0, -8):
    try:
        batch_plan(10, bad)
    except ValueError:
        pass
    else:
        raise AssertionError(f"batch_size={bad} should raise ValueError")`,
      hint: "Floor division // and the remainder % give the first two numbers. The third is one more than the first only when there is a remainder.",
      solution: R`def batch_plan(n_examples, batch_size):
    """Return (full_batches, leftover, total_batches)."""
    if batch_size <= 0:
        raise ValueError("batch_size must be positive")
    full, leftover = divmod(n_examples, batch_size)
    total = full + (1 if leftover else 0)
    return full, leftover, total`,
    },
    {
      t: "Compare floats safely",
      prompt: R`<p><code>0.1 + 0.2 == 0.3</code> is <code>False</code> because floats are binary approximations. Write <code>approx_equal(a, b, tol=1e-9)</code> that returns <code>True</code> when <code>abs(a - b) &lt;= tol * max(1.0, abs(a), abs(b))</code>, so the tolerance is absolute near zero and relative for big numbers.</p>
<p>Example: <code>approx_equal(0.1 + 0.2, 0.3)</code> returns <code>True</code>.</p>`,
      starter: R`def approx_equal(a, b, tol=1e-9):
    """True if a and b are equal up to a mixed absolute/relative tolerance."""
    return a == b`,
      tests: R`assert approx_equal(0.1 + 0.2, 0.3) is True, "0.1 + 0.2 should count as equal to 0.3"
assert approx_equal(1.0, 1.1) is False, "1.0 and 1.1 are clearly different"
assert approx_equal(1e12, 1e12 + 1) is True, "for huge numbers the tolerance is relative"
assert approx_equal(0.0, 1e-12) is True, "near zero the tolerance is absolute"
assert approx_equal(0.0, 1e-3) is False, "0.001 is not close to 0 with tol=1e-9"
assert approx_equal(1.0, 1.05, tol=0.1) is True, "a custom tol should be used"`,
      hint: "Write the formula from the prompt directly; the comparison itself already produces a bool.",
      solution: R`def approx_equal(a, b, tol=1e-9):
    """True if a and b are equal up to a mixed absolute/relative tolerance."""
    return abs(a - b) <= tol * max(1.0, abs(a), abs(b))`,
    });

  add("python-core/strings",
    {
      t: "Slugify a paper title",
      prompt: R`<p>Write <code>slugify(title)</code> that turns a title into a URL slug: lowercase, every run of characters that are not letters or digits becomes a single hyphen, and there are no hyphens at the start or end.</p>
<p>Example: <code>slugify("Attention Is All You Need!")</code> returns <code>"attention-is-all-you-need"</code>.</p>`,
      starter: R`def slugify(title):
    """Lowercase, collapse non-alphanumeric runs to '-', trim hyphens."""
    ...`,
      tests: R`assert slugify("Attention Is All You Need!") == "attention-is-all-you-need", "example title"
assert slugify("  --Hello,   World--  ") == "hello-world", "runs of spaces and punctuation collapse to one hyphen, ends are trimmed"
assert slugify("GPT-4o vs. Llama 3.1") == "gpt-4o-vs-llama-3-1", "digits are kept"
assert slugify("") == "", "empty title gives empty slug"
assert slugify("!!!") == "", "a title with no letters or digits gives an empty slug"`,
      hint: "Build a list of words: walk the characters, keep alphanumerics in the current word, and start a new word on anything else. Then join the non-empty words with '-'.",
      solution: R`def slugify(title):
    """Lowercase, collapse non-alphanumeric runs to '-', trim hyphens."""
    words, current = [], []
    for ch in title.lower():
        if ch.isalnum():
            current.append(ch)
        elif current:
            words.append("".join(current))
            current = []
    if current:
        words.append("".join(current))
    return "-".join(words)`,
    },
    {
      t: "Mask an API key for logs",
      prompt: R`<p>Never log a full secret. Write <code>mask_secret(key, keep=4)</code> that replaces every character except the last <code>keep</code> with <code>*</code>. If the key has <code>keep</code> characters or fewer, mask all of it.</p>
<p>Example: <code>mask_secret("sk-123456789")</code> returns <code>"********6789"</code>.</p>`,
      starter: R`def mask_secret(key, keep=4):
    """Show only the last keep characters of key."""
    return key`,
      tests: R`assert mask_secret("sk-123456789") == "********6789", "example key"
assert mask_secret("abcdef", keep=2) == "****ef", "keep=2 shows two characters"
assert mask_secret("abcd") == "****", "a key of exactly keep characters is fully masked"
assert mask_secret("ab") == "**", "a short key is fully masked"
assert mask_secret("") == "", "empty stays empty"
assert len(mask_secret("x" * 40)) == 40, "the masked key keeps the original length"`,
      hint: "Compute how many characters to hide, then use '*' * n plus a slice from the end. Watch the case where the key is short.",
      solution: R`def mask_secret(key, keep=4):
    """Show only the last keep characters of key."""
    if len(key) <= keep:
        return "*" * len(key)
    return "*" * (len(key) - keep) + key[-keep:]`,
    });

  add("python-core/control",
    {
      t: "When did training converge?",
      prompt: R`<p>Write <code>first_converged(losses, tol)</code> that returns the first index <code>i</code> (starting from 1) where <code>abs(losses[i] - losses[i-1]) &lt; tol</code>. Return <code>-1</code> if that never happens. Use a loop with <code>break</code> (or an early <code>return</code>).</p>
<p>Example: <code>first_converged([2.0, 1.2, 0.9, 0.85, 0.849], 0.01)</code> returns <code>4</code>.</p>`,
      starter: R`def first_converged(losses, tol):
    """Index of the first step whose change from the previous step is below tol, else -1."""
    for i in range(1, len(losses)):
        pass
    return None`,
      tests: R`assert first_converged([2.0, 1.2, 0.9, 0.85, 0.849], 0.01) == 4, "example should give 4"
assert first_converged([3.0, 2.0, 1.0], 0.5) == -1, "never converging gives -1"
assert first_converged([], 0.1) == -1, "no losses gives -1"
assert first_converged([1.0], 0.1) == -1, "a single loss has no change to measure"
assert first_converged([1.0, 1.0, 0.5], 0.1) == 1, "the first qualifying step wins"
assert first_converged([1.0, 2.0, 2.05], 0.1) == 2, "use the absolute change, increases count too"`,
      hint: "Compare each loss with the one before it; return the index as soon as the condition holds and fall through to -1 after the loop.",
      solution: R`def first_converged(losses, tol):
    """Index of the first step whose change from the previous step is below tol, else -1."""
    for i in range(1, len(losses)):
        if abs(losses[i] - losses[i - 1]) < tol:
            return i
    return -1`,
    },
    {
      t: "Route events with match",
      prompt: R`<p>Write <code>route(event)</code> using <code>match</code>/<code>case</code> on a dict event:</p>
<ul><li><code>{"type": "text", "content": s}</code> returns <code>f"text of {len(s)} chars"</code></li>
<li><code>{"type": "tool", "name": n}</code> (any extra keys allowed) returns <code>f"call {n}"</code></li>
<li><code>{"type": "error", "code": c}</code> with <code>c &gt;= 500</code> returns <code>"retry"</code>; any other error code returns <code>"fail"</code></li>
<li>anything else returns <code>"unknown"</code></li></ul>
<p>Example: <code>route({"type": "tool", "name": "search", "args": {}})</code> returns <code>"call search"</code>.</p>`,
      starter: R`def route(event):
    """Describe what to do with an event dict."""
    match event:
        case _:
            return None`,
      tests: R`assert route({"type": "text", "content": "hi"}) == "text of 2 chars", "text event"
assert route({"type": "tool", "name": "search", "args": {}}) == "call search", "tool event with extra keys"
assert route({"type": "error", "code": 503}) == "retry", "5xx errors are retried"
assert route({"type": "error", "code": 500}) == "retry", "500 is retried"
assert route({"type": "error", "code": 404}) == "fail", "4xx errors fail"
assert route({"type": "ping"}) == "unknown", "unknown type"
assert route("not a dict") == "unknown", "non-dicts are unknown"
assert route({"type": "tool"}) == "unknown", "a tool event without a name is unknown"`,
      hint: "Mapping patterns match when the listed keys exist (extra keys are fine). Capture values with names and add a guard with 'if' for the error code.",
      solution: R`def route(event):
    """Describe what to do with an event dict."""
    match event:
        case {"type": "text", "content": str(content)}:
            return f"text of {len(content)} chars"
        case {"type": "tool", "name": name}:
            return f"call {name}"
        case {"type": "error", "code": int(code)} if code >= 500:
            return "retry"
        case {"type": "error"}:
            return "fail"
        case _:
            return "unknown"`,
    });

  add("python-core/lists",
    {
      t: "Chunk a list",
      prompt: R`<p>Write <code>chunk(items, size)</code> that splits a list into consecutive sublists of length <code>size</code>; the last one may be shorter. Raise <code>ValueError</code> if <code>size &lt; 1</code>.</p>
<p>Example: <code>chunk([1, 2, 3, 4, 5], 2)</code> returns <code>[[1, 2], [3, 4], [5]]</code>.</p>`,
      starter: R`def chunk(items, size):
    """Split items into lists of at most size elements."""
    ...`,
      tests: R`assert chunk([1, 2, 3, 4, 5], 2) == [[1, 2], [3, 4], [5]], "example"
assert chunk([1, 2, 3, 4], 2) == [[1, 2], [3, 4]], "exact fit, no empty chunk at the end"
assert chunk([], 3) == [], "empty list gives no chunks"
assert chunk(["a"], 10) == [["a"]], "size larger than the list"
try:
    chunk([1], 0)
except ValueError:
    pass
else:
    raise AssertionError("size=0 should raise ValueError")`,
      hint: "range(0, len(items), size) gives the start index of each chunk; slice from there.",
      solution: R`def chunk(items, size):
    """Split items into lists of at most size elements."""
    if size < 1:
        raise ValueError("size must be at least 1")
    return [items[i:i + size] for i in range(0, len(items), size)]`,
    },
    {
      t: "Top-k runs with stable ties",
      prompt: R`<p>Write <code>top_k(runs, k)</code> where <code>runs</code> is a list of <code>(name, score)</code> tuples. Return the names of the <code>k</code> highest scores, best first. Runs with equal scores keep their original order. Do not modify <code>runs</code>.</p>
<p>Example: <code>top_k([("a", 0.7), ("b", 0.9), ("c", 0.9)], 2)</code> returns <code>["b", "c"]</code>.</p>`,
      starter: R`def top_k(runs, k):
    """Names of the k best runs, best first, ties in original order."""
    runs.sort()
    return runs[:k]`,
      tests: R`runs = [("a", 0.7), ("b", 0.9), ("c", 0.9)]
assert top_k(runs, 2) == ["b", "c"], "example: ties keep original order"
assert runs == [("a", 0.7), ("b", 0.9), ("c", 0.9)], "the input list must not be modified"
assert top_k([("x", 1), ("y", 3), ("z", 2)], 3) == ["y", "z", "x"], "full ranking"
assert top_k([("x", 1)], 5) == ["x"], "k larger than the list"
assert top_k([], 2) == [], "no runs"
assert top_k([("p", 0.5), ("q", 0.5), ("r", 0.5)], 2) == ["p", "q"], "all tied: first two in original order"`,
      hint: "sorted() returns a new list and is stable, also with reverse=True. Sort by the score with key=.",
      solution: R`def top_k(runs, k):
    """Names of the k best runs, best first, ties in original order."""
    ranked = sorted(runs, key=lambda run: run[1], reverse=True)
    return [name for name, _ in ranked[:k]]`,
    });

  add("python-core/dicts-sets",
    {
      t: "Most common words",
      prompt: R`<p>Write <code>top_words(text, n)</code> that lowercases the text, splits on whitespace, strips the punctuation <code>.,!?;:"'()</code> from both ends of each word, ignores empty words, and returns the <code>n</code> most common words as <code>(word, count)</code> tuples. Sort by count (highest first), then alphabetically for equal counts.</p>
<p>Example: <code>top_words("The cat. The dog! the END", 2)</code> returns <code>[("the", 3), ("cat", 1)]</code>.</p>`,
      starter: R`def top_words(text, n):
    """The n most frequent words as (word, count), ties broken alphabetically."""
    counts = {}
    return []`,
      tests: R`assert top_words("The cat. The dog! the END", 2) == [("the", 3), ("cat", 1)], "example"
assert top_words("b a b a c", 3) == [("a", 2), ("b", 2), ("c", 1)], "ties are sorted alphabetically"
assert top_words("", 3) == [], "empty text"
assert top_words("... !!! hi", 5) == [("hi", 1)], "pure punctuation is not a word"
assert top_words("Hello, hello? HELLO", 1) == [("hello", 3)], "case and punctuation are normalised"`,
      hint: "Count with a dict (or collections.Counter), then sort the items with key=lambda kv: (-kv[1], kv[0]).",
      solution: R`from collections import Counter

def top_words(text, n):
    """The n most frequent words as (word, count), ties broken alphabetically."""
    words = (w.strip(".,!?;:\"'()") for w in text.lower().split())
    counts = Counter(w for w in words if w)
    return sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))[:n]`,
    },
    {
      t: "Train/test leakage report",
      prompt: R`<p>Write <code>split_report(train_ids, test_ids)</code> that takes two lists of example ids (they may contain duplicates) and returns a dict:</p>
<ul><li><code>"overlap"</code>: sorted list of ids that appear in both (leakage)</li>
<li><code>"train_only"</code>: number of distinct ids only in train</li>
<li><code>"test_only"</code>: number of distinct ids only in test</li>
<li><code>"total"</code>: number of distinct ids overall</li></ul>
<p>Example: <code>split_report(["q1", "q2", "q2"], ["q2", "q3"])</code> returns <code>{"overlap": ["q2"], "train_only": 1, "test_only": 1, "total": 3}</code>.</p>`,
      starter: R`def split_report(train_ids, test_ids):
    """Summarise how two id lists overlap."""
    return {}`,
      tests: R`assert split_report(["q1", "q2", "q2"], ["q2", "q3"]) == {"overlap": ["q2"], "train_only": 1, "test_only": 1, "total": 3}, "example"
assert split_report([], []) == {"overlap": [], "train_only": 0, "test_only": 0, "total": 0}, "both empty"
r = split_report(["b", "a", "c"], ["c", "a"])
assert r["overlap"] == ["a", "c"], "overlap must be sorted"
assert (r["train_only"], r["test_only"], r["total"]) == (1, 0, 3), "counts of distinct ids"`,
      hint: "Turn both lists into sets; & is intersection, - is difference and | is union.",
      solution: R`def split_report(train_ids, test_ids):
    """Summarise how two id lists overlap."""
    train, test = set(train_ids), set(test_ids)
    return {
        "overlap": sorted(train & test),
        "train_only": len(train - test),
        "test_only": len(test - train),
        "total": len(train | test),
    }`,
    });

  add("python-core/functions",
    {
      t: "A request builder with keyword-only options",
      prompt: R`<p>Write <code>make_request(prompt, *, model="small", temperature=0.0, **extra)</code> that returns a dict with keys <code>"prompt"</code>, <code>"model"</code>, <code>"temperature"</code> plus every extra keyword argument. Options after <code>prompt</code> must be keyword-only, so <code>make_request("hi", 0.5)</code> raises <code>TypeError</code>. Raise <code>ValueError</code> if temperature is outside 0 to 2.</p>
<p>Example: <code>make_request("Hi", top_p=0.9)</code> returns <code>{"prompt": "Hi", "model": "small", "temperature": 0.0, "top_p": 0.9}</code>.</p>`,
      starter: R`def make_request(prompt, model="small", temperature=0.0):
    """Build a request payload dict."""
    ...`,
      tests: R`assert make_request("Hi", top_p=0.9) == {"prompt": "Hi", "model": "small", "temperature": 0.0, "top_p": 0.9}, "example"
assert make_request("x", model="big", temperature=1.0)["model"] == "big", "model can be overridden by keyword"
try:
    make_request("hi", 0.5)
except TypeError:
    pass
else:
    raise AssertionError("options must be keyword-only: make_request('hi', 0.5) should raise TypeError")
for bad in (-0.1, 2.5):
    try:
        make_request("hi", temperature=bad)
    except ValueError:
        pass
    else:
        raise AssertionError(f"temperature={bad} should raise ValueError")
assert make_request("hi", temperature=2)["temperature"] == 2, "2 is allowed"`,
      hint: "A bare * in the parameter list makes everything after it keyword-only; **extra collects the rest into a dict you can merge.",
      solution: R`def make_request(prompt, *, model="small", temperature=0.0, **extra):
    """Build a request payload dict."""
    if not 0 <= temperature <= 2:
        raise ValueError("temperature must be between 0 and 2")
    return {"prompt": prompt, "model": model, "temperature": temperature, **extra}`,
    },
    {
      t: "Fix the mutable default",
      prompt: R`<p>This function has the classic bug: its default list is created once and shared by every call. Rewrite <code>add_tag(tag, tags=None)</code> so it returns a <em>new</em> list with <code>tag</code> appended, never sharing state between calls and never modifying the list the caller passed in.</p>
<p>Example: <code>add_tag("a")</code> returns <code>["a"]</code>, and a second call <code>add_tag("b")</code> returns <code>["b"]</code>.</p>`,
      starter: R`def add_tag(tag, tags=[]):
    """Return a list with tag appended."""
    tags.append(tag)
    return tags`,
      tests: R`assert add_tag("a") == ["a"], "first call"
assert add_tag("b") == ["b"], "second call must not see 'a' from the first call"
mine = ["x"]
out = add_tag("y", mine)
assert out == ["x", "y"], "tag appended to a copy of the given list"
assert mine == ["x"], "the caller's list must not be modified"
assert out is not mine, "return a new list object"`,
      hint: "Use None as the default and build a fresh list inside the function, copying the caller's list when one is given.",
      solution: R`def add_tag(tag, tags=None):
    """Return a list with tag appended."""
    result = list(tags) if tags is not None else []
    result.append(tag)
    return result`,
    });

  add("python-core/scope",
    {
      t: "A counter made from a closure",
      prompt: R`<p>Write <code>make_counter(start=0)</code> that returns a function. Each call of the returned function adds 1 to a private count and returns the new value. Counters made by separate calls must be independent. Do not use a global variable.</p>
<p>Example: <code>c = make_counter()</code>, then <code>c()</code> returns <code>1</code> and <code>c()</code> returns <code>2</code>.</p>`,
      starter: R`def make_counter(start=0):
    """Return a function that counts up from start on each call."""
    count = start
    def step():
        ...
    return step`,
      tests: R`c = make_counter()
assert c() == 1, "first call returns 1"
assert c() == 2, "second call returns 2"
d = make_counter(10)
assert d() == 11, "a new counter starting at 10 returns 11"
assert c() == 3, "counters are independent"
assert callable(make_counter()), "make_counter must return a function"`,
      hint: "Assigning to count inside the inner function makes it local unless you declare it nonlocal.",
      solution: R`def make_counter(start=0):
    """Return a function that counts up from start on each call."""
    count = start
    def step():
        nonlocal count
        count += 1
        return count
    return step`,
    },
    {
      t: "Flatten nested lists with recursion",
      prompt: R`<p>Write <code>flatten(nested)</code> that takes a list which may contain other lists to any depth and returns one flat list of the non-list items in left-to-right order. Use recursion.</p>
<p>Example: <code>flatten([1, [2, [3, 4]], [], 5])</code> returns <code>[1, 2, 3, 4, 5]</code>.</p>`,
      starter: R`def flatten(nested):
    """Flatten arbitrarily nested lists."""
    out = []
    for item in nested:
        out.append(item)
    return out`,
      tests: R`assert flatten([1, [2, [3, 4]], [], 5]) == [1, 2, 3, 4, 5], "example"
assert flatten([]) == [], "empty list"
assert flatten([[[[["deep"]]]]]) == ["deep"], "deep nesting"
assert flatten(["ab", ["cd"]]) == ["ab", "cd"], "strings are items, not lists to split"
assert flatten([(1, 2), [3]]) == [(1, 2), 3], "only lists are flattened, tuples stay as items"`,
      hint: "Base case: an item that is not a list goes straight into the output. Recursive case: extend the output with flatten(item).",
      solution: R`def flatten(nested):
    """Flatten arbitrarily nested lists."""
    out = []
    for item in nested:
        if isinstance(item, list):
            out.extend(flatten(item))
        else:
            out.append(item)
    return out`,
    });

  add("python-core/modules",
    {
      t: "A command-line parser with argparse",
      prompt: R`<p>Write <code>build_parser()</code> that returns an <code>argparse.ArgumentParser</code> for a training script with these options:</p>
<ul><li><code>--model</code>: string, default <code>"small"</code></li>
<li><code>--epochs</code>: integer, default <code>3</code></li>
<li><code>--lr</code>: float, default <code>0.0003</code></li>
<li><code>--dry-run</code>: a flag, <code>False</code> unless given (read back as <code>args.dry_run</code>)</li></ul>
<p>Example: <code>build_parser().parse_args(["--epochs", "5"]).epochs</code> returns <code>5</code> (an int, not the string <code>"5"</code>).</p>`,
      starter: R`import argparse

def build_parser():
    """Return the parser for the training script."""
    parser = argparse.ArgumentParser(description="train a model")
    return parser`,
      tests: R`p = build_parser()
a = p.parse_args([])
assert (a.model, a.epochs, a.lr, a.dry_run) == ("small", 3, 0.0003, False), "defaults should be small, 3, 0.0003, False"
a = p.parse_args(["--epochs", "5", "--lr", "1e-4", "--model", "big", "--dry-run"])
assert a.epochs == 5 and isinstance(a.epochs, int), "--epochs must be converted to int"
assert abs(a.lr - 1e-4) < 1e-12 and isinstance(a.lr, float), "--lr must be converted to float"
assert a.model == "big" and a.dry_run is True, "--model and --dry-run should be read"`,
      hint: "add_argument takes type=int or type=float for conversion, and action='store_true' for a flag.",
      solution: R`import argparse

def build_parser():
    """Return the parser for the training script."""
    parser = argparse.ArgumentParser(description="train a model")
    parser.add_argument("--model", default="small")
    parser.add_argument("--epochs", type=int, default=3)
    parser.add_argument("--lr", type=float, default=0.0003)
    parser.add_argument("--dry-run", action="store_true")
    return parser`,
    },
    {
      t: "Summarise scores with the standard library",
      prompt: R`<p>Write <code>summarize(scores)</code> that returns a dict with <code>"n"</code>, <code>"mean"</code>, <code>"median"</code> and <code>"stdev"</code> (sample standard deviation) of a list of numbers, each float rounded to 3 decimals. Use the <code>statistics</code> module. With fewer than 2 scores, <code>"stdev"</code> is <code>0.0</code>. With no scores, raise <code>ValueError</code>.</p>
<p>Example: <code>summarize([84, 86, 62, 76, 92])</code> returns <code>{"n": 5, "mean": 80.0, "median": 84.0, "stdev": 11.576}</code>.</p>`,
      starter: R`import statistics

def summarize(scores):
    """n, mean, median and sample stdev of scores (rounded to 3 decimals)."""
    ...`,
      tests: R`assert summarize([84, 86, 62, 76, 92]) == {"n": 5, "mean": 80.0, "median": 84.0, "stdev": 11.576}, "example"
assert summarize([7]) == {"n": 1, "mean": 7.0, "median": 7.0, "stdev": 0.0}, "one score has stdev 0.0"
assert summarize([1, 2, 3, 4])["median"] == 2.5, "even count: median is the mean of the middle two"
try:
    summarize([])
except ValueError:
    pass
else:
    raise AssertionError("an empty list should raise ValueError")`,
      hint: "statistics.mean, statistics.median and statistics.stdev do the maths; wrap each in round(float(...), 3).",
      solution: R`import statistics

def summarize(scores):
    """n, mean, median and sample stdev of scores (rounded to 3 decimals)."""
    if not scores:
        raise ValueError("no scores")
    stdev = statistics.stdev(scores) if len(scores) >= 2 else 0.0
    return {
        "n": len(scores),
        "mean": round(float(statistics.mean(scores)), 3),
        "median": round(float(statistics.median(scores)), 3),
        "stdev": round(float(stdev), 3),
    }`,
    });

  add("python-core/files",
    {
      t: "Parse JSON Lines with good errors",
      prompt: R`<p>Write <code>parse_jsonl(text)</code> that parses JSON Lines text (one JSON object per line) into a list of dicts. Skip blank lines. If a line is not valid JSON, raise <code>ValueError</code> whose message contains <code>"line N"</code> with the 1-based line number, so a broken dataset is easy to fix.</p>
<p>Example: <code>parse_jsonl('{"q": "2+2"}\n\n{"q": "capital of France"}')</code> returns <code>[{"q": "2+2"}, {"q": "capital of France"}]</code>.</p>`,
      starter: R`import json

def parse_jsonl(text):
    """Parse JSON Lines text into a list of dicts."""
    return json.loads(text)`,
      tests: R`assert parse_jsonl('{"q": "2+2"}\n\n{"q": "capital of France"}') == [{"q": "2+2"}, {"q": "capital of France"}], "example with a blank line"
assert parse_jsonl("") == [], "empty text gives an empty list"
assert parse_jsonl('{"a": 1}\n   \n') == [{"a": 1}], "whitespace-only lines are skipped"
try:
    parse_jsonl('{"a": 1}\n{"b": 2}\n{oops}')
except ValueError as e:
    assert "line 3" in str(e), f"error message should mention line 3, got: {e}"
else:
    raise AssertionError("invalid JSON should raise ValueError")`,
      hint: "enumerate(text.splitlines(), start=1) gives line numbers; json.JSONDecodeError is a subclass of ValueError, so catch it and raise your own message.",
      solution: R`import json

def parse_jsonl(text):
    """Parse JSON Lines text into a list of dicts."""
    records = []
    for number, line in enumerate(text.splitlines(), start=1):
        if not line.strip():
            continue
        try:
            records.append(json.loads(line))
        except json.JSONDecodeError as e:
            raise ValueError(f"line {number}: {e.msg}") from e
    return records`,
    },
    {
      t: "Read a CSV with quoted commas",
      prompt: R`<p>Write <code>read_scores(csv_text)</code> that reads CSV text with a header <code>run,lr,acc</code> using the <code>csv</code> module and returns a list of dicts where <code>run</code> stays a string and <code>lr</code> and <code>acc</code> are floats. Fields may be quoted and contain commas, so <code>split(",")</code> will not work.</p>
<p>Example: for <code>'run,lr,acc\n"b, tuned",0.0003,0.86\n'</code> the result is <code>[{"run": "b, tuned", "lr": 0.0003, "acc": 0.86}]</code>.</p>`,
      starter: R`import csv, io

def read_scores(csv_text):
    """Parse run,lr,acc CSV text into dicts with float lr and acc."""
    rows = []
    for line in csv_text.splitlines()[1:]:
        run, lr, acc = line.split(",")
        rows.append({"run": run, "lr": lr, "acc": acc})
    return rows`,
      tests: R`assert read_scores('run,lr,acc\n"b, tuned",0.0003,0.86\n') == [{"run": "b, tuned", "lr": 0.0003, "acc": 0.86}], "example with a quoted comma"
rows = read_scores("run,lr,acc\na,0.001,0.5\nc,0.01,0.75\n")
assert [r["run"] for r in rows] == ["a", "c"], "two rows in order"
assert rows[1]["acc"] == 0.75 and isinstance(rows[1]["lr"], float), "numbers must be floats"
assert read_scores("run,lr,acc\n") == [], "header only gives no rows"`,
      hint: "csv.DictReader accepts any file-like object; io.StringIO(csv_text) turns a string into one.",
      solution: R`import csv, io

def read_scores(csv_text):
    """Parse run,lr,acc CSV text into dicts with float lr and acc."""
    reader = csv.DictReader(io.StringIO(csv_text))
    return [{"run": row["run"], "lr": float(row["lr"]), "acc": float(row["acc"])} for row in reader]`,
    });

  add("python-core/errors",
    {
      t: "Retry only transient failures",
      prompt: R`<p>Write <code>call_with_retry(fn, attempts=3, retry_on=(ConnectionError, TimeoutError))</code> that calls <code>fn()</code> and returns its result. If it raises one of the <code>retry_on</code> exceptions, call it again, up to <code>attempts</code> calls in total, then re-raise the last error. Any other exception must propagate immediately without retrying.</p>
<p>Example: with a function that fails twice with <code>ConnectionError</code> and then returns <code>"ok"</code>, <code>call_with_retry(fn)</code> returns <code>"ok"</code> after 3 calls.</p>`,
      starter: R`def call_with_retry(fn, attempts=3, retry_on=(ConnectionError, TimeoutError)):
    """Call fn(), retrying transient errors up to attempts calls in total."""
    return fn()`,
      tests: R`def flaky(fail_times, exc=ConnectionError):
    state = {"calls": 0}
    def fn():
        state["calls"] += 1
        if state["calls"] <= fail_times:
            raise exc("boom")
        return "ok"
    return fn, state

fn, s = flaky(2)
assert call_with_retry(fn) == "ok", "succeeds on the third call"
assert s["calls"] == 3, "should take exactly 3 calls"

fn, s = flaky(5)
try:
    call_with_retry(fn, attempts=3)
except ConnectionError:
    assert s["calls"] == 3, "gives up after 3 calls"
else:
    raise AssertionError("should re-raise ConnectionError after the last attempt")

fn, s = flaky(1, exc=ValueError)
try:
    call_with_retry(fn)
except ValueError:
    assert s["calls"] == 1, "a ValueError is not retried"
else:
    raise AssertionError("non-retryable errors must propagate")

fn, s = flaky(1, exc=TimeoutError)
assert call_with_retry(fn) == "ok" and s["calls"] == 2, "TimeoutError is retried by default"`,
      hint: "Loop over range(attempts); return inside try, catch only retry_on, and re-raise on the final attempt (a bare raise inside except re-raises).",
      solution: R`def call_with_retry(fn, attempts=3, retry_on=(ConnectionError, TimeoutError)):
    """Call fn(), retrying transient errors up to attempts calls in total."""
    for attempt in range(1, attempts + 1):
        try:
            return fn()
        except retry_on:
            if attempt == attempts:
                raise`,
    },
    {
      t: "A custom validation error",
      prompt: R`<p>Define <code>class ValidationError(ValueError)</code> whose constructor takes <code>(message, field)</code> and stores <code>field</code> as an attribute. Then write <code>validate_request(d)</code> that raises <code>ValidationError</code> with <code>field="prompt"</code> if <code>"prompt"</code> is missing or not a non-empty string, and with <code>field="max_tokens"</code> if <code>max_tokens</code> (optional) is not a positive int. Otherwise return <code>True</code>.</p>
<p>Example: <code>validate_request({"prompt": "Hi", "max_tokens": 64})</code> returns <code>True</code>.</p>`,
      starter: R`class ValidationError(Exception):
    pass

def validate_request(d):
    """Raise ValidationError for a bad request dict, else return True."""
    return True`,
      tests: R`assert validate_request({"prompt": "Hi", "max_tokens": 64}) is True, "valid request"
assert validate_request({"prompt": "Hi"}) is True, "max_tokens is optional"
assert issubclass(ValidationError, ValueError), "ValidationError must subclass ValueError"
for bad, field in [({}, "prompt"), ({"prompt": ""}, "prompt"), ({"prompt": 3}, "prompt"),
                   ({"prompt": "x", "max_tokens": 0}, "max_tokens"), ({"prompt": "x", "max_tokens": "64"}, "max_tokens")]:
    try:
        validate_request(bad)
    except ValidationError as e:
        assert e.field == field, f"{bad} should fail on field {field!r}, got {e.field!r}"
        assert str(e), "the error should carry a message"
    else:
        raise AssertionError(f"{bad} should raise ValidationError")`,
      hint: "Call super().__init__(message) in your exception so str(e) works, then set self.field. bool is a subclass of int; you may reject it explicitly.",
      solution: R`class ValidationError(ValueError):
    def __init__(self, message, field):
        super().__init__(message)
        self.field = field

def validate_request(d):
    """Raise ValidationError for a bad request dict, else return True."""
    prompt = d.get("prompt")
    if not isinstance(prompt, str) or not prompt:
        raise ValidationError("prompt must be a non-empty string", field="prompt")
    if "max_tokens" in d:
        mt = d["max_tokens"]
        if not isinstance(mt, int) or isinstance(mt, bool) or mt <= 0:
            raise ValidationError("max_tokens must be a positive int", field="max_tokens")
    return True`,
    });

  add("python-core/classes",
    {
      t: "A chat conversation class",
      prompt: R`<p>Write a class <code>Conversation</code> that stores chat messages:</p>
<ul><li><code>add(role, content)</code> appends a message; <code>role</code> must be <code>"system"</code>, <code>"user"</code> or <code>"assistant"</code>, otherwise raise <code>ValueError</code></li>
<li><code>len(conv)</code> returns the number of messages</li>
<li><code>last(role=None)</code> returns the content of the last message (of that role if given), or <code>None</code></li>
<li><code>to_messages()</code> returns a list of <code>{"role": ..., "content": ...}</code> dicts that the caller can change without affecting the conversation</li></ul>
<p>Example: after <code>c.add("user", "Hi")</code> and <code>c.add("assistant", "Hello")</code>, <code>c.last("user")</code> returns <code>"Hi"</code>.</p>`,
      starter: R`class Conversation:
    """An ordered list of chat messages."""

    def __init__(self):
        self.messages = []

    def add(self, role, content):
        pass`,
      tests: R`c = Conversation()
c.add("user", "Hi")
c.add("assistant", "Hello")
assert len(c) == 2, "two messages added"
assert c.last("user") == "Hi", "last user message"
assert c.last() == "Hello", "last message of any role"
assert c.last("system") is None, "no system message yet"
try:
    c.add("robot", "beep")
except ValueError:
    pass
else:
    raise AssertionError("an unknown role should raise ValueError")
msgs = c.to_messages()
assert msgs == [{"role": "user", "content": "Hi"}, {"role": "assistant", "content": "Hello"}], "to_messages format"
msgs[0]["content"] = "changed"
msgs.append({"role": "user", "content": "x"})
assert c.last("user") == "Hi" and len(c) == 2, "changing the returned list must not change the conversation"
assert len(Conversation()) == 0, "each instance starts empty"`,
      hint: "Store (role, content) pairs in an instance attribute, implement __len__, and build fresh dicts in to_messages.",
      solution: R`class Conversation:
    """An ordered list of chat messages."""
    ROLES = {"system", "user", "assistant"}

    def __init__(self):
        self.messages = []

    def add(self, role, content):
        if role not in self.ROLES:
            raise ValueError(f"unknown role: {role!r}")
        self.messages.append((role, content))

    def __len__(self):
        return len(self.messages)

    def last(self, role=None):
        for r, content in reversed(self.messages):
            if role is None or r == role:
                return content
        return None

    def to_messages(self):
        return [{"role": r, "content": c} for r, c in self.messages]`,
    },
    {
      t: "A validated training config dataclass",
      prompt: R`<p>Write a <code>@dataclass TrainConfig</code> with fields <code>lr: float = 3e-4</code>, <code>batch_size: int = 32</code> and <code>epochs: int = 3</code>. In <code>__post_init__</code> raise <code>ValueError</code> if any of them is not positive. Add a method <code>scaled(factor)</code> that returns a <em>new</em> config with <code>batch_size * factor</code> and <code>lr * factor</code> (the linear scaling rule), leaving the original unchanged.</p>
<p>Example: <code>TrainConfig().scaled(2)</code> returns <code>TrainConfig(lr=0.0006, batch_size=64, epochs=3)</code>.</p>`,
      starter: R`from dataclasses import dataclass, replace

class TrainConfig:
    pass`,
      tests: R`import dataclasses
cfg = TrainConfig()
assert (cfg.lr, cfg.batch_size, cfg.epochs) == (3e-4, 32, 3), "defaults"
assert dataclasses.is_dataclass(TrainConfig), "TrainConfig must be a dataclass"
big = cfg.scaled(2)
assert big.batch_size == 64 and abs(big.lr - 6e-4) < 1e-12 and big.epochs == 3, "scaled(2) doubles batch_size and lr"
assert cfg.batch_size == 32, "the original must be unchanged"
assert TrainConfig(lr=0.1, batch_size=8, epochs=1) == TrainConfig(0.1, 8, 1), "dataclasses compare by value"
for kwargs in ({"lr": 0}, {"batch_size": -1}, {"epochs": 0}):
    try:
        TrainConfig(**kwargs)
    except ValueError:
        pass
    else:
        raise AssertionError(f"TrainConfig(**{kwargs}) should raise ValueError")`,
      hint: "dataclasses.replace(self, field=new_value) builds a copy and runs __post_init__ again.",
      solution: R`from dataclasses import dataclass, replace

@dataclass
class TrainConfig:
    lr: float = 3e-4
    batch_size: int = 32
    epochs: int = 3

    def __post_init__(self):
        for name in ("lr", "batch_size", "epochs"):
            if getattr(self, name) <= 0:
                raise ValueError(f"{name} must be positive")

    def scaled(self, factor):
        return replace(self, lr=self.lr * factor, batch_size=self.batch_size * factor)`,
    });

  add("python-core/iteration",
    {
      t: "A lazy batching generator",
      prompt: R`<p>Write a generator function <code>batched(iterable, n)</code> that yields tuples of up to <code>n</code> items, reading the input lazily so it works on endless streams. The last tuple may be shorter. Raise <code>ValueError</code> if <code>n &lt; 1</code> (when iteration starts is fine).</p>
<p>Example: <code>list(batched("abcde", 2))</code> returns <code>[("a", "b"), ("c", "d"), ("e",)]</code>.</p>`,
      starter: R`def batched(iterable, n):
    """Yield tuples of up to n items from iterable, lazily."""
    items = list(iterable)
    return [tuple(items[i:i + n]) for i in range(0, len(items), n)]`,
      tests: R`import itertools, inspect
assert list(batched("abcde", 2)) == [("a", "b"), ("c", "d"), ("e",)], "example"
assert list(batched([], 3)) == [], "empty input"
assert inspect.isgeneratorfunction(batched), "batched must be a generator function (use yield)"
endless = itertools.count()
first_two = list(itertools.islice(batched(endless, 3), 2))
assert first_two == [(0, 1, 2), (3, 4, 5)], "must work lazily on an endless iterator"
try:
    list(batched([1, 2], 0))
except ValueError:
    pass
else:
    raise AssertionError("n=0 should raise ValueError")`,
      hint: "Get an iterator with iter(); itertools.islice(it, n) takes the next n items; stop when it returns nothing.",
      solution: R`from itertools import islice

def batched(iterable, n):
    """Yield tuples of up to n items from iterable, lazily."""
    if n < 1:
        raise ValueError("n must be at least 1")
    it = iter(iterable)
    while batch := tuple(islice(it, n)):
        yield batch`,
    },
    {
      t: "Moving average over a stream",
      prompt: R`<p>Write a generator <code>moving_average(stream, window)</code> that, for each number in <code>stream</code>, yields the mean of the last <code>window</code> numbers seen so far (fewer at the start). Keep only <code>window</code> values in memory.</p>
<p>Example: <code>list(moving_average([2, 4, 6, 8], 2))</code> returns <code>[2.0, 3.0, 5.0, 7.0]</code>.</p>`,
      starter: R`def moving_average(stream, window):
    """Yield the mean of the last window values for each new value."""
    yield from stream`,
      tests: R`import itertools
assert list(moving_average([2, 4, 6, 8], 2)) == [2.0, 3.0, 5.0, 7.0], "example"
assert list(moving_average([], 3)) == [], "empty stream"
assert list(moving_average([3, 3, 3], 1)) == [3.0, 3.0, 3.0], "window of 1 returns the values"
assert list(moving_average([1, 2, 3, 4], 10)) == [1.0, 1.5, 2.0, 2.5], "window larger than the stream averages everything so far"
first = list(itertools.islice(moving_average(itertools.count(), 3), 4))
assert first == [0.0, 0.5, 1.0, 2.0], "works on an endless stream"`,
      hint: "collections.deque(maxlen=window) drops the oldest value automatically; keep a running sum or call sum() on the deque.",
      solution: R`from collections import deque

def moving_average(stream, window):
    """Yield the mean of the last window values for each new value."""
    recent = deque(maxlen=window)
    for x in stream:
        recent.append(x)
        yield sum(recent) / len(recent)`,
    });

  add("python-core/practice",
    {
      t: "Build an inverted index",
      prompt: R`<p>Write <code>build_index(docs)</code> where <code>docs</code> maps a document id to its text. Tokenize each text into lowercase runs of letters and digits (anything else separates words) and return a dict mapping each word to the <code>set</code> of document ids that contain it.</p>
<p>Example: <code>build_index({"d1": "Cats purr.", "d2": "cats nap"})</code> returns <code>{"cats": {"d1", "d2"}, "purr": {"d1"}, "nap": {"d2"}}</code>.</p>`,
      starter: R`def build_index(docs):
    """Map each lowercase word to the set of doc ids containing it."""
    index = {}
    return index`,
      tests: R`assert build_index({"d1": "Cats purr.", "d2": "cats nap"}) == {"cats": {"d1", "d2"}, "purr": {"d1"}, "nap": {"d2"}}, "example"
assert build_index({}) == {}, "no documents"
idx = build_index({"a": "GPU-4090, gpu!", "b": "TPU v5e"})
assert idx["gpu"] == {"a"}, "repeated words in one doc give one id"
assert idx["4090"] == {"a"} and idx["v5e"] == {"b"}, "digits are part of words"
assert "" not in idx, "never index empty strings"`,
      hint: "re.findall(r'[a-z0-9]+', text.lower()) tokenizes; setdefault(word, set()).add(doc_id) fills the index.",
      solution: R`import re

def build_index(docs):
    """Map each lowercase word to the set of doc ids containing it."""
    index = {}
    for doc_id, text in docs.items():
        for word in re.findall(r"[a-z0-9]+", text.lower()):
            index.setdefault(word, set()).add(doc_id)
    return index`,
    },
    {
      t: "Rank documents for a query",
      prompt: R`<p>Write <code>search(docs, query, k=3)</code>. Tokenize like the previous exercise (lowercase runs of letters and digits). A document's score is the total number of times the query words occur in it. Return up to <code>k</code> document ids with a score above 0, highest score first and ties broken by id in ascending order.</p>
<p>Example: with <code>docs = {"a": "gpu gpu cpu", "b": "gpu", "c": "tpu"}</code>, <code>search(docs, "GPU cpu")</code> returns <code>["a", "b"]</code>.</p>`,
      starter: R`def search(docs, query, k=3):
    """Return up to k doc ids ranked by query term frequency."""
    return list(docs)[:k]`,
      tests: R`docs = {"a": "gpu gpu cpu", "b": "gpu", "c": "tpu"}
assert search(docs, "GPU cpu") == ["a", "b"], "example"
assert search(docs, "nothing here") == [], "no matches gives an empty list"
assert search(docs, "") == [], "an empty query gives an empty list"
tie = {"z": "llm", "m": "llm", "q": "llm llm"}
assert search(tie, "llm") == ["q", "m", "z"], "ties are sorted by id"
assert search(tie, "llm", k=1) == ["q"], "k limits the results"`,
      hint: "Turn the query into a set of words and count each document's tokens that are in that set; sort with key=lambda d: (-score, id).",
      solution: R`import re

def _tokens(text):
    return re.findall(r"[a-z0-9]+", text.lower())

def search(docs, query, k=3):
    """Return up to k doc ids ranked by query term frequency."""
    terms = set(_tokens(query))
    scores = {}
    for doc_id, text in docs.items():
        score = sum(1 for tok in _tokens(text) if tok in terms)
        if score > 0:
            scores[doc_id] = score
    ranked = sorted(scores, key=lambda d: (-scores[d], d))
    return ranked[:k]`,
    });

  // ---------------------------------------------------------------- python-adv
  add("python-adv/object-model",
    {
      t: "Update a nested config without aliasing",
      prompt: R`<p>Write <code>with_overrides(config, overrides)</code> that returns a new config dict where each key in <code>overrides</code> (a flat dict of dotted paths such as <code>"optim.lr"</code>) is set to its value. The original <code>config</code>, including every nested dict and list, must stay unchanged, and the result must share no mutable objects with it. Missing intermediate dicts are created.</p>
<p>Example: <code>with_overrides({"optim": {"lr": 0.1}}, {"optim.lr": 0.01})</code> returns <code>{"optim": {"lr": 0.01}}</code>.</p>`,
      starter: R`def with_overrides(config, overrides):
    """Return a deep-copied config with dotted-path overrides applied."""
    new = dict(config)
    for path, value in overrides.items():
        new[path] = value
    return new`,
      tests: R`base = {"optim": {"lr": 0.1, "betas": [0.9, 0.999]}, "model": "small"}
out = with_overrides(base, {"optim.lr": 0.01})
assert out == {"optim": {"lr": 0.01, "betas": [0.9, 0.999]}, "model": "small"}, "example-style override"
assert base["optim"]["lr"] == 0.1, "the original nested dict must not change"
out["optim"]["betas"].append(1.0)
assert base["optim"]["betas"] == [0.9, 0.999], "the result must not share nested lists with the original"
out2 = with_overrides(base, {"data.path": "/tmp/x", "model": "big"})
assert out2["data"] == {"path": "/tmp/x"} and out2["model"] == "big", "missing parents are created, top-level keys work"
assert "data" not in base, "the original gets no new keys"
assert with_overrides({}, {}) == {}, "nothing to do"`,
      hint: "copy.deepcopy the whole config first, then walk each dotted path with setdefault for the parents.",
      solution: R`import copy

def with_overrides(config, overrides):
    """Return a deep-copied config with dotted-path overrides applied."""
    new = copy.deepcopy(config)
    for path, value in overrides.items():
        *parents, last = path.split(".")
        node = new
        for key in parents:
            node = node.setdefault(key, {})
        node[last] = copy.deepcopy(value)
    return new`,
    },
    {
      t: "Find names bound to the same object",
      prompt: R`<p>Write <code>find_aliases(namespace)</code> where <code>namespace</code> maps variable names to objects. Return a sorted list of groups (each a sorted list of names) for every object that is referenced by two or more names. Compare identity, not equality: two equal but separate lists are not aliases.</p>
<p>Example: with <code>a = [1]; b = a; c = [1]</code>, <code>find_aliases({"a": a, "b": b, "c": c})</code> returns <code>[["a", "b"]]</code>.</p>`,
      starter: R`def find_aliases(namespace):
    """Groups of names that refer to the very same object."""
    groups = {}
    for name, obj in namespace.items():
        groups.setdefault(str(obj), []).append(name)
    return [sorted(g) for g in groups.values() if len(g) > 1]`,
      tests: R`a = [1]; b = a; c = [1]
assert find_aliases({"a": a, "b": b, "c": c}) == [["a", "b"]], "example: c is equal but not the same object"
d1 = {"k": 1}; d2 = {"k": 1}
assert find_aliases({"x": d1, "y": d2}) == [], "equal dicts that are separate objects are not aliases"
s = [0]; t = [0]
ns = {"t2": t, "s1": s, "t1": t, "s2": s, "s3": s}
assert find_aliases(ns) == [["s1", "s2", "s3"], ["t1", "t2"]], "groups and names inside groups are sorted"
assert find_aliases({}) == [], "empty namespace"`,
      hint: "id(obj) is unique for live objects, so it makes a perfect grouping key.",
      solution: R`def find_aliases(namespace):
    """Groups of names that refer to the very same object."""
    groups = {}
    for name, obj in namespace.items():
        groups.setdefault(id(obj), []).append(name)
    return sorted(sorted(g) for g in groups.values() if len(g) > 1)`,
    });

  add("python-adv/decorators",
    {
      t: "A retry decorator with arguments",
      prompt: R`<p>Write a decorator factory <code>retry(times=3, exceptions=(Exception,))</code>. The decorated function is called up to <code>times</code> times while it raises one of <code>exceptions</code>; after the last failure the exception propagates. Other exceptions propagate at once. Keep the original <code>__name__</code> and docstring with <code>functools.wraps</code>, and expose the number of calls made by the last invocation as <code>wrapper.last_attempts</code>.</p>
<p>Example: a function decorated with <code>@retry(times=3, exceptions=(ConnectionError,))</code> that fails once and then returns <code>42</code> returns <code>42</code>, with <code>last_attempts == 2</code>.</p>`,
      starter: R`import functools

def retry(times=3, exceptions=(Exception,)):
    """Decorator factory: retry the wrapped function on the given exceptions."""
    def decorator(fn):
        return fn
    return decorator`,
      tests: R`state = {"n": 0}
@retry(times=3, exceptions=(ConnectionError,))
def fetch(x):
    """Fetch something."""
    state["n"] += 1
    if state["n"] < 2:
        raise ConnectionError("flaky")
    return x * 21

assert fetch(2) == 42, "succeeds on the second try"
assert fetch.last_attempts == 2, "last_attempts should be 2"
assert fetch.__name__ == "fetch" and fetch.__doc__ == "Fetch something.", "use functools.wraps"

calls = {"n": 0}
@retry(times=4, exceptions=(TimeoutError,))
def always_times_out():
    calls["n"] += 1
    raise TimeoutError("slow")
try:
    always_times_out()
except TimeoutError:
    assert calls["n"] == 4 and always_times_out.last_attempts == 4, "should try exactly 4 times"
else:
    raise AssertionError("the last TimeoutError should propagate")

other = {"n": 0}
@retry(times=5, exceptions=(TimeoutError,))
def bad_input():
    other["n"] += 1
    raise ValueError("bad")
try:
    bad_input()
except ValueError:
    assert other["n"] == 1, "a non-listed exception is not retried"
else:
    raise AssertionError("ValueError should propagate")`,
      hint: "Three layers: retry(...) returns decorator(fn), which returns wrapper(*args, **kwargs). Set wrapper.last_attempts inside the loop before each call.",
      solution: R`import functools

def retry(times=3, exceptions=(Exception,)):
    """Decorator factory: retry the wrapped function on the given exceptions."""
    def decorator(fn):
        @functools.wraps(fn)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                wrapper.last_attempts = attempt
                try:
                    return fn(*args, **kwargs)
                except exceptions:
                    if attempt == times:
                        raise
        wrapper.last_attempts = 0
        return wrapper
    return decorator`,
    },
    {
      t: "A tool registry decorator",
      prompt: R`<p>Agent frameworks register tools with a decorator. Using the module-level dict <code>TOOLS</code>, write <code>tool(name=None)</code> so that <code>@tool()</code> registers a function under its own <code>__name__</code> and <code>@tool("web_search")</code> registers it under the given name. The decorator must return the function unchanged, and registering a name twice raises <code>ValueError</code>.</p>
<p>Example: after <code>@tool("add")</code> on <code>def plus(a, b): return a + b</code>, <code>TOOLS["add"](2, 3)</code> returns <code>5</code> and <code>plus(2, 3)</code> still works.</p>`,
      starter: R`TOOLS = {}

def tool(name=None):
    """Register the decorated function in TOOLS."""
    def decorator(fn):
        return None
    return decorator`,
      tests: R`TOOLS.clear()
@tool("add")
def plus(a, b):
    return a + b
@tool()
def shout(s):
    return s.upper()
assert TOOLS["add"](2, 3) == 5, "registered under the given name"
assert plus(2, 3) == 5, "the decorated function must still be callable"
assert TOOLS["shout"] is shout, "@tool() uses the function's own name and stores the same object"
assert set(TOOLS) == {"add", "shout"}, "exactly two tools registered"
try:
    @tool("add")
    def other(a, b):
        return a - b
except ValueError:
    assert TOOLS["add"] is plus, "the original registration is kept"
else:
    raise AssertionError("registering 'add' twice should raise ValueError")`,
      hint: "Inside decorator: pick key = name or fn.__name__, check it is not already in TOOLS, store fn, and return fn.",
      solution: R`TOOLS = {}

def tool(name=None):
    """Register the decorated function in TOOLS."""
    def decorator(fn):
        key = name or fn.__name__
        if key in TOOLS:
            raise ValueError(f"tool {key!r} is already registered")
        TOOLS[key] = fn
        return fn
    return decorator`,
    });

  add("python-adv/context-managers",
    {
      t: "A timer that records even on failure",
      prompt: R`<p>Using <code>@contextlib.contextmanager</code>, write <code>timed(store, key)</code> that measures how long the <code>with</code> block takes with <code>time.perf_counter()</code> and saves the seconds in <code>store[key]</code>. It must record the time even when the block raises, and it must not swallow the exception.</p>
<p>Example: after <code>with timed(t, "load"): sum(range(1000))</code>, <code>t["load"]</code> is a small non-negative float.</p>`,
      starter: R`import contextlib, time

@contextlib.contextmanager
def timed(store, key):
    """Record the duration of the with-block in store[key]."""
    yield`,
      tests: R`t = {}
with timed(t, "load"):
    sum(range(1000))
assert isinstance(t.get("load"), float) and t["load"] >= 0, "a float duration is recorded"
try:
    with timed(t, "boom"):
        raise KeyError("x")
except KeyError:
    pass
else:
    raise AssertionError("the exception must propagate out of the with-block")
assert "boom" in t, "the duration is recorded even when the block raises"
with timed(t, "load"):
    pass
assert len(t) == 2, "the same key is overwritten, not duplicated"`,
      hint: "Put the yield inside try and the recording inside finally.",
      solution: R`import contextlib, time

@contextlib.contextmanager
def timed(store, key):
    """Record the duration of the with-block in store[key]."""
    start = time.perf_counter()
    try:
        yield
    finally:
        store[key] = time.perf_counter() - start`,
    },
    {
      t: "Temporarily override an attribute",
      prompt: R`<p>Write a class-based context manager <code>override(obj, attr, value)</code> (a class named <code>override</code> with <code>__enter__</code> and <code>__exit__</code>) that sets <code>obj.attr = value</code> on entry and restores the old value on exit, even if the block raises. If the attribute did not exist before, delete it on exit. <code>__enter__</code> returns <code>obj</code>, and exceptions are not suppressed.</p>
<p>Example: with <code>cfg.temperature == 0.7</code>, inside <code>with override(cfg, "temperature", 0.0):</code> it is <code>0.0</code>, and afterwards it is <code>0.7</code> again.</p>`,
      starter: R`class override:
    """Set obj.attr = value inside a with-block, then restore it."""

    def __init__(self, obj, attr, value):
        self.obj, self.attr, self.value = obj, attr, value

    def __enter__(self):
        setattr(self.obj, self.attr, self.value)
        return self.obj

    def __exit__(self, exc_type, exc, tb):
        return True`,
      tests: R`class Cfg:
    pass
cfg = Cfg()
cfg.temperature = 0.7
with override(cfg, "temperature", 0.0) as c:
    assert c is cfg, "__enter__ returns the object"
    assert cfg.temperature == 0.0, "value is overridden inside the block"
assert cfg.temperature == 0.7, "value is restored afterwards"
try:
    with override(cfg, "temperature", 1.5):
        raise RuntimeError("fail")
except RuntimeError:
    pass
else:
    raise AssertionError("exceptions must not be suppressed")
assert cfg.temperature == 0.7, "value is restored after an exception"
with override(cfg, "seed", 42):
    assert cfg.seed == 42, "a new attribute can be set"
assert not hasattr(cfg, "seed"), "an attribute that did not exist is deleted on exit"`,
      hint: "Remember in __enter__ whether the attribute existed (hasattr) and its old value; __exit__ returning a falsy value lets exceptions propagate.",
      solution: R`class override:
    """Set obj.attr = value inside a with-block, then restore it."""
    _missing = object()

    def __init__(self, obj, attr, value):
        self.obj, self.attr, self.value = obj, attr, value

    def __enter__(self):
        self.old = getattr(self.obj, self.attr, self._missing)
        setattr(self.obj, self.attr, self.value)
        return self.obj

    def __exit__(self, exc_type, exc, tb):
        if self.old is self._missing:
            delattr(self.obj, self.attr)
        else:
            setattr(self.obj, self.attr, self.old)
        return False`,
    });

  add("python-adv/typing",
    {
      t: "Runtime type checks for untrusted JSON",
      prompt: R`<p>Type hints are not checked at run time, so libraries like Pydantic validate data. Write a tiny version: <code>check_types(data, schema)</code> where <code>schema</code> maps field names to types (<code>str</code>, <code>int</code>, <code>float</code>, <code>bool</code>, <code>list</code>, <code>dict</code>). Return a list of error strings, in schema order:</p>
<ul><li><code>"missing: name"</code> when a field is absent</li>
<li><code>"name: expected int, got str"</code> when the type is wrong</li></ul>
<p>Rules: <code>bool</code> is not accepted as <code>int</code> or <code>float</code>, and an <code>int</code> is accepted where <code>float</code> is expected. Extra fields are ignored.</p>
<p>Example: <code>check_types({"name": "a", "age": "3"}, {"name": str, "age": int})</code> returns <code>["age: expected int, got str"]</code>.</p>`,
      starter: R`def check_types(data: dict, schema: dict[str, type]) -> list[str]:
    """Return a list of type errors for data against schema."""
    return []`,
      tests: R`assert check_types({"name": "a", "age": "3"}, {"name": str, "age": int}) == ["age: expected int, got str"], "example"
assert check_types({"name": "a"}, {"name": str, "age": int}) == ["missing: age"], "missing field"
assert check_types({"ok": True}, {"ok": int}) == ["ok: expected int, got bool"], "bool is not an int here"
assert check_types({"score": 3}, {"score": float}) == [], "an int is fine where a float is expected"
assert check_types({"score": True}, {"score": float}) == ["score: expected float, got bool"], "bool is not a float either"
assert check_types({"tags": ["x"], "meta": {}, "extra": 1}, {"tags": list, "meta": dict}) == [], "extra fields are ignored"
assert check_types({}, {"a": str, "b": list}) == ["missing: a", "missing: b"], "errors follow schema order"`,
      hint: "Handle bool first: if the value is a bool and the expected type is not bool, it is an error. type(value).__name__ gives 'str', 'int' and so on.",
      solution: R`def check_types(data: dict, schema: dict[str, type]) -> list[str]:
    """Return a list of type errors for data against schema."""
    errors: list[str] = []
    for field, expected in schema.items():
        if field not in data:
            errors.append(f"missing: {field}")
            continue
        value = data[field]
        if isinstance(value, bool) and expected is not bool:
            ok = False
        elif expected is float:
            ok = isinstance(value, (int, float))
        else:
            ok = isinstance(value, expected)
        if not ok:
            errors.append(f"{field}: expected {expected.__name__}, got {type(value).__name__}")
    return errors`,
    },
    {
      t: "A Protocol for embedders",
      prompt: R`<p>Define a <code>@runtime_checkable</code> <code>Protocol</code> called <code>Embedder</code> with one method <code>embed(self, texts: list[str]) -> list[list[float]]</code>. Then write <code>embed_all(embedder: Embedder, texts: list[str], batch_size: int = 2) -> list[list[float]]</code> that calls <code>embedder.embed</code> on batches of at most <code>batch_size</code> texts and returns all vectors in order.</p>
<p>Example: with an embedder whose <code>embed</code> returns <code>[[float(len(t))] for t in texts]</code>, <code>embed_all(e, ["a", "bb", "ccc"])</code> returns <code>[[1.0], [2.0], [3.0]]</code> using two calls.</p>`,
      starter: R`from typing import Protocol, runtime_checkable

class Embedder:
    pass

def embed_all(embedder, texts, batch_size=2):
    """Embed texts in batches and return the vectors in order."""
    return embedder.embed(texts)`,
      tests: R`class LenEmbedder:  # does not inherit from Embedder: structural typing
    def __init__(self):
        self.calls = []
    def embed(self, texts):
        self.calls.append(list(texts))
        return [[float(len(t))] for t in texts]

e = LenEmbedder()
assert isinstance(e, Embedder), "any object with an embed method should satisfy the Protocol"
assert not isinstance(object(), Embedder), "an object without embed should not"
assert embed_all(e, ["a", "bb", "ccc"]) == [[1.0], [2.0], [3.0]], "example"
assert e.calls == [["a", "bb"], ["ccc"]], "texts must be sent in batches of 2"
e2 = LenEmbedder()
assert embed_all(e2, [], batch_size=4) == [] and e2.calls == [], "no texts means no calls"
e3 = LenEmbedder()
embed_all(e3, list("abcde"), batch_size=5)
assert len(e3.calls) == 1, "one call when everything fits in one batch"`,
      hint: "A Protocol class lists the method with a ... body; @runtime_checkable makes isinstance check that the method exists.",
      solution: R`from typing import Protocol, runtime_checkable

@runtime_checkable
class Embedder(Protocol):
    def embed(self, texts: list[str]) -> list[list[float]]: ...

def embed_all(embedder: Embedder, texts: list[str], batch_size: int = 2) -> list[list[float]]:
    """Embed texts in batches and return the vectors in order."""
    vectors: list[list[float]] = []
    for i in range(0, len(texts), batch_size):
        vectors.extend(embedder.embed(texts[i:i + batch_size]))
    return vectors`,
    });

  add("python-adv/oop-advanced",
    {
      t: "A validating descriptor",
      prompt: R`<p>Write a descriptor class <code>Positive</code> that stores a number per instance and raises <code>ValueError</code> when you assign a value that is not a positive int or float (bools are rejected). Use <code>__set_name__</code> to learn the attribute name, and include that name in the error message. Then write a class <code>Hyper</code> with <code>lr = Positive()</code> and <code>batch_size = Positive()</code> and an <code>__init__(self, lr, batch_size)</code> that assigns both.</p>
<p>Example: <code>Hyper(0.001, 32).lr</code> returns <code>0.001</code>, and <code>Hyper(-1, 32)</code> raises <code>ValueError</code> mentioning <code>lr</code>.</p>`,
      starter: R`class Positive:
    """Descriptor that only accepts positive numbers."""

class Hyper:
    def __init__(self, lr, batch_size):
        self.lr = lr
        self.batch_size = batch_size`,
      tests: R`h = Hyper(0.001, 32)
assert h.lr == 0.001 and h.batch_size == 32, "values are stored"
h2 = Hyper(0.1, 8)
assert h.lr == 0.001, "each instance keeps its own value"
try:
    Hyper(-1, 32)
except ValueError as e:
    assert "lr" in str(e), "the message should name the attribute"
else:
    raise AssertionError("negative lr should raise ValueError")
for bad in (0, True, "3"):
    try:
        h.batch_size = bad
    except ValueError as e:
        assert "batch_size" in str(e), "message names batch_size"
    else:
        raise AssertionError(f"batch_size={bad!r} should raise ValueError")
assert h.batch_size == 32, "a rejected assignment leaves the old value"
assert isinstance(Hyper.__dict__["lr"], Positive), "lr must be a Positive descriptor on the class"`,
      hint: "__set_name__(self, owner, name) receives the attribute name; store values in instance.__dict__ under a private key in __set__, read them in __get__.",
      solution: R`class Positive:
    """Descriptor that only accepts positive numbers."""

    def __set_name__(self, owner, name):
        self.name = name
        self.key = "_" + name

    def __get__(self, instance, owner=None):
        if instance is None:
            return self
        return instance.__dict__[self.key]

    def __set__(self, instance, value):
        if isinstance(value, bool) or not isinstance(value, (int, float)) or value <= 0:
            raise ValueError(f"{self.name} must be a positive number, got {value!r}")
        instance.__dict__[self.key] = value

class Hyper:
    lr = Positive()
    batch_size = Positive()

    def __init__(self, lr, batch_size):
        self.lr = lr
        self.batch_size = batch_size`,
    },
    {
      t: "A Vector that feels built in",
      prompt: R`<p>Write a class <code>Vector</code> built from any number of numbers: <code>Vector(1, 2)</code>. Implement the data model so that:</p>
<ul><li><code>v + w</code> adds element-wise (raise <code>ValueError</code> on different lengths)</li>
<li><code>v * 2</code> and <code>2 * v</code> scale it</li>
<li><code>v == w</code> compares components, <code>len(v)</code> and <code>list(v)</code> work</li>
<li><code>abs(v)</code> is the Euclidean length and <code>repr(v)</code> is <code>"Vector(1, 2)"</code></li></ul>
<p>Example: <code>Vector(1, 2) + Vector(3, 4)</code> equals <code>Vector(4, 6)</code>, and <code>abs(Vector(3, 4))</code> is <code>5.0</code>.</p>`,
      starter: R`class Vector:
    def __init__(self, *components):
        self.components = components`,
      tests: R`v, w = Vector(1, 2), Vector(3, 4)
assert v + w == Vector(4, 6), "element-wise addition"
assert v * 2 == Vector(2, 4) and 2 * v == Vector(2, 4), "scaling from both sides (__rmul__)"
assert abs(w) == 5.0, "Euclidean length"
assert len(Vector(1, 2, 3)) == 3 and list(v) == [1, 2], "len and iteration"
assert repr(v) == "Vector(1, 2)", f"repr should be 'Vector(1, 2)', got {v!r}"
assert v != w and Vector(1, 2) == Vector(1, 2), "equality compares components"
assert (v == "not a vector") is False, "comparing with another type is just False"
try:
    v + Vector(1, 2, 3)
except ValueError:
    pass
else:
    raise AssertionError("adding vectors of different lengths should raise ValueError")`,
      hint: "Return NotImplemented from __eq__ for other types; __rmul__ can simply call __mul__; math.hypot(*components) gives the length.",
      solution: R`import math

class Vector:
    def __init__(self, *components):
        self.components = tuple(components)

    def __repr__(self):
        return f"Vector({', '.join(repr(c) for c in self.components)})"

    def __len__(self):
        return len(self.components)

    def __iter__(self):
        return iter(self.components)

    def __eq__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        return self.components == other.components

    def __add__(self, other):
        if not isinstance(other, Vector):
            return NotImplemented
        if len(self) != len(other):
            raise ValueError("vectors must have the same length")
        return Vector(*(a + b for a, b in zip(self, other)))

    def __mul__(self, k):
        if not isinstance(k, (int, float)):
            return NotImplemented
        return Vector(*(a * k for a in self))

    __rmul__ = __mul__

    def __abs__(self):
        return math.hypot(*self.components)`,
    });

  add("python-adv/generators-adv",
    {
      t: "Walk nested JSON with yield from",
      prompt: R`<p>Write a generator <code>walk(obj, path="")</code> that yields <code>(path, value)</code> for every leaf (anything that is not a dict or list) in nested JSON-like data. Dict keys are joined with dots and list indexes are written in brackets. Delegate to recursive calls with <code>yield from</code>.</p>
<p>Example: <code>list(walk({"a": 1, "b": [2, {"c": 3}]}))</code> returns <code>[("a", 1), ("b[0]", 2), ("b[1].c", 3)]</code>.</p>`,
      starter: R`def walk(obj, path=""):
    """Yield (path, leaf_value) pairs from nested dicts and lists."""
    yield (path, obj)`,
      tests: R`import inspect
assert list(walk({"a": 1, "b": [2, {"c": 3}]})) == [("a", 1), ("b[0]", 2), ("b[1].c", 3)], "example"
assert list(walk(5)) == [("", 5)], "a bare leaf has the empty path"
assert list(walk({"x": {"y": {"z": None}}})) == [("x.y.z", None)], "deep dicts"
assert list(walk([[1], [2, 3]])) == [("[0][0]", 1), ("[1][0]", 2), ("[1][1]", 3)], "nested lists"
assert list(walk({"empty": {}, "none": []})) == [], "empty containers have no leaves"
assert inspect.isgeneratorfunction(walk), "walk must be a generator function"`,
      hint: "For a dict key k, the child path is k if path is empty, else path + '.' + k. For a list index i, it is path + f'[{i}]'.",
      solution: R`def walk(obj, path=""):
    """Yield (path, leaf_value) pairs from nested dicts and lists."""
    if isinstance(obj, dict):
        for key, value in obj.items():
            yield from walk(value, f"{path}.{key}" if path else str(key))
    elif isinstance(obj, list):
        for i, value in enumerate(obj):
            yield from walk(value, f"{path}[{i}]")
    else:
        yield path, obj`,
    },
    {
      t: "A running average with send()",
      prompt: R`<p>Write a generator <code>averager()</code> used as a coroutine: after priming it with <code>next()</code>, each <code>send(x)</code> returns the average of all values sent so far. Sending <code>None</code> resets it and returns <code>None</code>.</p>
<p>Example: <code>avg = averager(); next(avg)</code>, then <code>avg.send(10)</code> returns <code>10.0</code> and <code>avg.send(20)</code> returns <code>15.0</code>.</p>`,
      starter: R`def averager():
    """Coroutine: send numbers, receive the running average."""
    total = 0
    while True:
        x = yield
        total += x`,
      tests: R`avg = averager()
assert next(avg) is None, "priming yields None"
assert avg.send(10) == 10.0, "first value"
assert avg.send(20) == 15.0, "average of 10 and 20"
assert avg.send(0) == 10.0, "average of 10, 20, 0"
assert avg.send(None) is None, "None resets"
assert avg.send(4) == 4.0, "after a reset the average starts again"
other = averager(); next(other)
assert other.send(1) == 1.0, "separate coroutines are independent"`,
      hint: "The value of the yield expression is what send() delivers, and the value you yield is what send() returns: write  x = yield average.",
      solution: R`def averager():
    """Coroutine: send numbers, receive the running average."""
    total, count, average = 0.0, 0, None
    while True:
        x = yield average
        if x is None:
            total, count, average = 0.0, 0, None
        else:
            total += x
            count += 1
            average = total / count`,
    });

  add("python-adv/concurrency",
    {
      t: "Split work evenly across workers",
      prompt: R`<p>Before handing work to a process pool you split it into one chunk per worker. Write <code>split_evenly(items, n)</code> that returns exactly <code>n</code> contiguous lists whose sizes differ by at most 1, larger chunks first. Raise <code>ValueError</code> if <code>n &lt; 1</code>.</p>
<p>Example: <code>split_evenly(list(range(10)), 3)</code> returns <code>[[0, 1, 2, 3], [4, 5, 6], [7, 8, 9]]</code>.</p>`,
      starter: R`def split_evenly(items, n):
    """Split items into n contiguous chunks whose sizes differ by at most 1."""
    size = len(items) // n
    return [items[i:i + size] for i in range(0, len(items), size)]`,
      tests: R`assert split_evenly(list(range(10)), 3) == [[0, 1, 2, 3], [4, 5, 6], [7, 8, 9]], "example"
assert split_evenly([1, 2, 3, 4], 2) == [[1, 2], [3, 4]], "even split"
assert split_evenly([1, 2], 4) == [[1], [2], [], []], "more workers than items gives empty chunks"
assert split_evenly([], 2) == [[], []], "no items"
parts = split_evenly(list(range(101)), 7)
assert len(parts) == 7 and sum(parts, []) == list(range(101)), "all items, in order, in 7 chunks"
assert max(map(len, parts)) - min(map(len, parts)) <= 1, "sizes differ by at most 1"
try:
    split_evenly([1], 0)
except ValueError:
    pass
else:
    raise AssertionError("n=0 should raise ValueError")`,
      hint: "divmod(len(items), n) gives the base size and how many chunks get one extra item.",
      solution: R`def split_evenly(items, n):
    """Split items into n contiguous chunks whose sizes differ by at most 1."""
    if n < 1:
        raise ValueError("n must be at least 1")
    base, extra = divmod(len(items), n)
    chunks, start = [], 0
    for i in range(n):
        size = base + (1 if i < extra else 0)
        chunks.append(items[start:start + size])
        start += size
    return chunks`,
    },
    {
      t: "A counter protected by a lock",
      prompt: R`<p><code>count += 1</code> is a read, an add and a write; two threads can interleave them and lose updates. Write a class <code>SafeCounter</code> with an attribute <code>_lock = threading.Lock()</code> (created per instance), a <code>value</code> attribute starting at 0, and a method <code>increment(by=1)</code> that changes <code>value</code> <em>only while holding</em> <code>self._lock</code> and returns the new value.</p>
<p>Example: <code>c = SafeCounter(); c.increment(); c.increment(5)</code> leaves <code>c.value == 6</code>.</p>`,
      starter: R`import threading

class SafeCounter:
    def __init__(self):
        self.value = 0

    def increment(self, by=1):
        self.value += by
        return self.value`,
      tests: R`c = SafeCounter()
assert c.increment() == 1 and c.increment(5) == 6 and c.value == 6, "basic counting"
assert hasattr(c, "_lock") and hasattr(c._lock, "acquire"), "each counter needs its own _lock"
assert SafeCounter()._lock is not c._lock, "locks are per instance"

class SpyLock:
    def __init__(self, counter):
        self.counter, self.held, self.seen = counter, False, []
    def __enter__(self):
        self.held = True
        return self
    def __exit__(self, *exc):
        self.seen.append(self.counter.value)
        self.held = False
        return False
    acquire = __enter__
    def release(self):
        self.__exit__()

c2 = SafeCounter()
spy = SpyLock(c2)
c2._lock = spy
c2.increment(3)
assert spy.seen == [3], "value must change while the lock is held (use: with self._lock:)"
assert spy.held is False, "the lock must be released afterwards"`,
      hint: "with self._lock: acquires the lock and always releases it, even if the body raises.",
      solution: R`import threading

class SafeCounter:
    def __init__(self):
        self.value = 0
        self._lock = threading.Lock()

    def increment(self, by=1):
        with self._lock:
            self.value += by
            return self.value`,
    });

  add("python-adv/asyncio",
    {
      t: "An async retry with backoff",
      prompt: R`<p>Write <code>async def retry_async(make_call, attempts=3, base_delay=0.1, sleep=None)</code>. It awaits <code>make_call()</code> and returns the result. On an exception it awaits <code>sleep(delay)</code> with delays <code>base_delay</code>, <code>2 * base_delay</code>, <code>4 * base_delay</code> ... and tries again, up to <code>attempts</code> calls in total, then re-raises the last exception. Use the injected <code>sleep</code> (default <code>asyncio.sleep</code>) so tests can run without waiting.</p>
<p>Example: if <code>make_call</code> fails twice and then returns <code>"ok"</code>, the result is <code>"ok"</code> and <code>sleep</code> was awaited with <code>0.1</code> and <code>0.2</code>.</p>`,
      starter: R`import asyncio

async def retry_async(make_call, attempts=3, base_delay=0.1, sleep=None):
    """Await make_call(), retrying with exponential backoff."""
    ...`,
      tests: R`def drive(coro):
    # run a coroutine that never truly suspends, without an event loop
    try:
        coro.send(None)
    except StopIteration as stop:
        return stop.value
    raise AssertionError("the coroutine suspended: only await make_call() and the sleep you were given")

delays = []
async def fake_sleep(d):
    delays.append(round(d, 6))

def flaky(n_fail):
    state = {"calls": 0}
    async def call():
        state["calls"] += 1
        if state["calls"] <= n_fail:
            raise ConnectionError("try again")
        return "ok"
    return call, state

call, st = flaky(2)
assert drive(retry_async(call, sleep=fake_sleep)) == "ok", "succeeds on the third attempt"
assert delays == [0.1, 0.2], f"backoff delays should be [0.1, 0.2], got {delays}"
delays.clear()
call, st = flaky(10)
try:
    drive(retry_async(call, attempts=4, base_delay=1, sleep=fake_sleep))
except ConnectionError:
    assert st["calls"] == 4 and delays == [1, 2, 4], "4 attempts and 3 sleeps"
else:
    raise AssertionError("the last error should be re-raised")
delays.clear()
call, st = flaky(0)
assert drive(retry_async(call, sleep=fake_sleep)) == "ok" and delays == [], "no sleep when the first call works"`,
      hint: "Choose sleep = sleep or asyncio.sleep at the top. Do not sleep after the final failed attempt.",
      solution: R`import asyncio

async def retry_async(make_call, attempts=3, base_delay=0.1, sleep=None):
    """Await make_call(), retrying with exponential backoff."""
    sleep = sleep or asyncio.sleep
    for attempt in range(attempts):
        try:
            return await make_call()
        except Exception:
            if attempt == attempts - 1:
                raise
            await sleep(base_delay * 2 ** attempt)`,
    },
    {
      t: "Consume a token stream",
      prompt: R`<p>Streaming APIs return an async iterator of text chunks. Write <code>async def collect(stream, max_chars=None)</code> that reads chunks with <code>async for</code>, joins them into one string and returns it. If <code>max_chars</code> is given, stop reading as soon as the text reaches that length and return exactly the first <code>max_chars</code> characters (do not pull more chunks than needed).</p>
<p>Example: for a stream yielding <code>"Hel"</code>, <code>"lo "</code>, <code>"world"</code>, <code>await collect(stream)</code> returns <code>"Hello world"</code> and <code>await collect(stream, max_chars=4)</code> returns <code>"Hell"</code>.</p>`,
      starter: R`async def collect(stream, max_chars=None):
    """Join chunks from an async iterator, optionally stopping early."""
    return ""`,
      tests: R`def drive(coro):
    try:
        coro.send(None)
    except StopIteration as stop:
        return stop.value
    raise AssertionError("the coroutine suspended unexpectedly")

pulled = []
async def chunks(parts):
    for p in parts:
        pulled.append(p)
        yield p

assert drive(collect(chunks(["Hel", "lo ", "world"]))) == "Hello world", "join every chunk"
pulled.clear()
assert drive(collect(chunks(["Hel", "lo ", "world"]), max_chars=4)) == "Hell", "truncate to max_chars"
assert pulled == ["Hel", "lo "], f"stop pulling once enough text arrived, pulled {pulled}"
assert drive(collect(chunks([]))) == "", "an empty stream gives an empty string"
assert drive(collect(chunks(["abc"]), max_chars=10)) == "abc", "max_chars larger than the text"`,
      hint: "Append to a list inside async for; keep a running length and break once it reaches max_chars.",
      solution: R`async def collect(stream, max_chars=None):
    """Join chunks from an async iterator, optionally stopping early."""
    parts, length = [], 0
    async for chunk in stream:
        parts.append(chunk)
        length += len(chunk)
        if max_chars is not None and length >= max_chars:
            break
    text = "".join(parts)
    return text if max_chars is None else text[:max_chars]`,
    });

  add("python-adv/performance",
    {
      t: "Order-preserving dedupe in O(n)",
      prompt: R`<p>The starter removes duplicates with <code>if x not in result</code>, which scans a list each time: O(n&sup2;). Rewrite <code>dedupe(items)</code> to run in O(n) while keeping the first occurrence of each item in its original order. Items are hashable.</p>
<p>Example: <code>dedupe(["b", "a", "b", "c", "a"])</code> returns <code>["b", "a", "c"]</code>.</p>`,
      starter: R`def dedupe(items):
    """Remove duplicates, keep first occurrences in order."""
    result = []
    for x in items:
        if x not in result:
            result.append(x)
    return sorted(result)`,
      tests: R`import time
assert dedupe(["b", "a", "b", "c", "a"]) == ["b", "a", "c"], "example: first occurrences in order"
assert dedupe([]) == [], "empty"
assert dedupe([1, 1, 1]) == [1], "all the same"
assert dedupe([3, 2, 1]) == [3, 2, 1], "already unique, order kept"
big = list(range(30000)) * 2
start = time.perf_counter()
out = dedupe(big)
elapsed = time.perf_counter() - start
assert out == list(range(30000)), "big input"
assert elapsed < 1.0, f"took {elapsed:.2f}s: use a set (or dict) for O(1) membership tests"`,
      hint: "Membership in a set is O(1). dict.fromkeys(items) also keeps insertion order.",
      solution: R`def dedupe(items):
    """Remove duplicates, keep first occurrences in order."""
    return list(dict.fromkeys(items))`,
    },
    {
      t: "Top-k frequent items with a heap",
      prompt: R`<p>Write <code>top_k_frequent(items, k)</code> that returns the <code>k</code> most frequent items as a list, most frequent first, with ties broken by the item's natural order (smallest first). Use <code>collections.Counter</code> and <code>heapq.nsmallest</code> or <code>nlargest</code> instead of sorting everything.</p>
<p>Example: <code>top_k_frequent(["b", "a", "b", "c", "a", "b"], 2)</code> returns <code>["b", "a"]</code>.</p>`,
      starter: R`def top_k_frequent(items, k):
    """The k most frequent items, ties broken by natural order."""
    return list(set(items))[:k]`,
      tests: R`assert top_k_frequent(["b", "a", "b", "c", "a", "b"], 2) == ["b", "a"], "example"
assert top_k_frequent(["x", "y", "z"], 2) == ["x", "y"], "all tied: smallest first"
assert top_k_frequent([], 3) == [], "empty input"
assert top_k_frequent([5, 5, 1, 1, 9], 5) == [1, 5, 9], "k larger than the number of distinct items"
assert top_k_frequent([3, 1, 3, 2, 2, 3], 1) == [3], "k=1"`,
      hint: "heapq.nsmallest(k, counts.items(), key=lambda kv: (-kv[1], kv[0])) ranks by highest count, then smallest item.",
      solution: R`import heapq
from collections import Counter

def top_k_frequent(items, k):
    """The k most frequent items, ties broken by natural order."""
    counts = Counter(items)
    best = heapq.nsmallest(k, counts.items(), key=lambda kv: (-kv[1], kv[0]))
    return [item for item, _ in best]`,
    });

  add("python-adv/testing",
    {
      t: "Normalise answers for exact-match evals",
      prompt: R`<p>Exact-match metrics compare normalised strings. Write <code>normalize_answer(s)</code> that lowercases, removes punctuation (<code>string.punctuation</code>), removes the articles <code>a</code>, <code>an</code> and <code>the</code> as whole words, and collapses whitespace to single spaces with no leading or trailing space. Then write <code>exact_match(prediction, gold)</code> returning <code>True</code> when the normalised strings are equal.</p>
<p>Example: <code>normalize_answer("The  Eiffel Tower!")</code> returns <code>"eiffel tower"</code>.</p>`,
      starter: R`import string

def normalize_answer(s):
    """Lowercase, strip punctuation and articles, collapse whitespace."""
    return s.lower()

def exact_match(prediction, gold):
    return prediction == gold`,
      tests: R`assert normalize_answer("The  Eiffel Tower!") == "eiffel tower", "example"
assert normalize_answer("  An apple, a day.  ") == "apple day", "articles and punctuation removed"
assert normalize_answer("Theory of the mind") == "theory of mind", "'the' inside 'Theory' is not an article"
assert normalize_answer("") == "", "empty string"
assert exact_match("Paris.", "paris") is True, "punctuation and case do not matter"
assert exact_match("the answer is 42", "42") is False, "different answers do not match"
assert exact_match("A cat", "cat") is True, "articles do not matter"`,
      hint: "str.translate with str.maketrans('', '', string.punctuation) removes punctuation; then filter the split words against a set of articles.",
      solution: R`import string

_ARTICLES = {"a", "an", "the"}
_NO_PUNCT = str.maketrans("", "", string.punctuation)

def normalize_answer(s):
    """Lowercase, strip punctuation and articles, collapse whitespace."""
    words = s.lower().translate(_NO_PUNCT).split()
    return " ".join(w for w in words if w not in _ARTICLES)

def exact_match(prediction, gold):
    return normalize_answer(prediction) == normalize_answer(gold)`,
    },
    {
      t: "A fake LLM client for tests",
      prompt: R`<p>Tests must not call paid APIs. Write a class <code>FakeLLM(responses)</code> that returns canned responses in order from <code>complete(prompt, **kwargs)</code>, records every call as a dict <code>{"prompt": prompt, **kwargs}</code> in <code>self.calls</code>, and raises <code>RuntimeError("no more responses")</code> when it runs out.</p>
<p>Example: <code>llm = FakeLLM(["hi"]); llm.complete("Say hi", temperature=0)</code> returns <code>"hi"</code> and <code>llm.calls == [{"prompt": "Say hi", "temperature": 0}]</code>.</p>`,
      starter: R`class FakeLLM:
    """A test double for an LLM client."""

    def __init__(self, responses):
        self.responses = responses

    def complete(self, prompt, **kwargs):
        return self.responses[0]`,
      tests: R`llm = FakeLLM(["hi"])
assert llm.complete("Say hi", temperature=0) == "hi", "first canned response"
assert llm.calls == [{"prompt": "Say hi", "temperature": 0}], "calls are recorded with kwargs"
try:
    llm.complete("again")
except RuntimeError as e:
    assert "no more responses" in str(e), "explain why it failed"
else:
    raise AssertionError("running out of responses should raise RuntimeError")

def summarize(client, text):  # code under test
    return client.complete(f"Summarize: {text}", max_tokens=50).strip()

fake = FakeLLM(["  short  ", "second"])
assert summarize(fake, "long text") == "short", "the code under test gets the canned answer"
assert fake.calls[0]["prompt"] == "Summarize: long text" and fake.calls[0]["max_tokens"] == 50, "we can assert on what was sent"
original = ["a", "b"]
f2 = FakeLLM(original)
f2.complete("x")
assert original == ["a", "b"], "do not consume the caller's list"`,
      hint: "Keep an iterator over a copy of the responses and catch StopIteration to raise RuntimeError.",
      solution: R`class FakeLLM:
    """A test double for an LLM client."""

    def __init__(self, responses):
        self._responses = iter(list(responses))
        self.calls = []

    def complete(self, prompt, **kwargs):
        self.calls.append({"prompt": prompt, **kwargs})
        try:
            return next(self._responses)
        except StopIteration:
            raise RuntimeError("no more responses") from None`,
    });

  add("python-adv/tooling",
    {
      t: "Typed settings from environment variables",
      prompt: R`<p>Write <code>load_settings(env)</code> that reads configuration from a dict of environment variables (strings) and returns a dict:</p>
<ul><li><code>"api_key"</code> from <code>API_KEY</code>: required; raise <code>RuntimeError</code> whose message contains <code>API_KEY</code> if missing or empty</li>
<li><code>"model"</code> from <code>MODEL</code>, default <code>"small"</code></li>
<li><code>"max_tokens"</code> from <code>MAX_TOKENS</code> as an int, default <code>512</code></li>
<li><code>"debug"</code> from <code>DEBUG</code>: <code>True</code> for <code>"1"</code>, <code>"true"</code>, <code>"yes"</code> (any case), else <code>False</code></li></ul>
<p>Example: <code>load_settings({"API_KEY": "k", "DEBUG": "True"})</code> returns <code>{"api_key": "k", "model": "small", "max_tokens": 512, "debug": True}</code>.</p>`,
      starter: R`def load_settings(env):
    """Build typed settings from a dict of environment variables."""
    return dict(env)`,
      tests: R`assert load_settings({"API_KEY": "k", "DEBUG": "True"}) == {"api_key": "k", "model": "small", "max_tokens": 512, "debug": True}, "example"
s = load_settings({"API_KEY": "k", "MODEL": "big", "MAX_TOKENS": "1024", "DEBUG": "0"})
assert s["model"] == "big" and s["max_tokens"] == 1024 and s["debug"] is False, "values are read and converted"
assert load_settings({"API_KEY": "k", "DEBUG": "YES"})["debug"] is True, "case-insensitive"
for env in ({}, {"API_KEY": ""}):
    try:
        load_settings(env)
    except RuntimeError as e:
        assert "API_KEY" in str(e), "the message should name the missing variable"
    else:
        raise AssertionError(f"{env} should raise RuntimeError")`,
      hint: "env.get(name, default) handles defaults; int() converts; compare DEBUG.lower() against a set of true words.",
      solution: R`def load_settings(env):
    """Build typed settings from a dict of environment variables."""
    api_key = env.get("API_KEY")
    if not api_key:
        raise RuntimeError("API_KEY is not set")
    return {
        "api_key": api_key,
        "model": env.get("MODEL", "small"),
        "max_tokens": int(env.get("MAX_TOKENS", "512")),
        "debug": env.get("DEBUG", "").lower() in {"1", "true", "yes"},
    }`,
    },
    {
      t: "A JSON log formatter",
      prompt: R`<p>Structured logs are easy to search. Write <code>class JsonFormatter(logging.Formatter)</code> whose <code>format(record)</code> returns a JSON string with keys <code>"level"</code> (the level name), <code>"logger"</code> (the logger name) and <code>"message"</code> (the formatted message, with <code>%</code> arguments applied), plus <code>"request_id"</code> only when the record has that attribute (passed via <code>extra=</code>).</p>
<p>Example: <code>logger.info("served %d tokens", 12, extra={"request_id": "r1"})</code> produces <code>{"level": "INFO", "logger": "api", "message": "served 12 tokens", "request_id": "r1"}</code>.</p>`,
      starter: R`import json, logging

class JsonFormatter(logging.Formatter):
    pass`,
      tests: R`import io, json, logging
stream = io.StringIO()
handler = logging.StreamHandler(stream)
handler.setFormatter(JsonFormatter())
log = logging.getLogger("api")
log.handlers[:] = [handler]
log.setLevel(logging.INFO)
log.propagate = False
log.info("served %d tokens", 12, extra={"request_id": "r1"})
log.warning("slow")
lines = stream.getvalue().splitlines()
assert len(lines) == 2, "one line per record"
first, second = json.loads(lines[0]), json.loads(lines[1])
assert first == {"level": "INFO", "logger": "api", "message": "served 12 tokens", "request_id": "r1"}, f"got {first}"
assert second == {"level": "WARNING", "logger": "api", "message": "slow"}, "no request_id key when none was given"`,
      hint: "record.getMessage() applies the % arguments; getattr(record, 'request_id', None) checks for the extra field.",
      solution: R`import json, logging

class JsonFormatter(logging.Formatter):
    def format(self, record):
        payload = {
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        request_id = getattr(record, "request_id", None)
        if request_id is not None:
            payload["request_id"] = request_id
        return json.dumps(payload)`,
    });

  // ---------------------------------------------------------------- python (Python for AI)
  add("python/setup",
    {
      t: "Check a version against a requirement",
      prompt: R`<p>Dependency resolvers compare versions as numbers, not strings (<code>"2.10" &gt; "2.9"</code>). Write <code>satisfies(version, spec)</code> where <code>version</code> is like <code>"2.5.3"</code> and <code>spec</code> is a comma-separated list of conditions using <code>&gt;=</code>, <code>&lt;=</code>, <code>&gt;</code>, <code>&lt;</code>, <code>==</code> or <code>!=</code>. Missing version parts count as 0 (<code>"3"</code> equals <code>"3.0.0"</code>). Return <code>True</code> only if every condition holds.</p>
<p>Example: <code>satisfies("2.5.3", "&gt;=2.0,&lt;3")</code> returns <code>True</code>.</p>`,
      starter: R`def satisfies(version, spec):
    """True if version meets every comma-separated condition in spec."""
    return version >= spec`,
      tests: R`assert satisfies("2.5.3", ">=2.0,<3") is True, "example"
assert satisfies("3.0", ">=2.0,<3") is False, "3.0 is not below 3"
assert satisfies("2.10.0", ">2.9") is True, "compare numerically: 2.10 is newer than 2.9"
assert satisfies("3", "==3.0.0") is True, "missing parts count as zero"
assert satisfies("1.26.4", "!=1.26.4") is False, "!= excludes that exact version"
assert satisfies("0.9", "<=1") is True, "<= works"
assert satisfies("2.0", " >= 2.0 , < 2.1 ") is True, "spaces around conditions are allowed"`,
      hint: "Turn versions into tuples of ints padded to the same length. Check two-character operators before one-character ones when parsing.",
      solution: R`import operator

_OPS = {">=": operator.ge, "<=": operator.le, "==": operator.eq,
        "!=": operator.ne, ">": operator.gt, "<": operator.lt}

def _parts(v, width=4):
    nums = [int(p) for p in v.strip().split(".")]
    return tuple(nums + [0] * (width - len(nums)))

def satisfies(version, spec):
    """True if version meets every comma-separated condition in spec."""
    have = _parts(version)
    for cond in spec.split(","):
        cond = cond.strip()
        for symbol in (">=", "<=", "==", "!=", ">", "<"):
            if cond.startswith(symbol):
                if not _OPS[symbol](have, _parts(cond[len(symbol):])):
                    return False
                break
        else:
            raise ValueError(f"bad condition: {cond!r}")
    return True`,
    });

  add("python/types",
    {
      t: "A hashable cache key from nested data",
      prompt: R`<p>Dicts and lists cannot be dict keys because they are mutable (unhashable). To cache LLM calls by their request, write <code>make_key(obj)</code> that converts nested data into an equivalent hashable value: dicts become a tuple of <code>(key, value)</code> pairs sorted by key, lists and tuples become tuples, sets become frozensets, and other values stay as they are. Convert recursively.</p>
<p>Example: <code>make_key({"b": [1, 2], "a": 1})</code> returns <code>(("a", 1), ("b", (1, 2)))</code>.</p>`,
      starter: R`def make_key(obj):
    """Convert nested dicts/lists/sets into a hashable equivalent."""
    return obj`,
      tests: R`assert make_key({"b": [1, 2], "a": 1}) == (("a", 1), ("b", (1, 2))), "example"
req1 = {"model": "small", "messages": [{"role": "user", "content": "hi"}], "stop": {"\n"}}
req2 = {"stop": {"\n"}, "messages": [{"content": "hi", "role": "user"}], "model": "small"}
k1, k2 = make_key(req1), make_key(req2)
hash(k1)
assert k1 == k2 and hash(k1) == hash(k2), "same request in a different key order gives the same key"
cache = {k1: "cached answer"}
assert cache[make_key(req2)] == "cached answer", "usable as a dict key"
assert make_key(5) == 5 and make_key("s") == "s", "scalars are unchanged"
assert make_key([1, [2, {"x": 3}]]) == (1, (2, (("x", 3),))), "deep nesting"`,
      hint: "Check the type with isinstance and recurse into the children; sorted(d.items()) orders dict pairs by key.",
      solution: R`def make_key(obj):
    """Convert nested dicts/lists/sets into a hashable equivalent."""
    if isinstance(obj, dict):
        return tuple(sorted((k, make_key(v)) for k, v in obj.items()))
    if isinstance(obj, (list, tuple)):
        return tuple(make_key(x) for x in obj)
    if isinstance(obj, (set, frozenset)):
        return frozenset(make_key(x) for x in obj)
    return obj`,
    },
    {
      t: "Exact money with Decimal",
      prompt: R`<p>Summing API prices as floats drifts (<code>0.1 + 0.2</code> is <code>0.30000000000000004</code>). Write <code>total_cost(prices)</code> that takes prices as strings like <code>"0.10"</code>, adds them exactly with <code>decimal.Decimal</code>, and returns the total as a string rounded to 2 decimal places with half-up rounding.</p>
<p>Example: <code>total_cost(["0.10", "0.20"])</code> returns <code>"0.30"</code>.</p>`,
      starter: R`def total_cost(prices):
    """Exact sum of price strings, as a string with 2 decimals."""
    return str(sum(float(p) for p in prices))`,
      tests: R`assert total_cost(["0.10", "0.20"]) == "0.30", "example"
assert total_cost([]) == "0.00", "empty list costs 0.00"
assert total_cost(["0.1"] * 10) == "1.00", "ten times 0.1 is exactly 1.00"
assert total_cost(["0.005"]) == "0.01", "half-up rounding: 0.005 becomes 0.01"
assert total_cost(["1.234", "1"]) == "2.23", "rounded to 2 decimals"`,
      hint: "Build Decimal from the strings (not from floats), sum with a Decimal start value, then quantize(Decimal('0.01'), rounding=ROUND_HALF_UP).",
      solution: R`from decimal import Decimal, ROUND_HALF_UP

def total_cost(prices):
    """Exact sum of price strings, as a string with 2 decimals."""
    total = sum((Decimal(p) for p in prices), Decimal("0"))
    return str(total.quantize(Decimal("0.01"), rounding=ROUND_HALF_UP))`,
    });

  add("python/functions",
    {
      t: "A tool router with first-class functions",
      prompt: R`<p>Write <code>dispatch(call, tools)</code> where <code>tools</code> maps tool names to functions and <code>call</code> is a dict like <code>{"name": "add", "args": {"a": 2, "b": 3}}</code> (<code>"args"</code> may be missing). Call the matching function with the args as keyword arguments and return <code>{"ok": True, "result": ...}</code>. For an unknown tool return <code>{"ok": False, "error": "unknown tool: NAME"}</code>; if the function raises, return <code>{"ok": False, "error": "ExceptionType: message"}</code> so an agent can recover.</p>
<p>Example: <code>dispatch({"name": "add", "args": {"a": 2, "b": 3}}, {"add": lambda a, b: a + b})</code> returns <code>{"ok": True, "result": 5}</code>.</p>`,
      starter: R`def dispatch(call, tools):
    """Run a tool call and return an ok/result or ok/error dict."""
    return tools[call["name"]](call["args"])`,
      tests: R`tools = {"add": lambda a, b: a + b, "now": lambda: "12:00", "div": lambda a, b: a / b}
assert dispatch({"name": "add", "args": {"a": 2, "b": 3}}, tools) == {"ok": True, "result": 5}, "example"
assert dispatch({"name": "now"}, tools) == {"ok": True, "result": "12:00"}, "args may be missing"
assert dispatch({"name": "fly", "args": {}}, tools) == {"ok": False, "error": "unknown tool: fly"}, "unknown tool"
r = dispatch({"name": "div", "args": {"a": 1, "b": 0}}, tools)
assert r["ok"] is False and r["error"].startswith("ZeroDivisionError"), f"errors are returned, not raised: {r}"
r = dispatch({"name": "add", "args": {"a": 1}}, tools)
assert r["ok"] is False and r["error"].startswith("TypeError"), "bad arguments are reported too"`,
      hint: "tools.get(name) returns None for unknown names; fn(**call.get('args', {})) passes keywords; type(e).__name__ names the exception.",
      solution: R`def dispatch(call, tools):
    """Run a tool call and return an ok/result or ok/error dict."""
    name = call.get("name")
    fn = tools.get(name)
    if fn is None:
        return {"ok": False, "error": f"unknown tool: {name}"}
    try:
        return {"ok": True, "result": fn(**call.get("args", {}))}
    except Exception as e:
        return {"ok": False, "error": f"{type(e).__name__}: {e}"}`,
    },
    {
      t: "Min-max normalise scores with a comprehension",
      prompt: R`<p>Write <code>normalize_scores(scores)</code> that takes a dict of name to score and returns a new dict with every score rescaled to 0..1 via <code>(s - min) / (max - min)</code>, rounded to 4 decimals. If all scores are equal, every value is <code>0.0</code>. Use a dict comprehension.</p>
<p>Example: <code>normalize_scores({"a": 10, "b": 20, "c": 15})</code> returns <code>{"a": 0.0, "b": 1.0, "c": 0.5}</code>.</p>`,
      starter: R`def normalize_scores(scores):
    """Rescale scores to the range 0..1."""
    return scores`,
      tests: R`assert normalize_scores({"a": 10, "b": 20, "c": 15}) == {"a": 0.0, "b": 1.0, "c": 0.5}, "example"
assert normalize_scores({"x": 3, "y": 3}) == {"x": 0.0, "y": 0.0}, "all equal gives zeros, not a ZeroDivisionError"
assert normalize_scores({}) == {}, "empty dict"
s = {"p": 1, "q": 4}
normalize_scores(s)
assert s == {"p": 1, "q": 4}, "do not modify the input"
assert normalize_scores({"a": 0, "b": 3, "c": 1}) == {"a": 0.0, "b": 1.0, "c": 0.3333}, "rounded to 4 decimals"`,
      hint: "Handle the empty dict first, compute lo and hi once, and guard the case hi == lo.",
      solution: R`def normalize_scores(scores):
    """Rescale scores to the range 0..1."""
    if not scores:
        return {}
    lo, hi = min(scores.values()), max(scores.values())
    span = hi - lo
    return {k: round((v - lo) / span, 4) if span else 0.0 for k, v in scores.items()}`,
    });

  add("python/oop",
    {
      t: "A Document dataclass",
      prompt: R`<p>Write a <code>@dataclass Document</code> with fields <code>id: str</code>, <code>text: str</code> and <code>metadata: dict</code> (default: a new empty dict per instance, use <code>field(default_factory=dict)</code>). In <code>__post_init__</code> strip the text and raise <code>ValueError</code> if it is then empty. Add a read-only property <code>n_words</code> that returns the number of whitespace-separated words.</p>
<p>Example: <code>Document("d1", "  Hello vector world ").n_words</code> returns <code>3</code>, and its <code>text</code> is <code>"Hello vector world"</code>.</p>`,
      starter: R`from dataclasses import dataclass, field

@dataclass
class Document:
    id: str
    text: str
    metadata: dict = None`,
      tests: R`d = Document("d1", "  Hello vector world ")
assert d.text == "Hello vector world", "text is stripped"
assert d.n_words == 3, "three words"
a, b = Document("a", "x"), Document("b", "y")
a.metadata["source"] = "web"
assert b.metadata == {}, "each document needs its own metadata dict"
try:
    Document("e", "   ")
except ValueError:
    pass
else:
    raise AssertionError("blank text should raise ValueError")
try:
    d.n_words = 5
except AttributeError:
    pass
else:
    raise AssertionError("n_words should be a read-only property")
assert Document("z", "q", {"k": 1}).metadata == {"k": 1}, "metadata can be passed in"`,
      hint: "Mutable defaults in dataclasses must use field(default_factory=dict). A @property with no setter cannot be assigned.",
      solution: R`from dataclasses import dataclass, field

@dataclass
class Document:
    id: str
    text: str
    metadata: dict = field(default_factory=dict)

    def __post_init__(self):
        self.text = self.text.strip()
        if not self.text:
            raise ValueError("text must not be empty")

    @property
    def n_words(self):
        return len(self.text.split())`,
    },
    {
      t: "A tiny in-memory vector store",
      prompt: R`<p>Write a class <code>VectorStore</code> with <code>add(doc_id, vector)</code> (a list of floats; adding an existing id replaces it) and <code>search(query, k=3)</code> that returns up to <code>k</code> <code>(doc_id, score)</code> pairs sorted by cosine similarity, highest first, with scores rounded to 4 decimals. Zero vectors get a score of 0.0. Raise <code>ValueError</code> if a vector's length differs from the first one added. Plain Python, no NumPy.</p>
<p>Example: after <code>add("a", [1, 0])</code> and <code>add("b", [1, 1])</code>, <code>search([1, 0], k=2)</code> returns <code>[("a", 1.0), ("b", 0.7071)]</code>.</p>`,
      starter: R`class VectorStore:
    def __init__(self):
        self.vectors = {}

    def add(self, doc_id, vector):
        self.vectors[doc_id] = vector

    def search(self, query, k=3):
        return []`,
      tests: R`s = VectorStore()
s.add("a", [1, 0])
s.add("b", [1, 1])
assert s.search([1, 0], k=2) == [("a", 1.0), ("b", 0.7071)], "example"
s.add("c", [-1, 0])
assert [d for d, _ in s.search([1, 0], k=3)] == ["a", "b", "c"], "opposite vector ranks last"
assert s.search([1, 0], k=1) == [("a", 1.0)], "k limits results"
s.add("a", [0, 1])
assert s.search([0, 1], k=1) == [("a", 1.0)], "adding an existing id replaces it"
s.add("zero", [0, 0])
assert dict(s.search([1, 1], k=10))["zero"] == 0.0, "zero vectors score 0.0"
try:
    s.add("bad", [1, 2, 3])
except ValueError:
    pass
else:
    raise AssertionError("wrong dimension should raise ValueError")
assert VectorStore().search([1, 0]) == [], "empty store"`,
      hint: "cosine = dot(a, b) / (|a| * |b|); math.sqrt(sum(x*x for x in v)) is the norm. Remember the dimension of the first vector.",
      solution: R`import math

class VectorStore:
    def __init__(self):
        self.vectors = {}
        self.dim = None

    def add(self, doc_id, vector):
        if self.dim is None:
            self.dim = len(vector)
        elif len(vector) != self.dim:
            raise ValueError(f"expected {self.dim} dimensions, got {len(vector)}")
        self.vectors[doc_id] = list(vector)

    @staticmethod
    def _cosine(a, b):
        na = math.sqrt(sum(x * x for x in a))
        nb = math.sqrt(sum(x * x for x in b))
        if na == 0 or nb == 0:
            return 0.0
        return sum(x * y for x, y in zip(a, b)) / (na * nb)

    def search(self, query, k=3):
        scored = [(doc_id, round(self._cosine(query, v), 4)) for doc_id, v in self.vectors.items()]
        scored.sort(key=lambda pair: pair[1], reverse=True)
        return scored[:k]`,
    });

  add("python/iterators",
    {
      t: "Sliding windows over tokens",
      prompt: R`<p>Long documents are embedded in overlapping windows. Write a generator <code>sliding_windows(tokens, size, stride)</code> that yields lists of <code>size</code> tokens starting at 0, <code>stride</code>, <code>2 * stride</code>, ... The last window may be shorter but must not be a subset of the previous one: stop once a window reaches the end. Raise <code>ValueError</code> if <code>stride</code> or <code>size</code> is below 1.</p>
<p>Example: <code>list(sliding_windows(list("abcdefg"), 4, 2))</code> returns <code>[["a","b","c","d"], ["c","d","e","f"], ["e","f","g"]]</code>.</p>`,
      starter: R`def sliding_windows(tokens, size, stride):
    """Yield overlapping windows of tokens."""
    yield tokens`,
      tests: R`import inspect
assert list(sliding_windows(list("abcdefg"), 4, 2)) == [list("abcd"), list("cdef"), list("efg")], "example"
assert list(sliding_windows(list("abcdef"), 4, 2)) == [list("abcd"), list("cdef")], "stop when a window reaches the end"
assert list(sliding_windows(list("ab"), 5, 1)) == [list("ab")], "short input gives one window"
assert list(sliding_windows([], 3, 1)) == [], "no tokens, no windows"
assert list(sliding_windows([1, 2, 3, 4], 2, 2)) == [[1, 2], [3, 4]], "non-overlapping when stride == size"
assert inspect.isgeneratorfunction(sliding_windows), "use yield"
for bad in ((0, 1), (2, 0)):
    try:
        list(sliding_windows([1, 2], *bad))
    except ValueError:
        pass
    else:
        raise AssertionError(f"size, stride = {bad} should raise ValueError")`,
      hint: "Loop start over range(0, len(tokens), stride), yield tokens[start:start+size], and break when start + size >= len(tokens).",
      solution: R`def sliding_windows(tokens, size, stride):
    """Yield overlapping windows of tokens."""
    if size < 1 or stride < 1:
        raise ValueError("size and stride must be at least 1")
    for start in range(0, len(tokens), stride):
        yield tokens[start:start + size]
        if start + size >= len(tokens):
            break`,
    },
    {
      t: "A Timer context manager class",
      prompt: R`<p>Write a class <code>Timer</code> usable as <code>with Timer() as t: ...</code>. <code>__enter__</code> starts a clock with <code>time.perf_counter()</code> and returns the timer; <code>__exit__</code> stores the elapsed seconds in <code>t.elapsed</code> (also when the block raises) and does not suppress exceptions. Before the block finishes, <code>t.elapsed</code> is <code>None</code>.</p>
<p>Example: after <code>with Timer() as t: sum(range(10_000))</code>, <code>t.elapsed</code> is a small positive float.</p>`,
      starter: R`import time

class Timer:
    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return True`,
      tests: R`with Timer() as t:
    assert t.elapsed is None, "elapsed is None while the block runs"
    sum(range(10_000))
assert isinstance(t.elapsed, float) and t.elapsed > 0, "elapsed is a positive float"
try:
    with Timer() as t2:
        raise ValueError("x")
except ValueError:
    pass
else:
    raise AssertionError("exceptions must propagate")
assert isinstance(t2.elapsed, float), "elapsed is recorded even after an exception"`,
      hint: "Set self.elapsed = None in __enter__ (or __init__) and return False (or None) from __exit__.",
      solution: R`import time

class Timer:
    def __init__(self):
        self.elapsed = None

    def __enter__(self):
        self.elapsed = None
        self._start = time.perf_counter()
        return self

    def __exit__(self, *exc):
        self.elapsed = time.perf_counter() - self._start
        return False`,
    });

  add("python/typing",
    {
      t: "Validate an LLM's JSON answer",
      prompt: R`<p>Models often wrap JSON in prose. Write <code>parse_answer(text)</code> that takes the substring from the first <code>{</code> to the last <code>}</code>, parses it as JSON and returns a dict with <code>"answer"</code> (a non-empty string) and <code>"confidence"</code> (a number from 0 to 1, returned as a float). Raise <code>ValueError</code> for no JSON, invalid JSON, a missing field or a wrong type or range. Booleans are not numbers here.</p>
<p>Example: <code>parse_answer('Sure! {"answer": "Paris", "confidence": 0.9} Hope that helps.')</code> returns <code>{"answer": "Paris", "confidence": 0.9}</code>.</p>`,
      starter: R`import json

def parse_answer(text: str) -> dict:
    """Extract and validate {"answer": str, "confidence": float} from model output."""
    return json.loads(text)`,
      tests: R`assert parse_answer('Sure! {"answer": "Paris", "confidence": 0.9} Hope that helps.') == {"answer": "Paris", "confidence": 0.9}, "example"
r = parse_answer('{"answer": "42", "confidence": 1, "extra": true}')
assert r == {"answer": "42", "confidence": 1.0} and isinstance(r["confidence"], float), "confidence becomes a float, extra keys dropped"
bad_inputs = [
    "no json here",
    '{"answer": "x", "confidence": 0.5',
    '{"answer": "", "confidence": 0.5}',
    '{"answer": "x"}',
    '{"answer": "x", "confidence": 1.5}',
    '{"answer": "x", "confidence": "high"}',
    '{"answer": "x", "confidence": true}',
    '{"answer": 7, "confidence": 0.5}',
]
for bad in bad_inputs:
    try:
        parse_answer(bad)
    except ValueError:
        pass
    else:
        raise AssertionError(f"should raise ValueError for {bad!r}")`,
      hint: "text.find('{') and text.rfind('}') locate the object; json.JSONDecodeError is already a ValueError. Check isinstance(c, bool) before isinstance(c, (int, float)).",
      solution: R`import json

def parse_answer(text: str) -> dict:
    """Extract and validate {"answer": str, "confidence": float} from model output."""
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end < start:
        raise ValueError("no JSON object found")
    data = json.loads(text[start:end + 1])
    answer = data.get("answer")
    confidence = data.get("confidence")
    if not isinstance(answer, str) or not answer:
        raise ValueError("answer must be a non-empty string")
    if isinstance(confidence, bool) or not isinstance(confidence, (int, float)):
        raise ValueError("confidence must be a number")
    if not 0 <= confidence <= 1:
        raise ValueError("confidence must be between 0 and 1")
    return {"answer": answer, "confidence": float(confidence)}`,
    },
    {
      t: "A Pydantic model for tool calls",
      prompt: R`<p>Write a Pydantic v2 model <code>ToolCall</code> with <code>name: str</code> (at least 1 character), <code>arguments: dict[str, Any]</code> defaulting to an empty dict, and <code>id: str | None = None</code>. Add a <code>@field_validator("name")</code> that raises <code>ValueError</code> unless the name is a valid Python identifier (<code>str.isidentifier()</code>), so <code>"web search"</code> is rejected.</p>
<p>Example: <code>ToolCall.model_validate_json('{"name": "get_weather", "arguments": {"city": "Pune"}}').arguments["city"]</code> returns <code>"Pune"</code>.</p>`,
      starter: R`from typing import Any
from pydantic import BaseModel, Field, field_validator

class ToolCall(BaseModel):
    name: str`,
      tests: R`from pydantic import ValidationError
tc = ToolCall.model_validate_json('{"name": "get_weather", "arguments": {"city": "Pune"}}')
assert tc.arguments["city"] == "Pune" and tc.id is None, "example"
assert ToolCall(name="ping").arguments == {}, "arguments default to an empty dict"
a, b = ToolCall(name="x"), ToolCall(name="y")
a.arguments["k"] = 1
assert b.arguments == {}, "defaults are not shared between instances"
for bad in ('{"name": ""}', '{"name": "web search"}', '{"arguments": {}}', '{"name": "f", "arguments": [1, 2]}'):
    try:
        ToolCall.model_validate_json(bad)
    except ValidationError:
        pass
    else:
        raise AssertionError(f"{bad} should fail validation")
assert ToolCall(name="f", id="call_1").model_dump() == {"name": "f", "arguments": {}, "id": "call_1"}, "model_dump output"`,
      hint: "Field(min_length=1) constrains the string; Field(default_factory=dict) gives a fresh dict; a field_validator is a classmethod that returns the value.",
      solution: R`from typing import Any
from pydantic import BaseModel, Field, field_validator

class ToolCall(BaseModel):
    name: str = Field(min_length=1)
    arguments: dict[str, Any] = Field(default_factory=dict)
    id: str | None = None

    @field_validator("name")
    @classmethod
    def name_is_identifier(cls, v: str) -> str:
        if not v.isidentifier():
            raise ValueError("tool name must be a valid identifier")
        return v`,
    });

  add("python/io",
    {
      t: "Clean an instruction dataset",
      prompt: R`<p>Write <code>clean_records(records)</code> for a list of dicts from a JSONL file. Keep only records where both <code>"question"</code> and <code>"answer"</code> are non-empty strings after stripping, store the stripped values, drop every other key, and remove duplicates by question compared case-insensitively (keep the first). Return the cleaned list in the original order.</p>
<p>Example: <code>clean_records([{"question": " 2+2? ", "answer": "4", "src": "x"}, {"question": "2+2?", "answer": "four"}])</code> returns <code>[{"question": "2+2?", "answer": "4"}]</code>.</p>`,
      starter: R`def clean_records(records):
    """Strip, validate and dedupe question/answer records."""
    return records`,
      tests: R`assert clean_records([{"question": " 2+2? ", "answer": "4", "src": "x"}, {"question": "2+2?", "answer": "four"}]) == [{"question": "2+2?", "answer": "4"}], "example"
recs = [
    {"question": "Capital of France?", "answer": "Paris"},
    {"question": "", "answer": "empty question"},
    {"question": "No answer"},
    {"question": "CAPITAL OF FRANCE?", "answer": "Paris again"},
    {"question": "Largest planet?", "answer": "  Jupiter "},
    {"question": 5, "answer": "not a string"},
    {"question": "Blank answer", "answer": "   "},
]
out = clean_records(recs)
assert out == [{"question": "Capital of France?", "answer": "Paris"}, {"question": "Largest planet?", "answer": "Jupiter"}], f"got {out}"
assert recs[4]["answer"] == "  Jupiter ", "do not modify the input records"
assert clean_records([]) == [], "empty input"`,
      hint: "Keep a set of seen question.lower() values; isinstance(v, str) and v.strip() checks for a non-empty string.",
      solution: R`def clean_records(records):
    """Strip, validate and dedupe question/answer records."""
    seen, out = set(), []
    for rec in records:
        q, a = rec.get("question"), rec.get("answer")
        if not (isinstance(q, str) and isinstance(a, str)):
            continue
        q, a = q.strip(), a.strip()
        if not q or not a or q.lower() in seen:
            continue
        seen.add(q.lower())
        out.append({"question": q, "answer": a})
    return out`,
    },
    {
      t: "Redact emails and phone numbers",
      prompt: R`<p>Before sending user text to a third-party model, redact personal data. Write <code>redact(text)</code> that replaces email addresses with <code>[EMAIL]</code> and 10-digit phone numbers written as <code>3-3-4</code> digits (separated by a dash, a space, a dot or nothing) with <code>[PHONE]</code>. Use the <code>re</code> module. Digits that are part of a longer number must not be redacted.</p>
<p>Example: <code>redact("Mail a.b@x.io or call 555-123-4567")</code> returns <code>"Mail [EMAIL] or call [PHONE]"</code>.</p>`,
      starter: R`import re

def redact(text):
    """Replace emails with [EMAIL] and phone numbers with [PHONE]."""
    return text`,
      tests: R`assert redact("Mail a.b@x.io or call 555-123-4567") == "Mail [EMAIL] or call [PHONE]", "example"
assert redact("ping ana_99+ml@mail.example.com now") == "ping [EMAIL] now", "emails with +, _ and subdomains"
assert redact("555 123 4567 / 555.123.4567 / 5551234567") == "[PHONE] / [PHONE] / [PHONE]", "space, dot and no separator"
assert redact("order 123456789012 shipped") == "order 123456789012 shipped", "a 12-digit number is not a phone"
assert redact("nothing to hide") == "nothing to hide", "text without PII is unchanged"`,
      hint: "For emails try [\\w.+-]+@[\\w-]+(\\.[\\w-]+)+. For phones, \\b\\d{3}[-. ]?\\d{3}[-. ]?\\d{4}\\b keeps longer numbers out because of the word boundaries.",
      solution: R`import re

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
PHONE = re.compile(r"\b\d{3}[-. ]?\d{3}[-. ]?\d{4}\b")

def redact(text):
    """Replace emails with [EMAIL] and phone numbers with [PHONE]."""
    text = EMAIL.sub("[EMAIL]", text)
    return PHONE.sub("[PHONE]", text)`,
    });

  add("python/numpy",
    {
      t: "Vectorised cosine top-k retrieval",
      prompt: R`<p>Write <code>cosine_top_k(query, matrix, k)</code> with NumPy and no Python loops: <code>query</code> has shape <code>(d,)</code>, <code>matrix</code> has shape <code>(n, d)</code> (one embedding per row). Return a tuple <code>(indices, scores)</code> of the <code>k</code> rows most similar to the query by cosine similarity, best first, as NumPy arrays. Rows with zero norm get similarity 0 (no NaN).</p>
<p>Example: <code>cosine_top_k(np.array([1., 0.]), np.array([[0., 1.], [1., 1.], [2., 0.]]), 2)</code> returns indices <code>[2, 1]</code> and scores close to <code>[1.0, 0.7071]</code>.</p>`,
      starter: R`import numpy as np

def cosine_top_k(query, matrix, k):
    """Indices and scores of the k rows most similar to query."""
    scores = matrix @ query
    return np.arange(k), scores[:k]`,
      tests: R`import numpy as np
idx, sc = cosine_top_k(np.array([1., 0.]), np.array([[0., 1.], [1., 1.], [2., 0.]]), 2)
assert list(idx) == [2, 1], f"example indices should be [2, 1], got {list(idx)}"
assert np.allclose(sc, [1.0, 0.70710678]), f"example scores, got {sc}"
M = np.array([[0., 0.], [3., 4.], [-3., -4.]])
idx, sc = cosine_top_k(np.array([3., 4.]), M, 3)
assert list(idx) == [1, 0, 2] and not np.isnan(sc).any(), "zero rows score 0 and never NaN"
rng = np.random.default_rng(0)
E = rng.normal(size=(50, 8)); q = rng.normal(size=8)
ref = (E @ q) / (np.linalg.norm(E, axis=1) * np.linalg.norm(q))
idx, sc = cosine_top_k(q, E, 5)
assert list(idx) == list(np.argsort(-ref)[:5]) and np.allclose(sc, np.sort(ref)[::-1][:5]), "matches a reference on random data"`,
      hint: "Divide the dot products by the product of norms, using np.where to avoid dividing by zero; np.argsort(-scores)[:k] ranks them.",
      solution: R`import numpy as np

def cosine_top_k(query, matrix, k):
    """Indices and scores of the k rows most similar to query."""
    norms = np.linalg.norm(matrix, axis=1) * np.linalg.norm(query)
    dots = matrix @ query
    sims = np.divide(dots, norms, out=np.zeros_like(dots, dtype=float), where=norms > 0)
    order = np.argsort(-sims, kind="stable")[:k]
    return order, sims[order]`,
    },
    {
      t: "Standardise features column-wise",
      prompt: R`<p>Write <code>standardize(X)</code> that returns a new float array where each column has mean 0 and standard deviation 1 (population std, <code>ddof=0</code>), using broadcasting instead of loops. Columns with zero standard deviation become all zeros. Do not modify <code>X</code>.</p>
<p>Example: <code>standardize(np.array([[1., 10.], [3., 10.]]))</code> returns <code>[[-1., 0.], [1., 0.]]</code>.</p>`,
      starter: R`import numpy as np

def standardize(X):
    """Column-wise z-scores; constant columns become 0."""
    return (X - X.mean()) / X.std()`,
      tests: R`import numpy as np
X = np.array([[1., 10.], [3., 10.]])
Z = standardize(X)
assert np.allclose(Z, [[-1., 0.], [1., 0.]]), f"example, got {Z}"
assert np.allclose(X, [[1., 10.], [3., 10.]]), "the input must not be modified"
rng = np.random.default_rng(1)
A = rng.normal(5, 3, size=(100, 4))
Z = standardize(A)
assert np.allclose(Z.mean(axis=0), 0) and np.allclose(Z.std(axis=0), 1), "each column has mean 0 and std 1"
assert not np.isnan(standardize(np.ones((3, 2)))).any(), "constant columns must not produce NaN"
assert standardize(np.array([[1, 2], [3, 4]])).dtype.kind == "f", "integer input gives a float result"`,
      hint: "mean and std with axis=0 give one value per column; replace zero stds with 1 before dividing (the centred column is all zeros anyway).",
      solution: R`import numpy as np

def standardize(X):
    """Column-wise z-scores; constant columns become 0."""
    X = np.asarray(X, dtype=float)
    mean = X.mean(axis=0)
    std = X.std(axis=0)
    safe = np.where(std == 0, 1.0, std)
    return (X - mean) / safe`,
    });

  add("python/pandas",
    {
      t: "Summarise eval results per model",
      prompt: R`<p>An eval run produced a DataFrame with columns <code>model</code>, <code>task</code>, <code>correct</code> (0 or 1) and <code>latency_ms</code>. Write <code>summarize(df)</code> that returns a DataFrame indexed by <code>model</code> with columns <code>accuracy</code> (mean of <code>correct</code>, rounded to 3), <code>p50_ms</code> (median latency) and <code>n</code> (row count), sorted by accuracy from high to low.</p>
<p>Example: for model <code>"a"</code> with correct <code>[1, 0]</code> and latencies <code>[100, 300]</code>, its row is accuracy <code>0.5</code>, p50_ms <code>200.0</code>, n <code>2</code>.</p>`,
      starter: R`import pandas as pd

def summarize(df):
    """Per-model accuracy, median latency and count, best model first."""
    return df.groupby("model").mean()`,
      tests: R`import pandas as pd
df = pd.DataFrame({
    "model":      ["a", "a", "b", "b", "b", "c"],
    "task":       ["t1", "t2", "t1", "t2", "t3", "t1"],
    "correct":    [1, 0, 1, 1, 0, 1],
    "latency_ms": [100, 300, 50, 70, 90, 400],
})
out = summarize(df)
assert list(out.index) == ["c", "b", "a"], f"sorted by accuracy desc, got {list(out.index)}"
assert list(out.columns) == ["accuracy", "p50_ms", "n"], f"columns should be accuracy, p50_ms, n, got {list(out.columns)}"
assert out.loc["a", "accuracy"] == 0.5 and out.loc["a", "p50_ms"] == 200.0 and out.loc["a", "n"] == 2, "model a"
assert out.loc["b", "accuracy"] == 0.667 and out.loc["b", "p50_ms"] == 70.0, "model b, rounded to 3"
assert out.index.name == "model", "index named model"`,
      hint: "groupby('model').agg(accuracy=('correct', 'mean'), p50_ms=('latency_ms', 'median'), n=('correct', 'size')) uses named aggregation.",
      solution: R`import pandas as pd

def summarize(df):
    """Per-model accuracy, median latency and count, best model first."""
    out = df.groupby("model").agg(
        accuracy=("correct", "mean"),
        p50_ms=("latency_ms", "median"),
        n=("correct", "size"),
    )
    out["accuracy"] = out["accuracy"].round(3)
    return out.sort_values("accuracy", ascending=False)`,
    },
    {
      t: "Join usage with prices and catch missing models",
      prompt: R`<p>Write <code>attach_costs(usage, prices)</code>. <code>usage</code> has columns <code>model</code> and <code>tokens</code>; <code>prices</code> has <code>model</code> and <code>usd_per_mtok</code>. Return <code>usage</code> left-joined with <code>prices</code> plus a column <code>cost_usd = tokens / 1_000_000 * usd_per_mtok</code>, in the original row order. If any usage row has no price, raise <code>ValueError</code> whose message lists the missing model names (a silent NaN would hide money).</p>
<p>Example: a row with model <code>"small"</code>, 2,000,000 tokens and price 0.5 has <code>cost_usd == 1.0</code>.</p>`,
      starter: R`import pandas as pd

def attach_costs(usage, prices):
    """Left-join prices onto usage and compute cost_usd."""
    return usage.merge(prices, on="model")`,
      tests: R`import pandas as pd
usage = pd.DataFrame({"model": ["small", "big", "small"], "tokens": [2_000_000, 500_000, 1_000_000]})
prices = pd.DataFrame({"model": ["big", "small"], "usd_per_mtok": [3.0, 0.5]})
out = attach_costs(usage, prices)
assert list(out["model"]) == ["small", "big", "small"], "original row order is kept"
assert list(out["cost_usd"]) == [1.0, 1.5, 0.5], f"costs, got {list(out['cost_usd'])}"
assert "usd_per_mtok" in out.columns and len(out) == 3, "price column is attached, no rows lost"
bad = pd.DataFrame({"model": ["small", "mystery"], "tokens": [1, 2]})
try:
    attach_costs(bad, prices)
except ValueError as e:
    assert "mystery" in str(e), "the message should name the missing model"
else:
    raise AssertionError("a model with no price should raise ValueError")`,
      hint: "merge(how='left') keeps every usage row; isna() on the price column finds missing ones.",
      solution: R`import pandas as pd

def attach_costs(usage, prices):
    """Left-join prices onto usage and compute cost_usd."""
    out = usage.merge(prices, on="model", how="left")
    missing = out.loc[out["usd_per_mtok"].isna(), "model"].unique()
    if len(missing):
        raise ValueError(f"no price for: {', '.join(sorted(missing))}")
    out["cost_usd"] = out["tokens"] / 1_000_000 * out["usd_per_mtok"]
    return out`,
    });

  add("python/viz",
    {
      t: "Smooth a noisy loss curve",
      prompt: R`<p>Training dashboards plot an exponentially smoothed loss next to the raw one. Write <code>ema_smooth(values, weight=0.9)</code> that returns a list where <code>s[0] = values[0]</code> and <code>s[i] = weight * s[i-1] + (1 - weight) * values[i]</code>, each rounded to 4 decimals. Raise <code>ValueError</code> unless <code>0 &lt;= weight &lt; 1</code>.</p>
<p>Example: <code>ema_smooth([1.0, 0.0, 0.0], weight=0.5)</code> returns <code>[1.0, 0.5, 0.25]</code>.</p>`,
      starter: R`def ema_smooth(values, weight=0.9):
    """Exponential moving average used to smooth plotted curves."""
    return list(values)`,
      tests: R`assert ema_smooth([1.0, 0.0, 0.0], weight=0.5) == [1.0, 0.5, 0.25], "example"
assert ema_smooth([]) == [], "empty input"
assert ema_smooth([3.0, 5.0], weight=0.0) == [3.0, 5.0], "weight 0 means no smoothing"
assert ema_smooth([2.0, 2.0, 2.0]) == [2.0, 2.0, 2.0], "a flat curve stays flat"
assert ema_smooth([0.0, 1.0], weight=0.9) == [0.0, 0.1], "default weight 0.9"
for bad in (1.0, -0.1):
    try:
        ema_smooth([1.0], weight=bad)
    except ValueError:
        pass
    else:
        raise AssertionError(f"weight={bad} should raise ValueError")`,
      hint: "Keep the previous smoothed value unrounded in a variable and round only what you append.",
      solution: R`def ema_smooth(values, weight=0.9):
    """Exponential moving average used to smooth plotted curves."""
    if not 0 <= weight < 1:
        raise ValueError("weight must be in [0, 1)")
    out, prev = [], None
    for v in values:
        prev = v if prev is None else weight * prev + (1 - weight) * v
        out.append(round(prev, 4))
    return out`,
    },
    {
      t: "Build the confusion matrix you will plot",
      prompt: R`<p>Write <code>confusion_matrix(y_true, y_pred, labels)</code> that returns a NumPy integer array of shape <code>(len(labels), len(labels))</code> where entry <code>[i, j]</code> counts examples whose true label is <code>labels[i]</code> and predicted label is <code>labels[j]</code>. Ignore pairs that contain a label not in <code>labels</code>. (This is the array you pass to <code>imshow</code>.)</p>
<p>Example: <code>confusion_matrix(["cat", "dog", "dog"], ["cat", "cat", "dog"], ["cat", "dog"])</code> returns <code>[[1, 0], [1, 1]]</code>.</p>`,
      starter: R`import numpy as np

def confusion_matrix(y_true, y_pred, labels):
    """Counts of (true, predicted) label pairs as a square int array."""
    return np.zeros((len(labels), len(labels)))`,
      tests: R`import numpy as np
cm = confusion_matrix(["cat", "dog", "dog"], ["cat", "cat", "dog"], ["cat", "dog"])
assert cm.tolist() == [[1, 0], [1, 1]], f"example, got {cm.tolist()}"
assert cm.dtype.kind == "i", "use an integer dtype"
cm = confusion_matrix([0, 1, 2, 2, 1], [0, 2, 2, 2, 1], [0, 1, 2])
assert cm.tolist() == [[1, 0, 0], [0, 1, 1], [0, 0, 2]], "three classes"
assert cm.sum() == 5 and np.trace(cm) == 4, "total and correct counts"
cm = confusion_matrix(["a", "zzz"], ["a", "a"], ["a", "b"])
assert cm.tolist() == [[1, 0], [0, 0]], "unknown labels are ignored"`,
      hint: "Map each label to its index with a dict, then add 1 at [index[t], index[p]] for every pair you can map.",
      solution: R`import numpy as np

def confusion_matrix(y_true, y_pred, labels):
    """Counts of (true, predicted) label pairs as a square int array."""
    index = {label: i for i, label in enumerate(labels)}
    cm = np.zeros((len(labels), len(labels)), dtype=int)
    for t, p in zip(y_true, y_pred):
        if t in index and p in index:
            cm[index[t], index[p]] += 1
    return cm`,
    });

  add("python/async",
    {
      t: "How long do 500 calls take with a concurrency limit?",
      prompt: R`<p>Model the effect of concurrency: write <code>makespan(durations, limit)</code> that returns the total wall-clock time to run tasks with the given durations when at most <code>limit</code> run at once, each task starting (in list order) as soon as a slot is free. Raise <code>ValueError</code> if <code>limit &lt; 1</code>.</p>
<p>Example: <code>makespan([1.0] * 500, 50)</code> returns <code>10.0</code> (versus 500 seconds one at a time), and <code>makespan([3, 1, 1, 1], 2)</code> returns <code>3</code>.</p>`,
      starter: R`def makespan(durations, limit):
    """Total time to run tasks with at most limit at once (greedy, in order)."""
    return sum(durations)`,
      tests: R`assert makespan([1.0] * 500, 50) == 10.0, "500 one-second calls with 50 at once take 10 seconds"
assert makespan([3, 1, 1, 1], 2) == 3, "the long task overlaps the three short ones"
assert makespan([2, 2, 2], 1) == 6, "limit 1 is sequential"
assert makespan([], 4) == 0, "no tasks take no time"
assert makespan([5, 1], 10) == 5, "a big limit means the longest task decides"
assert makespan([1, 1, 4, 1, 1], 2) == 5, "tasks start in order in the first free slot"
try:
    makespan([1], 0)
except ValueError:
    pass
else:
    raise AssertionError("limit=0 should raise ValueError")`,
      hint: "Keep a min-heap of the times when each running slot becomes free; each new task starts at the smallest of them.",
      solution: R`import heapq

def makespan(durations, limit):
    """Total time to run tasks with at most limit at once (greedy, in order)."""
    if limit < 1:
        raise ValueError("limit must be at least 1")
    free_at = [0] * min(limit, len(durations))
    finish = 0
    for d in durations:
        start = heapq.heappop(free_at)
        end = start + d
        finish = max(finish, end)
        heapq.heappush(free_at, end)
    return finish`,
    },
    {
      t: "Fall back across models",
      prompt: R`<p>Write <code>async def first_success(calls)</code> where <code>calls</code> is a list of zero-argument async functions (for example the same request to a primary and backup model). Await them one by one in order and return the result of the first one that does not raise. If all fail, re-raise the last exception. If the list is empty, raise <code>ValueError</code>.</p>
<p>Example: if the first call raises <code>TimeoutError</code> and the second returns <code>"backup answer"</code>, the result is <code>"backup answer"</code> and later calls are never awaited.</p>`,
      starter: R`async def first_success(calls):
    """Return the result of the first call that succeeds."""
    return None`,
      tests: R`def drive(coro):
    try:
        coro.send(None)
    except StopIteration as stop:
        return stop.value
    raise AssertionError("the coroutine suspended unexpectedly")

log = []
def make(name, result=None, error=None):
    async def call():
        log.append(name)
        if error:
            raise error
        return result
    return call

assert drive(first_success([make("primary", error=TimeoutError("slow")), make("backup", "backup answer"), make("third", "x")])) == "backup answer", "example"
assert log == ["primary", "backup"], "stop after the first success"
log.clear()
try:
    drive(first_success([make("a", error=TimeoutError("t")), make("b", error=ConnectionError("c"))]))
except ConnectionError:
    assert log == ["a", "b"], "every call is tried"
else:
    raise AssertionError("the last error should be raised when all fail")
try:
    drive(first_success([]))
except ValueError:
    pass
else:
    raise AssertionError("an empty list should raise ValueError")`,
      hint: "Loop over the calls with try/except around await call(), remember the exception, and raise it after the loop.",
      solution: R`async def first_success(calls):
    """Return the result of the first call that succeeds."""
    if not calls:
        raise ValueError("no calls given")
    last_error = None
    for call in calls:
        try:
            return await call()
        except Exception as e:
            last_error = e
    raise last_error`,
    });

  add("python/quality",
    {
      t: "Configure a logger once",
      prompt: R`<p>Write <code>get_logger(name, stream)</code> that returns <code>logging.getLogger(name)</code> configured with level INFO, exactly one <code>StreamHandler</code> writing to <code>stream</code> with the format <code>"%(levelname)s %(name)s: %(message)s"</code>, and <code>propagate = False</code>. Calling it again with the same name must not add a second handler (a common source of duplicated log lines).</p>
<p>Example: <code>get_logger("train", s).info("epoch 1")</code> writes <code>"INFO train: epoch 1\n"</code> to <code>s</code>.</p>`,
      starter: R`import logging

def get_logger(name, stream):
    """Return a configured logger without duplicating handlers."""
    logger = logging.getLogger(name)
    logger.addHandler(logging.StreamHandler(stream))
    return logger`,
      tests: R`import io, logging
s = io.StringIO()
log = get_logger("train-ex", s)
log.info("epoch 1")
log.debug("hidden")
assert s.getvalue() == "INFO train-ex: epoch 1\n", f"got {s.getvalue()!r}"
again = get_logger("train-ex", s)
assert again is log, "same logger object for the same name"
again.warning("twice?")
assert s.getvalue().count("twice?") == 1, "calling get_logger twice must not duplicate lines"
assert len(log.handlers) == 1 and log.propagate is False, "one handler, no propagation"`,
      hint: "Only add the handler when logger.handlers is empty; set the formatter on the handler with logging.Formatter(fmt).",
      solution: R`import logging

def get_logger(name, stream):
    """Return a configured logger without duplicating handlers."""
    logger = logging.getLogger(name)
    if not logger.handlers:
        handler = logging.StreamHandler(stream)
        handler.setFormatter(logging.Formatter("%(levelname)s %(name)s: %(message)s"))
        logger.addHandler(handler)
    logger.setLevel(logging.INFO)
    logger.propagate = False
    return logger`,
    },
    {
      t: "A mini table-driven test runner",
      prompt: R`<p>pytest's <code>parametrize</code> runs one test over many cases. Write <code>run_cases(fn, cases)</code> where <code>cases</code> is a list of <code>(args_tuple, expected)</code>. Call <code>fn(*args)</code> for each and return a list of failures as <code>(args, expected, got)</code>, where <code>got</code> is the returned value, or the string <code>"raised ExcName"</code> if it raised. An empty list means every case passed.</p>
<p>Example: <code>run_cases(lambda a, b: a + b, [((1, 2), 3), ((2, 2), 5)])</code> returns <code>[((2, 2), 5, 4)]</code>.</p>`,
      starter: R`def run_cases(fn, cases):
    """Run fn over (args, expected) cases and collect failures."""
    return []`,
      tests: R`assert run_cases(lambda a, b: a + b, [((1, 2), 3), ((2, 2), 5)]) == [((2, 2), 5, 4)], "example"
assert run_cases(len, [(("abc",), 3), (([],), 0)]) == [], "all passing gives []"
fails = run_cases(lambda x: 10 // x, [((2,), 5), ((0,), 0)])
assert fails == [((0,), 0, "raised ZeroDivisionError")], f"exceptions are recorded, got {fails}"
assert run_cases(str.upper, []) == [], "no cases"`,
      hint: "Wrap each call in try/except Exception and use type(e).__name__ for the message.",
      solution: R`def run_cases(fn, cases):
    """Run fn over (args, expected) cases and collect failures."""
    failures = []
    for args, expected in cases:
        try:
            got = fn(*args)
        except Exception as e:
            got = f"raised {type(e).__name__}"
        if got != expected:
            failures.append((args, expected, got))
    return failures`,
    });

  // ---------------------------------------------------------------- python-ml
  add("python-ml/numpy-basics",
    {
      t: "One-hot encode labels",
      prompt: R`<p>Write <code>one_hot(labels, num_classes)</code> that turns a 1-D sequence of integer class ids into a float array of shape <code>(n, num_classes)</code> with a 1.0 in each row at the label's column. Use fancy indexing (no Python loop). Raise <code>ValueError</code> if any label is negative or <code>&gt;= num_classes</code>.</p>
<p>Example: <code>one_hot([0, 2, 1], 3)</code> returns <code>[[1, 0, 0], [0, 0, 1], [0, 1, 0]]</code> as floats.</p>`,
      starter: R`import numpy as np

def one_hot(labels, num_classes):
    """(n, num_classes) float array with a single 1.0 per row."""
    return np.zeros((len(labels), num_classes))`,
      tests: R`import numpy as np
out = one_hot([0, 2, 1], 3)
assert out.tolist() == [[1, 0, 0], [0, 0, 1], [0, 1, 0]], f"example, got {out.tolist()}"
assert out.dtype == np.float64 and out.shape == (3, 3), "float array of shape (n, C)"
assert one_hot(np.array([1, 1]), 2).sum(axis=1).tolist() == [1.0, 1.0], "each row sums to 1"
assert one_hot([], 4).shape == (0, 4), "no labels gives shape (0, C)"
for bad in ([3], [-1]):
    try:
        one_hot(bad, 3)
    except ValueError:
        pass
    else:
        raise AssertionError(f"labels {bad} should raise ValueError")`,
      hint: "Create zeros, then assign out[np.arange(n), labels] = 1.0. Check labels.min() and labels.max() first.",
      solution: R`import numpy as np

def one_hot(labels, num_classes):
    """(n, num_classes) float array with a single 1.0 per row."""
    labels = np.asarray(labels, dtype=int)
    if labels.size and (labels.min() < 0 or labels.max() >= num_classes):
        raise ValueError("label out of range")
    out = np.zeros((labels.size, num_classes))
    out[np.arange(labels.size), labels] = 1.0
    return out`,
    },
    {
      t: "Pad token sequences into a batch",
      prompt: R`<p>Models take rectangular batches. Write <code>pad_sequences(seqs, pad_id=0, max_len=None)</code> that returns <code>(ids, mask)</code>: <code>ids</code> is an int array of shape <code>(len(seqs), L)</code> where <code>L</code> is <code>max_len</code> or the longest sequence, filled on the right with <code>pad_id</code> (longer sequences are cut to <code>L</code>), and <code>mask</code> is an int array with 1 for real tokens and 0 for padding.</p>
<p>Example: <code>pad_sequences([[5, 6, 7], [8]])</code> returns ids <code>[[5, 6, 7], [8, 0, 0]]</code> and mask <code>[[1, 1, 1], [1, 0, 0]]</code>.</p>`,
      starter: R`import numpy as np

def pad_sequences(seqs, pad_id=0, max_len=None):
    """Right-pad (or truncate) sequences; return (ids, mask)."""
    return np.array(seqs), None`,
      tests: R`import numpy as np
ids, mask = pad_sequences([[5, 6, 7], [8]])
assert ids.tolist() == [[5, 6, 7], [8, 0, 0]] and mask.tolist() == [[1, 1, 1], [1, 0, 0]], "example"
ids, mask = pad_sequences([[1, 2, 3, 4], [9]], pad_id=-1, max_len=2)
assert ids.tolist() == [[1, 2], [9, -1]] and mask.tolist() == [[1, 1], [1, 0]], "truncate to max_len and use pad_id"
ids, mask = pad_sequences([[], [3]])
assert ids.tolist() == [[0], [3]] and mask.tolist() == [[0], [1]], "an empty sequence is all padding"
assert ids.dtype.kind == "i" and mask.dtype.kind == "i", "integer arrays"`,
      hint: "np.full((n, L), pad_id) and np.zeros((n, L), dtype=int) create the outputs; fill each row with a slice.",
      solution: R`import numpy as np

def pad_sequences(seqs, pad_id=0, max_len=None):
    """Right-pad (or truncate) sequences; return (ids, mask)."""
    length = max_len if max_len is not None else max((len(s) for s in seqs), default=0)
    ids = np.full((len(seqs), length), pad_id, dtype=int)
    mask = np.zeros((len(seqs), length), dtype=int)
    for i, seq in enumerate(seqs):
        seq = list(seq)[:length]
        ids[i, :len(seq)] = seq
        mask[i, :len(seq)] = 1
    return ids, mask`,
    });

  add("python-ml/numpy-compute",
    {
      t: "A numerically stable softmax",
      prompt: R`<p>Write <code>softmax(logits, axis=-1)</code> that works on arrays of any shape along the given axis. Subtract the max along the axis before <code>np.exp</code> so large logits such as 1000 do not overflow to <code>inf</code>/<code>nan</code>. Use <code>keepdims=True</code> so broadcasting lines up.</p>
<p>Example: <code>softmax(np.array([1.0, 2.0, 3.0]))</code> is about <code>[0.0900, 0.2447, 0.6652]</code>, and <code>softmax(np.array([1000.0, 1000.0]))</code> is <code>[0.5, 0.5]</code>.</p>`,
      starter: R`import numpy as np

def softmax(logits, axis=-1):
    """Softmax along axis, stable for large values."""
    e = np.exp(logits)
    return e / e.sum()`,
      tests: R`import numpy as np
assert np.allclose(softmax(np.array([1.0, 2.0, 3.0])), [0.09003057, 0.24472847, 0.66524096]), "example"
assert np.allclose(softmax(np.array([1000.0, 1000.0])), [0.5, 0.5]), "large logits must not overflow"
X = np.array([[1.0, 2.0], [3.0, 3.0], [-1000.0, 0.0]])
P = softmax(X)
assert np.allclose(P.sum(axis=1), 1) and np.allclose(P[1], [0.5, 0.5]), "row-wise on a 2-D array"
P0 = softmax(X, axis=0)
assert np.allclose(P0.sum(axis=0), 1), "axis=0 normalises columns"
assert not np.isnan(P).any(), "no NaN"`,
      hint: "shifted = logits - logits.max(axis=axis, keepdims=True); then exp and divide by the sum along the same axis with keepdims.",
      solution: R`import numpy as np

def softmax(logits, axis=-1):
    """Softmax along axis, stable for large values."""
    logits = np.asarray(logits, dtype=float)
    shifted = logits - logits.max(axis=axis, keepdims=True)
    e = np.exp(shifted)
    return e / e.sum(axis=axis, keepdims=True)`,
    },
    {
      t: "Pairwise distances with broadcasting",
      prompt: R`<p>Write <code>pairwise_sq_dists(A, B)</code> that returns the matrix of squared Euclidean distances between every row of <code>A</code> (shape <code>(n, d)</code>) and every row of <code>B</code> (shape <code>(m, d)</code>), shape <code>(n, m)</code>, without Python loops. Either broadcast <code>A[:, None, :] - B[None, :, :]</code> or use the identity <code>|a|&sup2; + |b|&sup2; - 2 a&middot;b</code> (then clip tiny negatives to 0).</p>
<p>Example: <code>pairwise_sq_dists(np.array([[0., 0.]]), np.array([[3., 4.], [1., 0.]]))</code> returns <code>[[25., 1.]]</code>.</p>`,
      starter: R`import numpy as np

def pairwise_sq_dists(A, B):
    """(n, m) matrix of squared distances between rows of A and rows of B."""
    return A @ B.T`,
      tests: R`import numpy as np
assert np.allclose(pairwise_sq_dists(np.array([[0., 0.]]), np.array([[3., 4.], [1., 0.]])), [[25., 1.]]), "example"
rng = np.random.default_rng(3)
A, B = rng.normal(size=(7, 5)), rng.normal(size=(4, 5))
D = pairwise_sq_dists(A, B)
ref = np.array([[((a - b) ** 2).sum() for b in B] for a in A])
assert D.shape == (7, 4) and np.allclose(D, ref), "matches a loop reference"
Dself = pairwise_sq_dists(A, A)
assert np.allclose(np.diag(Dself), 0) and (Dself >= 0).all(), "distance to itself is 0 and never negative"`,
      hint: "A[:, None, :] has shape (n, 1, d) and B[None, :, :] has shape (1, m, d); their difference broadcasts to (n, m, d). Sum the squares over the last axis.",
      solution: R`import numpy as np

def pairwise_sq_dists(A, B):
    """(n, m) matrix of squared distances between rows of A and rows of B."""
    diff = A[:, None, :] - B[None, :, :]
    return (diff ** 2).sum(axis=-1)`,
    });

  add("python-ml/pandas",
    {
      t: "Clean a labelled dataset",
      prompt: R`<p>Write <code>clean(df)</code> for a DataFrame with columns <code>id</code>, <code>label</code> and <code>score</code>. Return a new DataFrame that: drops rows with a duplicated <code>id</code> (keep the first), strips and lowercases <code>label</code>, drops rows whose label is then empty or missing, fills missing <code>score</code> values with the median of the remaining scores, and has a fresh 0..n-1 index. Do not modify the input.</p>
<p>Example: labels <code>[" Spam", "HAM "]</code> become <code>["spam", "ham"]</code>.</p>`,
      starter: R`import pandas as pd

def clean(df):
    """Dedupe ids, normalise labels, impute scores with the median."""
    return df`,
      tests: R`import numpy as np
import pandas as pd
raw = pd.DataFrame({
    "id":    [1, 2, 2, 3, 4, 5],
    "label": [" Spam", "HAM ", "ham", None, "  ", "spam"],
    "score": [0.9, np.nan, 0.1, 0.5, 0.2, 0.3],
})
snapshot = raw.copy()
out = clean(raw)
assert list(out["id"]) == [1, 2, 5], f"duplicate id 2 and rows with empty labels removed, got {list(out['id'])}"
assert list(out["label"]) == ["spam", "ham", "spam"], "labels stripped and lowercased"
assert out["score"].isna().sum() == 0, "no missing scores remain"
assert abs(out.loc[1, "score"] - 0.6) < 1e-9, f"the missing score is filled with the median of the kept scores (0.9, 0.3), got {out.loc[1, 'score']}"
assert list(out.index) == [0, 1, 2], "index reset"
assert raw.equals(snapshot), "the input must not be modified"`,
      hint: "drop_duplicates(subset='id'), then .str.strip().str.lower(), filter with a boolean mask, fillna(median) and reset_index(drop=True). Compute the median after dropping rows.",
      solution: R`import pandas as pd

def clean(df):
    """Dedupe ids, normalise labels, impute scores with the median."""
    out = df.drop_duplicates(subset="id", keep="first").copy()
    out["label"] = out["label"].str.strip().str.lower()
    out = out[out["label"].notna() & (out["label"] != "")].copy()
    out["score"] = out["score"].fillna(out["score"].median())
    return out.reset_index(drop=True)`,
    },
    {
      t: "Best runs per group",
      prompt: R`<p>Write <code>top_per_group(df, group, value, n=1)</code> that returns the <code>n</code> rows with the highest <code>value</code> within each <code>group</code>, as a DataFrame sorted by group ascending and then by value descending, with a fresh index.</p>
<p>Example: for runs of two models, <code>top_per_group(runs, "model", "acc")</code> returns the single best run of each model.</p>`,
      starter: R`import pandas as pd

def top_per_group(df, group, value, n=1):
    """The n highest-value rows within each group."""
    return df.head(n)`,
      tests: R`import pandas as pd
runs = pd.DataFrame({
    "model": ["b", "a", "a", "b", "a"],
    "run":   ["b1", "a1", "a2", "b2", "a3"],
    "acc":   [0.70, 0.81, 0.86, 0.75, 0.79],
})
best = top_per_group(runs, "model", "acc")
assert list(best["run"]) == ["a2", "b2"], f"best run per model, got {list(best['run'])}"
assert list(best.index) == [0, 1], "fresh index"
top2 = top_per_group(runs, "model", "acc", n=2)
assert list(top2["run"]) == ["a2", "a1", "b2", "b1"], f"two per group, got {list(top2['run'])}"
assert len(top_per_group(runs, "model", "acc", n=10)) == 5, "n larger than a group returns the whole group"`,
      hint: "Sort by [group, value] with ascending=[True, False], then groupby(group).head(n).",
      solution: R`import pandas as pd

def top_per_group(df, group, value, n=1):
    """The n highest-value rows within each group."""
    ordered = df.sort_values([group, value], ascending=[True, False])
    return ordered.groupby(group).head(n).reset_index(drop=True)`,
    });

  add("python-ml/polars",
    {
      t: "A lazy query plan, the Polars way",
      prompt: R`<p>Polars' lazy API records operations and runs them only on <code>collect()</code>. Build that idea in plain Python: a class <code>LazyFrame(rows)</code> (rows are dicts) with</p>
<ul><li><code>filter(pred)</code>, <code>with_column(name, fn)</code> and <code>select(*cols)</code>, each returning a <em>new</em> LazyFrame with the step added to its plan and running nothing yet</li>
<li><code>explain()</code> returning the list of step names, e.g. <code>["filter", "with_column", "select"]</code></li>
<li><code>collect()</code> running the steps in order on copies of the rows and returning a list of dicts</li></ul>
<p>Example: <code>LazyFrame([{"x": 1}, {"x": 5}]).filter(lambda r: r["x"] &gt; 2).collect()</code> returns <code>[{"x": 5}]</code>.</p>`,
      starter: R`class LazyFrame:
    def __init__(self, rows, plan=None):
        self.rows = rows
        self.plan = plan or []

    def filter(self, pred):
        self.rows = [r for r in self.rows if pred(r)]
        return self

    def collect(self):
        return self.rows`,
      tests: R`calls = {"n": 0}
def big(r):
    calls["n"] += 1
    return r["tokens"] > 100

rows = [{"id": 1, "tokens": 50}, {"id": 2, "tokens": 500}, {"id": 3, "tokens": 150}]
base = LazyFrame(rows)
q = base.filter(big).with_column("k", lambda r: r["tokens"] / 1000).select("id", "k")
assert calls["n"] == 0, "nothing may run before collect()"
assert q.explain() == ["filter", "with_column", "select"], f"plan, got {q.explain()}"
assert base.explain() == [], "building a query must not change the original frame"
assert q.collect() == [{"id": 2, "k": 0.5}, {"id": 3, "k": 0.15}], "collect runs the plan"
assert rows[1] == {"id": 2, "tokens": 500}, "the source rows must not be modified"
assert LazyFrame([{"x": 1}, {"x": 5}]).filter(lambda r: r["x"] > 2).collect() == [{"x": 5}], "example"`,
      hint: "Store the plan as a list of (name, payload) tuples; each method returns LazyFrame(self.rows, self.plan + [step]). In collect, start from [dict(r) for r in rows].",
      solution: R`class LazyFrame:
    def __init__(self, rows, plan=None):
        self.rows = rows
        self.plan = list(plan or [])

    def _add(self, name, payload):
        return LazyFrame(self.rows, self.plan + [(name, payload)])

    def filter(self, pred):
        return self._add("filter", pred)

    def with_column(self, name, fn):
        return self._add("with_column", (name, fn))

    def select(self, *cols):
        return self._add("select", cols)

    def explain(self):
        return [name for name, _ in self.plan]

    def collect(self):
        out = [dict(r) for r in self.rows]
        for name, payload in self.plan:
            if name == "filter":
                out = [r for r in out if payload(r)]
            elif name == "with_column":
                col, fn = payload
                out = [{**r, col: fn(r)} for r in out]
            elif name == "select":
                out = [{c: r[c] for c in payload} for r in out]
        return out`,
    },
    {
      t: "group_by().agg() in plain Python",
      prompt: R`<p>Write <code>group_agg(rows, key, aggs)</code> that mimics <code>df.group_by(key).agg(...)</code>. <code>rows</code> is a list of dicts; <code>aggs</code> maps an output name to <code>(column, how)</code> where <code>how</code> is <code>"sum"</code>, <code>"mean"</code>, <code>"count"</code>, <code>"min"</code> or <code>"max"</code>. Return one dict per group, sorted by the key, containing the key and every output column.</p>
<p>Example: <code>group_agg([{"m": "a", "t": 2}, {"m": "a", "t": 4}], "m", {"avg_t": ("t", "mean")})</code> returns <code>[{"m": "a", "avg_t": 3.0}]</code>.</p>`,
      starter: R`def group_agg(rows, key, aggs):
    """Group rows by key and compute the requested aggregations."""
    return rows`,
      tests: R`assert group_agg([{"m": "a", "t": 2}, {"m": "a", "t": 4}], "m", {"avg_t": ("t", "mean")}) == [{"m": "a", "avg_t": 3.0}], "example"
rows = [
    {"model": "b", "tokens": 10, "ms": 5},
    {"model": "a", "tokens": 30, "ms": 9},
    {"model": "b", "tokens": 20, "ms": 1},
]
out = group_agg(rows, "model", {"total": ("tokens", "sum"), "n": ("tokens", "count"), "fastest": ("ms", "min"), "slowest": ("ms", "max")})
assert out == [
    {"model": "a", "total": 30, "n": 1, "fastest": 9, "slowest": 9},
    {"model": "b", "total": 30, "n": 2, "fastest": 1, "slowest": 5},
], f"got {out}"
assert group_agg([], "model", {"n": ("tokens", "count")}) == [], "no rows"
try:
    group_agg(rows, "model", {"x": ("tokens", "median")})
except ValueError:
    pass
else:
    raise AssertionError("an unknown aggregation should raise ValueError")`,
      hint: "First collect each group's values per column in a dict of lists, then apply a small dict of functions such as {'sum': sum, 'mean': lambda v: sum(v) / len(v), ...}.",
      solution: R`AGGS = {
    "sum": sum,
    "mean": lambda v: sum(v) / len(v),
    "count": len,
    "min": min,
    "max": max,
}

def group_agg(rows, key, aggs):
    """Group rows by key and compute the requested aggregations."""
    for col, how in aggs.values():
        if how not in AGGS:
            raise ValueError(f"unknown aggregation: {how}")
    groups = {}
    for row in rows:
        groups.setdefault(row[key], []).append(row)
    out = []
    for k in sorted(groups):
        members = groups[k]
        result = {key: k}
        for name, (col, how) in aggs.items():
            result[name] = AGGS[how]([r[col] for r in members])
        out.append(result)
    return out`,
    });

  add("python-ml/matplotlib",
    {
      t: "Lay out a grid of subplots",
      prompt: R`<p>Before calling <code>plt.subplots(rows, cols)</code> for <code>n</code> small charts you need a sensible grid. Write <code>grid_shape(n, max_cols=4)</code> that returns <code>(rows, cols)</code> with <code>cols = min(n, max_cols)</code> and just enough rows to fit all <code>n</code> plots. For <code>n == 0</code> return <code>(0, 0)</code>.</p>
<p>Example: <code>grid_shape(10)</code> returns <code>(3, 4)</code>, and <code>grid_shape(3)</code> returns <code>(1, 3)</code>.</p>`,
      starter: R`def grid_shape(n, max_cols=4):
    """(rows, cols) for n subplots with at most max_cols columns."""
    return (n // max_cols, max_cols)`,
      tests: R`assert grid_shape(10) == (3, 4), "10 plots need 3 rows of 4"
assert grid_shape(3) == (1, 3), "fewer plots than max_cols use one row"
assert grid_shape(8) == (2, 4), "exact fit"
assert grid_shape(1) == (1, 1), "one plot"
assert grid_shape(0) == (0, 0), "no plots"
assert grid_shape(7, max_cols=3) == (3, 3), "custom max_cols"`,
      hint: "Ceiling division without math.ceil: -(-n // cols).",
      solution: R`def grid_shape(n, max_cols=4):
    """(rows, cols) for n subplots with at most max_cols columns."""
    if n == 0:
        return (0, 0)
    cols = min(n, max_cols)
    rows = -(-n // cols)
    return (rows, cols)`,
    },
    {
      t: "Normalise a confusion matrix for a heatmap",
      prompt: R`<p>A raw confusion matrix hides per-class recall when classes are imbalanced, so plots usually show it row-normalised. Write <code>normalize_rows(cm)</code> that divides each row of a 2-D count array by its sum, returning floats rounded to 3 decimals. Rows that sum to 0 stay all zeros (no NaN, no warning).</p>
<p>Example: <code>normalize_rows(np.array([[8, 2], [0, 0]]))</code> returns <code>[[0.8, 0.2], [0.0, 0.0]]</code>.</p>`,
      starter: R`import numpy as np

def normalize_rows(cm):
    """Row-normalised confusion matrix, zero rows stay zero."""
    return cm / cm.sum()`,
      tests: R`import numpy as np
import warnings
with warnings.catch_warnings():
    warnings.simplefilter("error")
    out = normalize_rows(np.array([[8, 2], [0, 0]]))
assert out.tolist() == [[0.8, 0.2], [0.0, 0.0]], f"example, got {out.tolist()}"
out = normalize_rows(np.array([[1, 1, 1], [0, 5, 0], [2, 0, 6]]))
assert out.tolist() == [[0.333, 0.333, 0.333], [0.0, 1.0, 0.0], [0.25, 0.0, 0.75]], f"got {out.tolist()}"
assert out.dtype.kind == "f", "float output"`,
      hint: "sums = cm.sum(axis=1, keepdims=True); np.divide(cm, sums, out=np.zeros(...), where=sums > 0) skips zero rows.",
      solution: R`import numpy as np

def normalize_rows(cm):
    """Row-normalised confusion matrix, zero rows stay zero."""
    cm = np.asarray(cm, dtype=float)
    sums = cm.sum(axis=1, keepdims=True)
    out = np.divide(cm, sums, out=np.zeros_like(cm), where=sums > 0)
    return np.round(out, 3)`,
    });

  add("python-ml/scipy",
    {
      t: "Welch's t statistic by hand",
      prompt: R`<p><code>scipy.stats.ttest_ind(a, b, equal_var=False)</code> runs Welch's t-test. Compute its two key numbers yourself: write <code>welch_t(a, b)</code> returning <code>(t, df)</code> where, with sample variances <code>va = var(a, ddof=1)</code> and <code>vb</code>, sizes <code>na</code>, <code>nb</code>:</p>
<p><code>t = (mean(a) - mean(b)) / sqrt(va/na + vb/nb)</code> and <code>df = (va/na + vb/nb)&sup2; / ((va/na)&sup2;/(na-1) + (vb/nb)&sup2;/(nb-1))</code>.</p>
<p>Example: <code>welch_t([1, 2, 3, 4], [2, 4, 6, 8])</code> is about <code>(-1.7321, 4.4118)</code>.</p>`,
      starter: R`import numpy as np

def welch_t(a, b):
    """Welch's t statistic and degrees of freedom."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    return a.mean() - b.mean(), len(a) + len(b) - 2`,
      tests: R`import numpy as np
t, df = welch_t([1, 2, 3, 4], [2, 4, 6, 8])
assert np.isclose(t, -1.732051, atol=1e-5) and np.isclose(df, 4.411765, atol=1e-5), f"example, got {(t, df)}"
rng = np.random.default_rng(7)
a, b = rng.normal(0, 1, 30), rng.normal(0.5, 2, 50)
t, df = welch_t(a, b)
ref_t = (a.mean() - b.mean()) / np.sqrt(a.var(ddof=1) / 30 + b.var(ddof=1) / 50)
assert np.isclose(t, ref_t), "t matches the formula on random data"
assert 30 < df < 78, "Welch df lies between min(n)-1 and na+nb-2"
t2, _ = welch_t(b, a)
assert np.isclose(t2, -t), "swapping the samples flips the sign"`,
      hint: "Compute se2a = va / na and se2b = vb / nb once and reuse them in both formulas.",
      solution: R`import numpy as np

def welch_t(a, b):
    """Welch's t statistic and degrees of freedom."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    na, nb = len(a), len(b)
    se2a, se2b = a.var(ddof=1) / na, b.var(ddof=1) / nb
    t = (a.mean() - b.mean()) / np.sqrt(se2a + se2b)
    df = (se2a + se2b) ** 2 / (se2a ** 2 / (na - 1) + se2b ** 2 / (nb - 1))
    return float(t), float(df)`,
    },
    {
      t: "Build the CSR format behind scipy.sparse",
      prompt: R`<p>Bag-of-words matrices are mostly zeros, so <code>scipy.sparse.csr_matrix</code> stores only non-zeros in three arrays. Write <code>to_csr(dense)</code> that takes a list of rows (lists of numbers) and returns <code>(data, indices, indptr)</code> as lists: <code>data</code> holds the non-zero values row by row, <code>indices</code> their column numbers, and <code>indptr</code> (length rows + 1) where row <code>i</code> owns <code>data[indptr[i]:indptr[i+1]]</code>. Also write <code>csr_row(data, indices, indptr, i, n_cols)</code> that rebuilds dense row <code>i</code>.</p>
<p>Example: <code>to_csr([[0, 2, 0], [1, 0, 3]])</code> returns <code>([2, 1, 3], [1, 0, 2], [0, 1, 3])</code>.</p>`,
      starter: R`def to_csr(dense):
    """Return (data, indices, indptr) for a dense list-of-lists matrix."""
    return [], [], []

def csr_row(data, indices, indptr, i, n_cols):
    """Rebuild dense row i from CSR arrays."""
    return [0] * n_cols`,
      tests: R`assert to_csr([[0, 2, 0], [1, 0, 3]]) == ([2, 1, 3], [1, 0, 2], [0, 1, 3]), "example"
assert to_csr([[0, 0], [0, 0]]) == ([], [], [0, 0, 0]), "all zeros still has an indptr entry per row"
M = [[0, 0, 5, 0], [0, 0, 0, 0], [7, 0, 0, 1]]
csr = to_csr(M)
for i, row in enumerate(M):
    assert csr_row(*csr, i, 4) == row, f"row {i} round-trips"
assert csr[2][-1] == len(csr[0]) == 3, "the last indptr equals the number of non-zeros"`,
      hint: "Walk each row, append non-zeros and their column to data and indices, and after each row append len(data) to indptr (which starts as [0]).",
      solution: R`def to_csr(dense):
    """Return (data, indices, indptr) for a dense list-of-lists matrix."""
    data, indices, indptr = [], [], [0]
    for row in dense:
        for j, value in enumerate(row):
            if value != 0:
                data.append(value)
                indices.append(j)
        indptr.append(len(data))
    return data, indices, indptr

def csr_row(data, indices, indptr, i, n_cols):
    """Rebuild dense row i from CSR arrays."""
    row = [0] * n_cols
    for k in range(indptr[i], indptr[i + 1]):
        row[indices[k]] = data[k]
    return row`,
    });

  add("python-ml/sklearn",
    {
      t: "A reproducible train/test split",
      prompt: R`<p>Write <code>train_test_split(X, y, test_size=0.25, seed=0)</code> with NumPy (this is what scikit-learn's version does under the hood). Shuffle the row indices with <code>np.random.default_rng(seed).permutation</code>, put the first <code>ceil(n * test_size)</code> shuffled rows in the test set and the rest in the train set, and return <code>X_train, X_test, y_train, y_test</code>. The same seed must give the same split, and <code>X</code> rows must stay paired with their <code>y</code> labels.</p>
<p>Example: with 8 rows and <code>test_size=0.25</code>, the shapes are <code>(6, d)</code> and <code>(2, d)</code>.</p>`,
      starter: R`import numpy as np

def train_test_split(X, y, test_size=0.25, seed=0):
    """Shuffle once, then split into train and test parts."""
    k = int(len(X) * test_size)
    return X[k:], X[:k], y[k:], y[:k]`,
      tests: R`import numpy as np
X = np.arange(16).reshape(8, 2)
y = np.arange(8) * 10
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, seed=0)
assert Xtr.shape == (6, 2) and Xte.shape == (2, 2), "example shapes"
assert sorted(np.concatenate([ytr, yte]).tolist()) == y.tolist(), "every row lands in exactly one split"
assert (Xtr[:, 0] // 2 * 10 == ytr).all() and (Xte[:, 0] // 2 * 10 == yte).all(), "X rows stay paired with their labels"
again = train_test_split(X, y, test_size=0.25, seed=0)
assert all(np.array_equal(a, b) for a, b in zip((Xtr, Xte, ytr, yte), again)), "same seed, same split"
other = train_test_split(X, y, test_size=0.25, seed=1)
assert not np.array_equal(other[3], yte) or not np.array_equal(other[2], ytr), "a different seed should usually change the split"
assert not np.array_equal(np.concatenate([yte, ytr]), y), "rows must be shuffled, not taken in order"
_, Xte3, _, _ = train_test_split(np.zeros((10, 1)), np.zeros(10), test_size=0.25)
assert len(Xte3) == 3, "the test size is rounded up: ceil(10 * 0.25) = 3"`,
      hint: "idx = rng.permutation(len(X)); test_idx, train_idx = idx[:k], idx[k:]; index X and y with the same arrays.",
      solution: R`import math
import numpy as np

def train_test_split(X, y, test_size=0.25, seed=0):
    """Shuffle once, then split into train and test parts."""
    X, y = np.asarray(X), np.asarray(y)
    n = len(X)
    k = math.ceil(n * test_size)
    idx = np.random.default_rng(seed).permutation(n)
    test_idx, train_idx = idx[:k], idx[k:]
    return X[train_idx], X[test_idx], y[train_idx], y[test_idx]`,
    },
    {
      t: "A StandardScaler with the estimator API",
      prompt: R`<p>Write a class <code>StandardScaler</code> that follows scikit-learn's estimator API:</p>
<ul><li><code>fit(X)</code> learns <code>mean_</code> and <code>scale_</code> (column std with <code>ddof=0</code>; a zero std becomes 1.0) and returns <code>self</code></li>
<li><code>transform(X)</code> returns <code>(X - mean_) / scale_</code>; calling it before <code>fit</code> raises <code>RuntimeError</code></li>
<li><code>fit_transform(X)</code> does both</li></ul>
<p>Fitting only on training data and then transforming the test data with the <em>training</em> statistics is how you avoid leakage. Example: after <code>fit([[0.], [2.]])</code>, <code>transform([[4.]])</code> returns <code>[[3.]]</code>.</p>`,
      starter: R`import numpy as np

class StandardScaler:
    def fit(self, X):
        return self

    def transform(self, X):
        X = np.asarray(X, dtype=float)
        return (X - X.mean(axis=0)) / X.std(axis=0)`,
      tests: R`import numpy as np
s = StandardScaler()
assert s.fit([[0.], [2.]]) is s, "fit returns self so calls can be chained"
assert np.allclose(s.transform([[4.]]), [[3.]]), "example: uses training mean 1 and std 1"
assert np.allclose(s.mean_, [1.0]) and np.allclose(s.scale_, [1.0]), "learned attributes"
try:
    StandardScaler().transform([[1.0]])
except RuntimeError:
    pass
else:
    raise AssertionError("transform before fit should raise RuntimeError")
rng = np.random.default_rng(0)
Xtr, Xte = rng.normal(3, 2, (200, 3)), rng.normal(3, 2, (50, 3))
Z = StandardScaler().fit_transform(Xtr)
assert np.allclose(Z.mean(axis=0), 0) and np.allclose(Z.std(axis=0), 1), "training data is standardised"
sc = StandardScaler().fit(Xtr)
assert np.allclose(sc.transform(Xte), (Xte - Xtr.mean(0)) / Xtr.std(0)), "test data uses the training statistics"
const = StandardScaler().fit_transform(np.ones((4, 2)))
assert not np.isnan(const).any(), "constant columns do not produce NaN"`,
      hint: "Store mean_ and scale_ as attributes in fit; check hasattr(self, 'mean_') in transform.",
      solution: R`import numpy as np

class StandardScaler:
    def fit(self, X):
        X = np.asarray(X, dtype=float)
        self.mean_ = X.mean(axis=0)
        std = X.std(axis=0)
        self.scale_ = np.where(std == 0, 1.0, std)
        return self

    def transform(self, X):
        if not hasattr(self, "mean_"):
            raise RuntimeError("call fit before transform")
        return (np.asarray(X, dtype=float) - self.mean_) / self.scale_

    def fit_transform(self, X):
        return self.fit(X).transform(X)`,
    });

  add("python-ml/boosting",
    {
      t: "Early stopping on validation loss",
      prompt: R`<p>Boosting libraries stop adding trees when the validation loss stops improving. Write <code>early_stop(val_losses, patience)</code> that walks the losses in order and returns <code>(best_iteration, stopped_at)</code>: the index of the lowest loss seen, and the index at which training stops because <code>patience</code> rounds passed without a new best (or the last index if that never happens). Only a strictly lower loss counts as an improvement.</p>
<p>Example: <code>early_stop([0.9, 0.7, 0.6, 0.61, 0.62, 0.63, 0.5], patience=3)</code> returns <code>(2, 5)</code>: rounds 3, 4 and 5 did not improve, so it stops at 5 and never sees 0.5.</p>`,
      starter: R`def early_stop(val_losses, patience):
    """Return (best_iteration, stopped_at)."""
    best = val_losses.index(min(val_losses))
    return best, len(val_losses) - 1`,
      tests: R`assert early_stop([0.9, 0.7, 0.6, 0.61, 0.62, 0.63, 0.5], patience=3) == (2, 5), "example"
assert early_stop([0.9, 0.8, 0.7], patience=2) == (2, 2), "always improving runs to the end"
assert early_stop([0.5, 0.5, 0.5], patience=2) == (0, 2), "equal losses are not improvements"
assert early_stop([0.5], patience=1) == (0, 0), "a single round"
assert early_stop([1.0, 2.0, 0.1], patience=1) == (0, 1), "patience=1 stops after one bad round"`,
      hint: "Track best_loss, best_i and the number of rounds since the last improvement; stop when that number reaches patience.",
      solution: R`def early_stop(val_losses, patience):
    """Return (best_iteration, stopped_at)."""
    best_loss, best_i, waited = float("inf"), 0, 0
    for i, loss in enumerate(val_losses):
        if loss < best_loss:
            best_loss, best_i, waited = loss, i, 0
        else:
            waited += 1
            if waited >= patience:
                return best_i, i
    return best_i, len(val_losses) - 1`,
    },
    {
      t: "Gradient boosting with stumps",
      prompt: R`<p>Gradient boosting for squared error fits each new weak learner to the current residuals. The starter gives you <code>fit_stump(x, r)</code>, which fits a one-split tree to 1-D inputs <code>x</code> and targets <code>r</code> and returns a predict function. Write <code>boost(x, y, n_rounds=20, lr=0.3)</code> that starts every prediction at <code>y.mean()</code>, then for each round computes the residuals <code>y - pred</code>, fits a stump to them and adds <code>lr * stump(x)</code> to <code>pred</code>. Return the final predictions and the list of training MSEs after each round.</p>
<p>Example: on a step-shaped target the MSE list decreases every round and ends far below the variance of <code>y</code>.</p>`,
      starter: R`import numpy as np

def fit_stump(x, r):
    """Best single split on x for targets r; returns a predict function."""
    best = None
    for t in np.unique(x)[:-1]:
        left, right = r[x <= t], r[x > t]
        err = ((left - left.mean()) ** 2).sum() + ((right - right.mean()) ** 2).sum()
        if best is None or err < best[0]:
            best = (err, t, left.mean(), right.mean())
    if best is None:
        m = r.mean()
        return lambda z: np.full(len(z), m)
    _, t, lv, rv = best
    return lambda z: np.where(z <= t, lv, rv)

def boost(x, y, n_rounds=20, lr=0.3):
    """Return (predictions, mse_per_round)."""
    pred = np.zeros(len(y))
    return pred, []`,
      tests: R`import numpy as np
x = np.linspace(0, 10, 40)
y = np.where(x < 3, 1.0, np.where(x < 7, 4.0, 2.0))
pred, mses = boost(x, y, n_rounds=30, lr=0.3)
assert len(mses) == 30, "one MSE per round"
assert all(b <= a + 1e-12 for a, b in zip(mses, mses[1:])), "training MSE never goes up"
assert mses[-1] < 0.05 * y.var(), f"boosting should fit the steps well, final MSE {mses[-1]:.4f}"
p1, m1 = boost(x, y, n_rounds=1, lr=1.0)
assert np.isclose(m1[0], ((y - p1) ** 2).mean()), "the MSE list matches the returned predictions"
p0, m0 = boost(x, y, n_rounds=0)
assert np.allclose(p0, y.mean()) and m0 == [], "zero rounds predicts the mean"`,
      hint: "pred = np.full(len(y), y.mean()); in the loop: stump = fit_stump(x, y - pred); pred = pred + lr * stump(x); append ((y - pred) ** 2).mean().",
      solution: R`import numpy as np

def fit_stump(x, r):
    """Best single split on x for targets r; returns a predict function."""
    best = None
    for t in np.unique(x)[:-1]:
        left, right = r[x <= t], r[x > t]
        err = ((left - left.mean()) ** 2).sum() + ((right - right.mean()) ** 2).sum()
        if best is None or err < best[0]:
            best = (err, t, left.mean(), right.mean())
    if best is None:
        m = r.mean()
        return lambda z: np.full(len(z), m)
    _, t, lv, rv = best
    return lambda z: np.where(z <= t, lv, rv)

def boost(x, y, n_rounds=20, lr=0.3):
    """Return (predictions, mse_per_round)."""
    pred = np.full(len(y), y.mean())
    mses = []
    for _ in range(n_rounds):
        stump = fit_stump(x, y - pred)
        pred = pred + lr * stump(x)
        mses.append(float(((y - pred) ** 2).mean()))
    return pred, mses`,
    });

  add("python-ml/pytorch-tensors",
    {
      t: "Gradients of MSE by hand (what autograd computes)",
      prompt: R`<p>PyTorch's <code>loss.backward()</code> fills <code>w.grad</code> and <code>b.grad</code>. Do the same maths with NumPy: write <code>mse_grads(X, y, w, b)</code> for the model <code>pred = X @ w + b</code> and loss <code>mean((pred - y)**2)</code>, returning <code>(loss, grad_w, grad_b)</code> where <code>grad_w = 2/n * X.T @ (pred - y)</code> and <code>grad_b = 2/n * sum(pred - y)</code>.</p>
<p>Example: with <code>X = [[1.], [2.]]</code>, <code>y = [2., 4.]</code>, <code>w = [0.]</code>, <code>b = 0.</code>, the result is <code>(10.0, [-10.], -6.0)</code>.</p>`,
      starter: R`import numpy as np

def mse_grads(X, y, w, b):
    """Loss and gradients of mean squared error for a linear model."""
    pred = X @ w + b
    loss = ((pred - y) ** 2).mean()
    return loss, np.zeros_like(w), 0.0`,
      tests: R`import numpy as np
loss, gw, gb = mse_grads(np.array([[1.], [2.]]), np.array([2., 4.]), np.array([0.]), 0.)
assert np.isclose(loss, 10.0) and np.allclose(gw, [-10.]) and np.isclose(gb, -6.0), f"example, got {(loss, gw, gb)}"
rng = np.random.default_rng(0)
X, y = rng.normal(size=(20, 3)), rng.normal(size=20)
w, b = rng.normal(size=3), 0.3
loss, gw, gb = mse_grads(X, y, w, b)
eps = 1e-6
num_w = np.array([(mse_grads(X, y, w + eps * e, b)[0] - mse_grads(X, y, w - eps * e, b)[0]) / (2 * eps) for e in np.eye(3)])
num_b = (mse_grads(X, y, w, b + eps)[0] - mse_grads(X, y, w, b - eps)[0]) / (2 * eps)
assert np.allclose(gw, num_w, atol=1e-5), "grad_w matches a finite-difference check"
assert np.isclose(gb, num_b, atol=1e-5), "grad_b matches a finite-difference check"`,
      hint: "Let err = pred - y and n = len(y); both gradients are 2/n times something built from err.",
      solution: R`import numpy as np

def mse_grads(X, y, w, b):
    """Loss and gradients of mean squared error for a linear model."""
    n = len(y)
    err = X @ w + b - y
    loss = float((err ** 2).mean())
    grad_w = 2 / n * X.T @ err
    grad_b = float(2 / n * err.sum())
    return loss, grad_w, grad_b`,
    },
    {
      t: "Fit a line with gradient descent",
      prompt: R`<p>Write <code>fit_linear(X, y, lr=0.1, steps=500)</code> that starts from <code>w = zeros(d)</code> and <code>b = 0.0</code> and repeats the update <code>w -= lr * grad_w</code>, <code>b -= lr * grad_b</code> using the MSE gradients (<code>grad_w = 2/n * X.T @ err</code>, <code>grad_b = 2/n * err.sum()</code> with <code>err = X @ w + b - y</code>). Return <code>(w, b, losses)</code> where <code>losses</code> holds the loss <em>before</em> each update. This is the loop that <code>optimizer.step()</code> runs for you.</p>
<p>Example: on data generated from <code>y = 3x - 2</code>, the result is close to <code>w = [3.]</code>, <code>b = -2.</code>.</p>`,
      starter: R`import numpy as np

def fit_linear(X, y, lr=0.1, steps=500):
    """Gradient descent for linear regression; returns (w, b, losses)."""
    w, b = np.zeros(X.shape[1]), 0.0
    return w, b, []`,
      tests: R`import numpy as np
rng = np.random.default_rng(1)
x = rng.uniform(-1, 1, size=(100, 1))
y = 3 * x[:, 0] - 2
w, b, losses = fit_linear(x, y)
assert np.allclose(w, [3.0], atol=1e-2) and abs(b + 2.0) < 1e-2, f"should recover w=3, b=-2, got {w}, {b}"
assert len(losses) == 500 and losses[0] > losses[-1], "one loss per step, decreasing overall"
X2 = rng.normal(size=(200, 3)); true_w = np.array([1.0, -2.0, 0.5])
w2, b2, _ = fit_linear(X2, X2 @ true_w + 0.7, lr=0.1, steps=800)
assert np.allclose(w2, true_w, atol=1e-2) and abs(b2 - 0.7) < 1e-2, "works with several features"
_, _, l_small = fit_linear(x, y, lr=0.01, steps=10)
assert len(l_small) == 10, "steps controls the number of updates"`,
      hint: "Inside the loop: err = X @ w + b - y; record (err ** 2).mean(); then update w and b.",
      solution: R`import numpy as np

def fit_linear(X, y, lr=0.1, steps=500):
    """Gradient descent for linear regression; returns (w, b, losses)."""
    n, d = X.shape
    w, b = np.zeros(d), 0.0
    losses = []
    for _ in range(steps):
        err = X @ w + b - y
        losses.append(float((err ** 2).mean()))
        w = w - lr * (2 / n) * (X.T @ err)
        b = b - lr * (2 / n) * err.sum()
    return w, float(b), losses`,
    });

  add("python-ml/pytorch-training",
    {
      t: "A DataLoader-style mini-batch iterator",
      prompt: R`<p>Write a generator <code>iterate_minibatches(X, y, batch_size, shuffle=True, seed=0, drop_last=False)</code> that yields <code>(X_batch, y_batch)</code> pairs like <code>torch.utils.data.DataLoader</code>. With <code>shuffle=True</code> use <code>np.random.default_rng(seed).permutation</code> for the order; otherwise keep the original order. With <code>drop_last=True</code> skip a final batch smaller than <code>batch_size</code>.</p>
<p>Example: 10 examples with <code>batch_size=4</code> give batches of sizes 4, 4, 2 (or 4, 4 with <code>drop_last=True</code>).</p>`,
      starter: R`import numpy as np

def iterate_minibatches(X, y, batch_size, shuffle=True, seed=0, drop_last=False):
    """Yield (X_batch, y_batch) pairs."""
    yield X, y`,
      tests: R`import numpy as np
X = np.arange(20).reshape(10, 2); y = np.arange(10)
sizes = [len(xb) for xb, _ in iterate_minibatches(X, y, 4)]
assert sizes == [4, 4, 2], f"example, got {sizes}"
assert [len(xb) for xb, _ in iterate_minibatches(X, y, 4, drop_last=True)] == [4, 4], "drop_last skips the short batch"
seen = np.concatenate([yb for _, yb in iterate_minibatches(X, y, 3, seed=5)])
assert sorted(seen.tolist()) == list(range(10)), "each example appears exactly once per epoch"
assert seen.tolist() != list(range(10)), "shuffle=True changes the order"
for xb, yb in iterate_minibatches(X, y, 3, seed=5):
    assert (xb[:, 0] // 2 == yb).all(), "features stay paired with labels"
a = [yb.tolist() for _, yb in iterate_minibatches(X, y, 3, seed=9)]
b = [yb.tolist() for _, yb in iterate_minibatches(X, y, 3, seed=9)]
assert a == b, "the same seed gives the same batches"
ordered = np.concatenate([yb for _, yb in iterate_minibatches(X, y, 4, shuffle=False)])
assert ordered.tolist() == list(range(10)), "shuffle=False keeps the order"`,
      hint: "Build an index array (shuffled or np.arange), then step through it with range(0, n, batch_size) and index X and y.",
      solution: R`import numpy as np

def iterate_minibatches(X, y, batch_size, shuffle=True, seed=0, drop_last=False):
    """Yield (X_batch, y_batch) pairs."""
    n = len(X)
    idx = np.random.default_rng(seed).permutation(n) if shuffle else np.arange(n)
    for start in range(0, n, batch_size):
        batch = idx[start:start + batch_size]
        if drop_last and len(batch) < batch_size:
            break
        yield X[batch], y[batch]`,
    },
    {
      t: "Gradient clipping by global norm",
      prompt: R`<p><code>torch.nn.utils.clip_grad_norm_</code> rescales all gradients together when their combined L2 norm is too large, which prevents exploding updates. Write <code>clip_by_global_norm(grads, max_norm)</code> where <code>grads</code> is a list of NumPy arrays. Compute <code>total = sqrt(sum of squares of every element of every array)</code>. If <code>total &gt; max_norm</code>, multiply every array by <code>max_norm / total</code>. Return <code>(new_grads, total)</code> without modifying the input arrays.</p>
<p>Example: <code>clip_by_global_norm([np.array([3., 0.]), np.array([4.])], 1.0)</code> returns arrays <code>[0.6, 0.]</code> and <code>[0.8]</code> with total <code>5.0</code>.</p>`,
      starter: R`import numpy as np

def clip_by_global_norm(grads, max_norm):
    """Scale all gradients together so their global norm is at most max_norm."""
    return [np.clip(g, -max_norm, max_norm) for g in grads], 0.0`,
      tests: R`import numpy as np
g = [np.array([3., 0.]), np.array([4.])]
new, total = clip_by_global_norm(g, 1.0)
assert np.isclose(total, 5.0), f"global norm should be 5.0, got {total}"
assert np.allclose(new[0], [0.6, 0.]) and np.allclose(new[1], [0.8]), "example: scaled by 1/5"
assert np.allclose(g[0], [3., 0.]), "the input arrays must not be modified"
small = [np.array([0.1, 0.2]), np.array([[0.1]])]
new, total = clip_by_global_norm(small, 1.0)
assert all(np.allclose(a, b) for a, b in zip(new, small)), "below the limit nothing changes"
rng = np.random.default_rng(0)
big = [rng.normal(size=(4, 4)) * 10, rng.normal(size=7) * 10]
new, _ = clip_by_global_norm(big, 2.0)
assert np.isclose(np.sqrt(sum((a ** 2).sum() for a in new)), 2.0), "after clipping the global norm equals max_norm"
assert np.allclose(new[0] / big[0], new[1][0] / big[1][0]), "every array is scaled by the same factor (direction kept)"`,
      hint: "total = np.sqrt(sum((g ** 2).sum() for g in grads)); return [g * scale for g in grads] which creates new arrays.",
      solution: R`import numpy as np

def clip_by_global_norm(grads, max_norm):
    """Scale all gradients together so their global norm is at most max_norm."""
    total = float(np.sqrt(sum(float((g ** 2).sum()) for g in grads)))
    scale = max_norm / total if total > max_norm else 1.0
    return [g * scale for g in grads], total`,
    });

  add("python-ml/tf-jax",
    {
      t: "A numerical gradient checker",
      prompt: R`<p><code>jax.grad(f)</code> returns a function that computes the gradient of a scalar function. Write the numerical version used to test such gradients: <code>numerical_grad(f, x, eps=1e-5)</code> returns an array the shape of <code>x</code> whose entry <code>i</code> is <code>(f(x + eps*e_i) - f(x - eps*e_i)) / (2*eps)</code> (central differences), where <code>e_i</code> is the unit vector for that entry. It must not modify <code>x</code>.</p>
<p>Example: for <code>f = lambda v: (v ** 2).sum()</code> and <code>x = [1., -2.]</code> the result is close to <code>[2., -4.]</code>.</p>`,
      starter: R`import numpy as np

def numerical_grad(f, x, eps=1e-5):
    """Central-difference gradient of scalar f at x."""
    return np.zeros_like(x)`,
      tests: R`import numpy as np
x = np.array([1., -2.])
g = numerical_grad(lambda v: (v ** 2).sum(), x)
assert np.allclose(g, [2., -4.], atol=1e-6), f"example, got {g}"
assert np.allclose(x, [1., -2.]), "x must not be modified"
W = np.array([[1., 2.], [3., 4.]])
gW = numerical_grad(lambda m: np.sin(m).sum(), W)
assert gW.shape == (2, 2) and np.allclose(gW, np.cos(W), atol=1e-6), "works for matrices: d/dm sum(sin m) = cos m"
v = np.array([0.5, 1.5, -1.0])
assert np.allclose(numerical_grad(lambda z: np.log(np.exp(z).sum()), v), np.exp(v) / np.exp(v).sum(), atol=1e-6), "gradient of logsumexp is softmax"`,
      hint: "Copy x to float, then for each index (np.ndindex(x.shape)) add and subtract eps at that position on copies.",
      solution: R`import numpy as np

def numerical_grad(f, x, eps=1e-5):
    """Central-difference gradient of scalar f at x."""
    x = np.asarray(x, dtype=float)
    grad = np.zeros_like(x)
    for i in np.ndindex(x.shape):
        plus, minus = x.copy(), x.copy()
        plus[i] += eps
        minus[i] -= eps
        grad[i] = (f(plus) - f(minus)) / (2 * eps)
    return grad`,
    },
    {
      t: "vmap: write per-example, run per-batch",
      prompt: R`<p><code>jax.vmap(f)</code> turns a function written for one example into one that maps over a batch along the leading axis. Write a higher-order function <code>vmap(f)</code> that returns a new function <code>g(*arrays)</code> which calls <code>f</code> on the i-th slice of every argument and stacks the results with <code>np.stack</code>. Raise <code>ValueError</code> if the arguments' leading sizes differ. (Real vmap vectorises instead of looping, but the contract is the same.)</p>
<p>Example: <code>vmap(lambda a, b: a @ b)(A, B)</code> with <code>A</code> and <code>B</code> of shape <code>(4, 3)</code> returns the 4 row-wise dot products, shape <code>(4,)</code>.</p>`,
      starter: R`import numpy as np

def vmap(f):
    """Map f over the leading axis of every argument and stack the results."""
    return f`,
      tests: R`import numpy as np
rng = np.random.default_rng(0)
A, B = rng.normal(size=(4, 3)), rng.normal(size=(4, 3))
out = vmap(lambda a, b: a @ b)(A, B)
assert out.shape == (4,) and np.allclose(out, (A * B).sum(axis=1)), "example: row-wise dot products"
M = rng.normal(size=(5, 2, 2))
inv = vmap(np.linalg.inv)(M)
assert inv.shape == (5, 2, 2) and np.allclose(inv @ M, np.eye(2)), "works for matrix-valued outputs"
norms = vmap(lambda v: np.linalg.norm(v))(A)
assert np.allclose(norms, np.linalg.norm(A, axis=1)), "single argument"
try:
    vmap(lambda a, b: a @ b)(A, B[:3])
except ValueError:
    pass
else:
    raise AssertionError("different batch sizes should raise ValueError")`,
      hint: "Inside the returned function, check {len(a) for a in arrays}, then np.stack([f(*(a[i] for a in arrays)) for i in range(n)]).",
      solution: R`import numpy as np

def vmap(f):
    """Map f over the leading axis of every argument and stack the results."""
    def batched(*arrays):
        sizes = {len(a) for a in arrays}
        if len(sizes) != 1:
            raise ValueError(f"leading axes differ: {sorted(sizes)}")
        n = sizes.pop()
        return np.stack([f(*(a[i] for a in arrays)) for i in range(n)])
    return batched`,
    });

  add("python-ml/huggingface",
    {
      t: "Pad a batch like a tokenizer does",
      prompt: R`<p>Write <code>pad_batch(batch_ids, pad_id=0, side="right")</code> that mimics <code>tokenizer(..., padding=True)</code>: given a list of token-id lists, return a dict with <code>"input_ids"</code> and <code>"attention_mask"</code> (lists of lists, all as long as the longest sequence). With <code>side="left"</code> the padding goes at the start, which is what decoder-only models need for batched generation. Raise <code>ValueError</code> for any other side.</p>
<p>Example: <code>pad_batch([[5, 6, 7], [8]], side="left")</code> returns <code>{"input_ids": [[5, 6, 7], [0, 0, 8]], "attention_mask": [[1, 1, 1], [0, 0, 1]]}</code>.</p>`,
      starter: R`def pad_batch(batch_ids, pad_id=0, side="right"):
    """Pad token id lists to equal length and build attention masks."""
    return {"input_ids": batch_ids, "attention_mask": []}`,
      tests: R`assert pad_batch([[5, 6, 7], [8]], side="left") == {"input_ids": [[5, 6, 7], [0, 0, 8]], "attention_mask": [[1, 1, 1], [0, 0, 1]]}, "example"
assert pad_batch([[5, 6, 7], [8]]) == {"input_ids": [[5, 6, 7], [8, 0, 0]], "attention_mask": [[1, 1, 1], [1, 0, 0]]}, "right padding is the default"
assert pad_batch([[1], [2]], pad_id=99) == {"input_ids": [[1], [2]], "attention_mask": [[1], [1]]}, "equal lengths need no padding"
assert pad_batch([[1, 2], []], pad_id=-1)["input_ids"] == [[1, 2], [-1, -1]], "custom pad id"
assert pad_batch([]) == {"input_ids": [], "attention_mask": []}, "empty batch"
batch = [[1], [2, 3]]
pad_batch(batch)
assert batch == [[1], [2, 3]], "do not modify the input lists"
try:
    pad_batch([[1]], side="middle")
except ValueError:
    pass
else:
    raise AssertionError("an unknown side should raise ValueError")`,
      hint: "For each sequence, n_pad = longest - len(seq); build [pad_id] * n_pad and put it before or after a copy of the sequence.",
      solution: R`def pad_batch(batch_ids, pad_id=0, side="right"):
    """Pad token id lists to equal length and build attention masks."""
    if side not in ("left", "right"):
        raise ValueError("side must be 'left' or 'right'")
    longest = max((len(s) for s in batch_ids), default=0)
    ids, masks = [], []
    for seq in batch_ids:
        n_pad = longest - len(seq)
        pad, ones = [pad_id] * n_pad, [1] * len(seq)
        if side == "right":
            ids.append(list(seq) + pad)
            masks.append(ones + [0] * n_pad)
        else:
            ids.append(pad + list(seq))
            masks.append([0] * n_pad + ones)
    return {"input_ids": ids, "attention_mask": masks}`,
    },
    {
      t: "One step of BPE training",
      prompt: R`<p>Byte-pair encoding learns its vocabulary by repeatedly merging the most frequent adjacent pair of symbols. Write <code>bpe_merge_step(words)</code> where <code>words</code> maps a word (as a tuple of symbols) to its corpus frequency. Count every adjacent pair weighted by frequency, pick the most frequent (ties: the lexicographically smallest pair), and return <code>(pair, new_words)</code> where every occurrence of that pair is merged into one symbol (left to right, non-overlapping). Return <code>(None, words)</code> if no pair exists.</p>
<p>Example: <code>bpe_merge_step({("l", "o", "w"): 5, ("l", "o", "g"): 2})</code> returns <code>(("l", "o"), {("lo", "w"): 5, ("lo", "g"): 2})</code>.</p>`,
      starter: R`from collections import Counter

def bpe_merge_step(words):
    """Merge the most frequent adjacent symbol pair; return (pair, new_words)."""
    pairs = Counter()
    return None, words`,
      tests: R`assert bpe_merge_step({("l", "o", "w"): 5, ("l", "o", "g"): 2}) == (("l", "o"), {("lo", "w"): 5, ("lo", "g"): 2}), "example"
pair, new = bpe_merge_step({("a", "a", "a"): 1})
assert pair == ("a", "a") and new == {("aa", "a"): 1}, "merge left to right without overlap"
pair, _ = bpe_merge_step({("x", "y"): 3, ("b", "c"): 3})
assert pair == ("b", "c"), "ties go to the lexicographically smallest pair"
pair, _ = bpe_merge_step({("t", "h", "e"): 10, ("h", "e", "y"): 1, ("t", "h"): 1})
assert pair == ("h", "e"), "frequencies are weighted: (h, e) occurs 11 times, (t, h) 11 times, tie broken by order"
assert bpe_merge_step({("a",): 4}) == (None, {("a",): 4}), "no pairs left"`,
      hint: "Count pairs with zip(word, word[1:]) times the frequency; choose with min(pairs, key=lambda p: (-pairs[p], p)); rebuild each word with a while loop over its symbols.",
      solution: R`from collections import Counter

def bpe_merge_step(words):
    """Merge the most frequent adjacent symbol pair; return (pair, new_words)."""
    pairs = Counter()
    for word, freq in words.items():
        for a, b in zip(word, word[1:]):
            pairs[(a, b)] += freq
    if not pairs:
        return None, words
    best = min(pairs, key=lambda p: (-pairs[p], p))
    merged = best[0] + best[1]
    new_words = {}
    for word, freq in words.items():
        out, i = [], 0
        while i < len(word):
            if i + 1 < len(word) and (word[i], word[i + 1]) == best:
                out.append(merged)
                i += 2
            else:
                out.append(word[i])
                i += 1
        key = tuple(out)
        new_words[key] = new_words.get(key, 0) + freq
    return best, new_words`,
    });

  add("python-ml/llm-sdks",
    {
      t: "Estimate the cost of a call",
      prompt: R`<p>Every response carries a <code>usage</code> block. Write <code>estimate_cost(usage, prices)</code> where <code>usage</code> has <code>input_tokens</code>, <code>output_tokens</code> and optionally <code>cache_read_input_tokens</code>, and <code>prices</code> gives USD per million tokens for <code>"input"</code>, <code>"output"</code> and optionally <code>"cache_read"</code> (default: 10% of the input price). Return the total cost in USD rounded to 6 decimals.</p>
<p>Example: <code>estimate_cost({"input_tokens": 1000, "output_tokens": 500}, {"input": 3.0, "output": 15.0})</code> returns <code>0.0105</code>.</p>`,
      starter: R`def estimate_cost(usage, prices):
    """USD cost of one call from its usage block and per-million prices."""
    return usage["input_tokens"] * prices["input"]`,
      tests: R`assert estimate_cost({"input_tokens": 1000, "output_tokens": 500}, {"input": 3.0, "output": 15.0}) == 0.0105, "example"
u = {"input_tokens": 2000, "output_tokens": 100, "cache_read_input_tokens": 100000}
assert estimate_cost(u, {"input": 3.0, "output": 15.0}) == 0.0375, "cache reads default to 10% of the input price"
assert estimate_cost(u, {"input": 3.0, "output": 15.0, "cache_read": 0.0}) == 0.0075, "an explicit cache_read price wins"
assert estimate_cost({"input_tokens": 0, "output_tokens": 0}, {"input": 1, "output": 1}) == 0.0, "no tokens cost nothing"
assert estimate_cost({"input_tokens": 1, "output_tokens": 0, "cache_read_input_tokens": None}, {"input": 1.0, "output": 1.0}) == 0.000001, "None counts as zero"`,
      hint: "Divide each token count by 1_000_000 before multiplying by its price; usage.get('cache_read_input_tokens') or 0 handles missing and None.",
      solution: R`def estimate_cost(usage, prices):
    """USD cost of one call from its usage block and per-million prices."""
    per_m = 1_000_000
    cache_price = prices.get("cache_read", prices["input"] * 0.1)
    cost = (
        usage.get("input_tokens", 0) / per_m * prices["input"]
        + usage.get("output_tokens", 0) / per_m * prices["output"]
        + (usage.get("cache_read_input_tokens") or 0) / per_m * cache_price
    )
    return round(cost, 6)`,
    },
    {
      t: "Execute tool calls and build tool results",
      prompt: R`<p>When a model stops with <code>stop_reason == "tool_use"</code>, its <code>content</code> list contains blocks like <code>{"type": "tool_use", "id": "t1", "name": "add", "input": {"a": 1, "b": 2}}</code> mixed with text blocks. Write <code>run_tool_calls(content, tools)</code> that, for each <code>tool_use</code> block in order, calls <code>tools[name](**input)</code> and returns a list of <code>{"type": "tool_result", "tool_use_id": id, "content": str(result)}</code>. If the tool is unknown or raises, the result has <code>"content": "Error: ..."</code> and <code>"is_error": True</code> so the model can recover instead of your program crashing.</p>
<p>Example: the block above with <code>tools = {"add": lambda a, b: a + b}</code> gives <code>[{"type": "tool_result", "tool_use_id": "t1", "content": "3"}]</code>.</p>`,
      starter: R`def run_tool_calls(content, tools):
    """Run every tool_use block and return tool_result blocks."""
    return [tools[b["name"]](**b["input"]) for b in content]`,
      tests: R`tools = {"add": lambda a, b: a + b, "boom": lambda: 1 / 0}
content = [
    {"type": "text", "text": "Let me compute that."},
    {"type": "tool_use", "id": "t1", "name": "add", "input": {"a": 1, "b": 2}},
    {"type": "tool_use", "id": "t2", "name": "boom", "input": {}},
    {"type": "tool_use", "id": "t3", "name": "missing", "input": {}},
]
out = run_tool_calls(content, tools)
assert out[0] == {"type": "tool_result", "tool_use_id": "t1", "content": "3"}, f"example, got {out[0]}"
assert len(out) == 3, "text blocks are skipped, one result per tool_use"
assert out[1]["tool_use_id"] == "t2" and out[1]["is_error"] is True and out[1]["content"].startswith("Error"), "exceptions become error results"
assert out[2]["is_error"] is True and "missing" in out[2]["content"], "unknown tools become error results naming the tool"
assert "is_error" not in out[0], "successful results have no is_error key"
assert run_tool_calls([{"type": "text", "text": "done"}], tools) == [], "no tool calls"`,
      hint: "Skip blocks whose type is not 'tool_use'; wrap the call in try/except Exception and build the error dict there.",
      solution: R`def run_tool_calls(content, tools):
    """Run every tool_use block and return tool_result blocks."""
    results = []
    for block in content:
        if block.get("type") != "tool_use":
            continue
        base = {"type": "tool_result", "tool_use_id": block["id"]}
        fn = tools.get(block["name"])
        if fn is None:
            results.append({**base, "content": f"Error: unknown tool {block['name']}", "is_error": True})
            continue
        try:
            results.append({**base, "content": str(fn(**block.get("input", {})))})
        except Exception as e:
            results.append({**base, "content": f"Error: {type(e).__name__}: {e}", "is_error": True})
    return results`,
    });

  add("python-ml/llm-frameworks",
    {
      t: "Chunk text for retrieval",
      prompt: R`<p>RAG frameworks split documents into overlapping chunks before embedding them. Write <code>chunk_words(text, size=200, overlap=50)</code> that splits the text on whitespace and returns chunks of <code>size</code> words joined by single spaces, each starting <code>size - overlap</code> words after the previous one. Stop once a chunk reaches the last word. Raise <code>ValueError</code> unless <code>0 &lt;= overlap &lt; size</code>.</p>
<p>Example: <code>chunk_words("a b c d e f g", size=3, overlap=1)</code> returns <code>["a b c", "c d e", "e f g"]</code>.</p>`,
      starter: R`def chunk_words(text, size=200, overlap=50):
    """Overlapping word chunks."""
    words = text.split()
    return [" ".join(words[i:i + size]) for i in range(0, len(words), size)]`,
      tests: R`assert chunk_words("a b c d e f g", size=3, overlap=1) == ["a b c", "c d e", "e f g"], "example"
assert chunk_words("a b c d e f", size=3, overlap=1) == ["a b c", "c d e", "e f"], "the last chunk may be shorter"
assert chunk_words("one two", size=5, overlap=2) == ["one two"], "short text is one chunk"
assert chunk_words("   ", size=3, overlap=0) == [], "no words, no chunks"
assert chunk_words("a b c d", size=2, overlap=0) == ["a b", "c d"], "overlap 0"
for bad in ((3, 3), (3, -1)):
    try:
        chunk_words("a b c", size=bad[0], overlap=bad[1])
    except ValueError:
        pass
    else:
        raise AssertionError(f"size, overlap = {bad} should raise ValueError")`,
      hint: "step = size - overlap; loop start over range(0, len(words), step) and break after the chunk that reaches the end.",
      solution: R`def chunk_words(text, size=200, overlap=50):
    """Overlapping word chunks."""
    if not 0 <= overlap < size:
        raise ValueError("need 0 <= overlap < size")
    words = text.split()
    step = size - overlap
    chunks = []
    for start in range(0, len(words), step):
        chunks.append(" ".join(words[start:start + size]))
        if start + size >= len(words):
            break
    return chunks`,
    },
    {
      t: "A tiny LangGraph-style state machine",
      prompt: R`<p>LangGraph runs nodes that read a shared state and return updates, following edges until <code>END</code>. Write <code>run_graph(nodes, edges, start, state, max_steps=20)</code>:</p>
<ul><li><code>nodes</code> maps a name to a function <code>f(state) -&gt; dict</code> of updates, merged into a copy of the state</li>
<li><code>edges</code> maps a name to either the next node name (a string) or a function <code>g(state) -&gt; name</code> (a conditional edge); the special name <code>"END"</code> stops</li>
<li>return <code>(final_state, path)</code> where <code>path</code> lists the visited node names; raise <code>RuntimeError</code> after <code>max_steps</code> nodes to stop infinite loops</li></ul>
<p>Example: an agent that calls <code>"tool"</code> until <code>state["done"]</code> becomes true visits <code>["agent", "tool", "agent"]</code>.</p>`,
      starter: R`def run_graph(nodes, edges, start, state, max_steps=20):
    """Run a state graph from start until END; return (state, path)."""
    return state, [start]`,
      tests: R`def agent(s):
    return {"done": s["calls"] >= 1}
def tool(s):
    return {"calls": s["calls"] + 1}
nodes = {"agent": agent, "tool": tool}
edges = {"agent": lambda s: "END" if s["done"] else "tool", "tool": "agent"}
init = {"calls": 0, "done": False}
final, path = run_graph(nodes, edges, "agent", init)
assert path == ["agent", "tool", "agent"], f"example path, got {path}"
assert final == {"calls": 1, "done": True}, f"final state, got {final}"
assert init == {"calls": 0, "done": False}, "the initial state must not be modified"
final, path = run_graph({"a": lambda s: {"x": 1}}, {"a": "END"}, "a", {})
assert path == ["a"] and final == {"x": 1}, "a single node"
try:
    run_graph({"loop": lambda s: {}}, {"loop": "loop"}, "loop", {}, max_steps=5)
except RuntimeError:
    pass
else:
    raise AssertionError("an infinite loop should raise RuntimeError after max_steps")`,
      hint: "Loop: append the node to path, merge its updates with {**state, **update}, then look up the edge; call it if callable(edge).",
      solution: R`def run_graph(nodes, edges, start, state, max_steps=20):
    """Run a state graph from start until END; return (state, path)."""
    state = dict(state)
    path, current = [], start
    while current != "END":
        if len(path) >= max_steps:
            raise RuntimeError(f"exceeded {max_steps} steps")
        path.append(current)
        state = {**state, **nodes[current](state)}
        edge = edges[current]
        current = edge(state) if callable(edge) else edge
    return state, path`,
    });

  add("python-ml/serving",
    {
      t: "A token-bucket rate limiter",
      prompt: R`<p>Model APIs protect themselves with rate limits. Write a class <code>TokenBucket(rate, capacity, clock)</code>: the bucket starts full with <code>capacity</code> tokens and refills at <code>rate</code> tokens per second (never above capacity). <code>allow(cost=1)</code> refills according to the time passed since the last call (read from the injected <code>clock()</code>, a function returning seconds), and if at least <code>cost</code> tokens are available it removes them and returns <code>True</code>; otherwise it returns <code>False</code>.</p>
<p>Example: with <code>rate=1</code>, <code>capacity=2</code>, two calls at time 0 are allowed, the third is refused, and one more is allowed at time 1.</p>`,
      starter: R`class TokenBucket:
    def __init__(self, rate, capacity, clock):
        self.rate, self.capacity, self.clock = rate, capacity, clock

    def allow(self, cost=1):
        return True`,
      tests: R`now = [0.0]
clock = lambda: now[0]
b = TokenBucket(rate=1, capacity=2, clock=clock)
assert b.allow() and b.allow(), "two requests fit in a full bucket"
assert not b.allow(), "the third is refused"
now[0] = 1.0
assert b.allow(), "one token refilled after one second"
assert not b.allow(), "and only one"
now[0] = 100.0
assert b.allow(cost=2) and not b.allow(), "refill never exceeds capacity"
now[0] = 101.5
assert not b.allow(cost=2), "1.5 tokens are not enough for cost 2"
now[0] = 102.0
assert b.allow(cost=2), "2 tokens after two seconds"`,
      hint: "Store tokens and last; in allow: elapsed = clock() - last, tokens = min(capacity, tokens + elapsed * rate), update last, then compare with cost.",
      solution: R`class TokenBucket:
    def __init__(self, rate, capacity, clock):
        self.rate, self.capacity, self.clock = rate, capacity, clock
        self.tokens = float(capacity)
        self.last = clock()

    def allow(self, cost=1):
        now = self.clock()
        self.tokens = min(self.capacity, self.tokens + (now - self.last) * self.rate)
        self.last = now
        if self.tokens >= cost:
            self.tokens -= cost
            return True
        return False`,
    },
    {
      t: "Validate a request like FastAPI",
      prompt: R`<p>FastAPI validates the JSON body before your handler runs and answers <code>422</code> with a list of errors. Write <code>handle_generate(body)</code> that returns <code>(status, payload)</code>:</p>
<ul><li><code>prompt</code>: required non-empty string</li>
<li><code>max_tokens</code>: optional int from 1 to 4096, default 256 (bools rejected)</li>
<li><code>temperature</code>: optional number from 0 to 2, default 1.0 (bools rejected)</li></ul>
<p>If anything is wrong return <code>(422, {"errors": [...]})</code> with one message per bad field, each message starting with the field name. Otherwise return <code>(200, {"prompt": ..., "max_tokens": ..., "temperature": ...})</code> with defaults filled in. A body that is not a dict gives <code>(400, {"errors": ["body must be a JSON object"]})</code>.</p>
<p>Example: <code>handle_generate({"prompt": "Hi"})</code> returns <code>(200, {"prompt": "Hi", "max_tokens": 256, "temperature": 1.0})</code>.</p>`,
      starter: R`def handle_generate(body):
    """Validate a /generate request body; return (status, payload)."""
    return 200, body`,
      tests: R`assert handle_generate({"prompt": "Hi"}) == (200, {"prompt": "Hi", "max_tokens": 256, "temperature": 1.0}), "example"
assert handle_generate({"prompt": "x", "max_tokens": 10, "temperature": 0}) == (200, {"prompt": "x", "max_tokens": 10, "temperature": 0}), "explicit values are kept"
status, payload = handle_generate({"max_tokens": 0, "temperature": "hot"})
assert status == 422, "bad fields give 422"
errs = payload["errors"]
assert len(errs) == 3 and {e.split()[0].strip(":") for e in errs} == {"prompt", "max_tokens", "temperature"}, f"one error per bad field, got {errs}"
assert handle_generate({"prompt": "x", "max_tokens": True})[0] == 422, "bools are not ints here"
assert handle_generate({"prompt": "x", "max_tokens": 5000})[0] == 422, "max_tokens above 4096"
assert handle_generate({"prompt": "x", "temperature": 2.5})[0] == 422, "temperature above 2"
assert handle_generate(["not", "a", "dict"]) == (400, {"errors": ["body must be a JSON object"]}), "non-object body"`,
      hint: "Collect error strings in a list as you check each field; decide the status at the end.",
      solution: R`def handle_generate(body):
    """Validate a /generate request body; return (status, payload)."""
    if not isinstance(body, dict):
        return 400, {"errors": ["body must be a JSON object"]}
    errors = []
    prompt = body.get("prompt")
    if not isinstance(prompt, str) or not prompt:
        errors.append("prompt: required non-empty string")
    max_tokens = body.get("max_tokens", 256)
    if isinstance(max_tokens, bool) or not isinstance(max_tokens, int) or not 1 <= max_tokens <= 4096:
        errors.append("max_tokens: must be an int from 1 to 4096")
    temperature = body.get("temperature", 1.0)
    if isinstance(temperature, bool) or not isinstance(temperature, (int, float)) or not 0 <= temperature <= 2:
        errors.append("temperature: must be a number from 0 to 2")
    if errors:
        return 422, {"errors": errors}
    return 200, {"prompt": prompt, "max_tokens": max_tokens, "temperature": temperature}`,
    });

  add("python-ml/mlops-libs",
    {
      t: "A minimal experiment tracker",
      prompt: R`<p>MLflow and W&amp;B record parameters and metrics per run. Write a class <code>Run(name)</code> with <code>log_param(key, value)</code>, <code>log_metric(key, value, step)</code> and <code>history(key)</code> (the list of <code>(step, value)</code> pairs sorted by step), plus <code>params</code> (a dict). Then write <code>best_run(runs, metric, mode="max")</code> that compares the <em>last</em> logged value (highest step) of <code>metric</code> in each run and returns the best run's name; runs that never logged the metric are skipped, and if none did return <code>None</code>.</p>
<p>Example: if run <code>"a"</code> ends with <code>val_acc = 0.81</code> and run <code>"b"</code> with <code>0.86</code>, <code>best_run([a, b], "val_acc")</code> returns <code>"b"</code>.</p>`,
      starter: R`class Run:
    def __init__(self, name):
        self.name = name

def best_run(runs, metric, mode="max"):
    return runs[0].name`,
      tests: R`a, b, c = Run("a"), Run("b"), Run("c")
a.log_param("lr", 3e-4)
assert a.params == {"lr": 3e-4}, "params are stored"
for step, v in [(1, 0.6), (3, 0.81), (2, 0.9)]:
    a.log_metric("val_acc", v, step)
assert a.history("val_acc") == [(1, 0.6), (2, 0.9), (3, 0.81)], "history sorted by step"
b.log_metric("val_acc", 0.86, 1)
c.log_metric("loss", 0.1, 1)
assert best_run([a, b, c], "val_acc") == "b", "compare the last value (step 3 of a is 0.81)"
a.log_metric("loss", 0.3, 5); b.log_metric("loss", 0.2, 5)
assert best_run([a, b, c], "loss", mode="min") == "c", "mode=min picks the lowest"
assert best_run([c], "val_acc") is None, "no run logged the metric"
assert Run("z").history("anything") == [], "unknown metric has empty history"`,
      hint: "Keep self.metrics = {} mapping a key to a list of (step, value); the last value is max(pairs)[1] after sorting by step.",
      solution: R`class Run:
    def __init__(self, name):
        self.name = name
        self.params = {}
        self.metrics = {}

    def log_param(self, key, value):
        self.params[key] = value

    def log_metric(self, key, value, step):
        self.metrics.setdefault(key, []).append((step, value))

    def history(self, key):
        return sorted(self.metrics.get(key, []), key=lambda pair: pair[0])

    def last(self, key):
        hist = self.history(key)
        return hist[-1][1] if hist else None

def best_run(runs, metric, mode="max"):
    scored = [(run.last(metric), run.name) for run in runs if run.last(metric) is not None]
    if not scored:
        return None
    pick = max if mode == "max" else min
    return pick(scored, key=lambda pair: pair[0])[1]`,
    },
    {
      t: "Seeded random search",
      prompt: R`<p>Optuna's simplest sampler is random search. Write <code>random_search(objective, space, n_trials=50, seed=0)</code> where <code>space</code> maps a parameter name to either a list (pick one value uniformly with <code>rng.choice</code>) or a <code>(low, high)</code> tuple of floats (sample with <code>rng.uniform</code>). Use one <code>random.Random(seed)</code> for everything, sample the parameters in the order of <code>space</code>, call <code>objective(params)</code> (lower is better) for each trial, and return <code>(best_params, best_value)</code>. The same seed must reproduce the same result.</p>
<p>Example: for <code>objective = lambda p: (p["x"] - 2) ** 2</code> and <code>space = {"x": (-5.0, 5.0)}</code>, 200 trials find an <code>x</code> close to 2.</p>`,
      starter: R`import random

def random_search(objective, space, n_trials=50, seed=0):
    """Return (best_params, best_value) after n_trials random samples."""
    return {}, float("inf")`,
      tests: R`import random
best, val = random_search(lambda p: (p["x"] - 2) ** 2, {"x": (-5.0, 5.0)}, n_trials=200)
assert abs(best["x"] - 2) < 0.2 and val < 0.04, f"should find x near 2, got {best}"
space = {"lr": (1e-5, 1e-2), "layers": [1, 2, 4], "act": ["relu", "gelu"]}
seen = []
def obj(p):
    seen.append(dict(p))
    return p["lr"] * 100 + p["layers"] + (0 if p["act"] == "gelu" else 1)
r1 = random_search(obj, space, n_trials=30, seed=42)
assert len(seen) == 30, "objective called once per trial"
assert all(p["layers"] in (1, 2, 4) and p["act"] in ("relu", "gelu") and 1e-5 <= p["lr"] <= 1e-2 for p in seen), "samples stay inside the space"
assert r1[1] == min(obj_val for obj_val in [p["lr"] * 100 + p["layers"] + (0 if p["act"] == "gelu" else 1) for p in seen]), "returns the best trial"
r2 = random_search(obj, space, n_trials=30, seed=42)
assert r1 == r2, "the same seed reproduces the same result"
rng = random.Random(42)
first = {"lr": rng.uniform(1e-5, 1e-2), "layers": rng.choice([1, 2, 4]), "act": rng.choice(["relu", "gelu"])}
assert seen[0] == first, "sample parameters in the order of space with a single random.Random(seed)"`,
      hint: "rng = random.Random(seed); for a tuple use rng.uniform(*bounds), for a list rng.choice(options). Keep the best (value, params) seen so far.",
      solution: R`import random

def random_search(objective, space, n_trials=50, seed=0):
    """Return (best_params, best_value) after n_trials random samples."""
    rng = random.Random(seed)
    best_params, best_value = None, float("inf")
    for _ in range(n_trials):
        params = {}
        for name, spec in space.items():
            params[name] = rng.uniform(*spec) if isinstance(spec, tuple) else rng.choice(spec)
        value = objective(params)
        if value < best_value:
            best_params, best_value = params, value
    return best_params, best_value`,
    });

  add("python-ml/nlp-vision-libs",
    {
      t: "Extract entities with regular expressions",
      prompt: R`<p>Write <code>extract(text)</code> that returns a dict with three lists, each in order of appearance: <code>"emails"</code>, <code>"urls"</code> (starting with <code>http://</code> or <code>https://</code>, ending before whitespace, without a trailing <code>.</code>, <code>,</code> or <code>)</code>) and <code>"dates"</code> (ISO dates <code>YYYY-MM-DD</code> with month 01 to 12 and day 01 to 31). Fast deterministic extraction like this often runs before or instead of an LLM.</p>
<p>Example: <code>extract("Ping ops@x.ai by 2026-12-15, see https://x.ai/status.")</code> returns <code>{"emails": ["ops@x.ai"], "urls": ["https://x.ai/status"], "dates": ["2026-12-15"]}</code>.</p>`,
      starter: R`import re

def extract(text):
    """Find emails, URLs and ISO dates in text."""
    return {"emails": [], "urls": [], "dates": []}`,
      tests: R`assert extract("Ping ops@x.ai by 2026-12-15, see https://x.ai/status.") == {"emails": ["ops@x.ai"], "urls": ["https://x.ai/status"], "dates": ["2026-12-15"]}, "example"
r = extract("Docs (http://a.io/x?y=1) and https://b.org, dates 2025-13-01 2025-02-30 2024-02-29.")
assert r["urls"] == ["http://a.io/x?y=1", "https://b.org"], f"trailing ) and , are not part of URLs, got {r['urls']}"
assert r["dates"] == ["2025-02-30", "2024-02-29"], "month 13 is rejected (day ranges are only checked as 01-31)"
assert extract("a.b+c@mail.co.uk and d_e@f.io")["emails"] == ["a.b+c@mail.co.uk", "d_e@f.io"], "several emails"
assert extract("nothing") == {"emails": [], "urls": [], "dates": []}, "no matches"
assert extract("id 12026-01-01x")["dates"] == [], "dates must be whole tokens"`,
      hint: "Use \\b around the date pattern with (0[1-9]|1[0-2]) for months and (0[1-9]|[12]\\d|3[01]) for days; strip trailing punctuation from URL matches with rstrip('.,)').",
      solution: R`import re

EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
URL = re.compile(r"https?://\S+")
DATE = re.compile(r"\b\d{4}-(?:0[1-9]|1[0-2])-(?:0[1-9]|[12]\d|3[01])\b")

def extract(text):
    """Find emails, URLs and ISO dates in text."""
    return {
        "emails": EMAIL.findall(text),
        "urls": [u.rstrip(".,)") for u in URL.findall(text)],
        "dates": DATE.findall(text),
    }`,
    },
    {
      t: "Images as arrays: grayscale and centre crop",
      prompt: R`<p>OpenCV and Pillow images become NumPy arrays of shape <code>(height, width, 3)</code> with <code>uint8</code> values. Write two functions:</p>
<ul><li><code>to_gray(img)</code>: weighted sum <code>0.299 R + 0.587 G + 0.114 B</code> over the last axis, rounded and returned as a <code>uint8</code> array of shape <code>(H, W)</code></li>
<li><code>center_crop(img, size)</code>: the central <code>size x size</code> region (offsets <code>(H - size) // 2</code> and <code>(W - size) // 2</code>); raise <code>ValueError</code> if the image is smaller than <code>size</code> in either dimension</li></ul>
<p>Example: a pure red pixel <code>[255, 0, 0]</code> becomes gray value <code>76</code>.</p>`,
      starter: R`import numpy as np

def to_gray(img):
    """(H, W, 3) uint8 RGB to (H, W) uint8 luminance."""
    return img.mean(axis=-1)

def center_crop(img, size):
    """Central size x size crop."""
    return img[:size, :size]`,
      tests: R`import numpy as np
red = np.zeros((1, 1, 3), dtype=np.uint8); red[..., 0] = 255
g = to_gray(red)
assert g.shape == (1, 1) and g.dtype == np.uint8 and g[0, 0] == 76, f"example: red becomes 76, got {g}"
white = np.full((2, 3, 3), 255, dtype=np.uint8)
assert (to_gray(white) == 255).all(), "white stays 255 (no overflow)"
img = np.arange(5 * 6 * 3, dtype=np.uint8).reshape(5, 6, 3)
crop = center_crop(img, 3)
assert crop.shape == (3, 3, 3) and (crop == img[1:4, 1:4]).all(), "central region with floor offsets"
assert center_crop(to_gray(img), 2).shape == (2, 2), "works on 2-D images too"
try:
    center_crop(img, 6)
except ValueError:
    pass
else:
    raise AssertionError("cropping larger than the image should raise ValueError")`,
      hint: "Convert to float before the weighted sum (img @ np.array([0.299, 0.587, 0.114])), then np.round(...).astype(np.uint8). Slicing img[top:top+size, left:left+size] works for any number of channels.",
      solution: R`import numpy as np

WEIGHTS = np.array([0.299, 0.587, 0.114])

def to_gray(img):
    """(H, W, 3) uint8 RGB to (H, W) uint8 luminance."""
    gray = img.astype(float) @ WEIGHTS
    return np.clip(np.round(gray), 0, 255).astype(np.uint8)

def center_crop(img, size):
    """Central size x size crop."""
    h, w = img.shape[:2]
    if size > h or size > w:
        raise ValueError(f"cannot crop {size}x{size} from {h}x{w}")
    top, left = (h - size) // 2, (w - size) // 2
    return img[top:top + size, left:left + size]`,
    });

})();
