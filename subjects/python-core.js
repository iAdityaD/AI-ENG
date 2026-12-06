/* Subject: Core Python, part 1 (chapters 1-6). Chapters 7-10 are in python-core-2.js and 11-14 in python-core-3.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "python-core", title: "Core Python (beginner → intermediate)", icon: "Py1", group: "Foundations",
  blurb: "Python from zero, one concept at a time: running code, variables and types, operators, strings, control flow, lists, tuples, dictionaries, sets, functions, modules, files, errors, classes and iteration. Every concept has an explanation, syntax, a worked example with its output, diagrams where they help, and practice questions.",
  whyLearn: "Python is the language of AI. Everything later (NumPy, PyTorch, LangGraph, FastAPI) assumes you can read and write ordinary Python without thinking about it. This track builds that fluency properly, from the first line to classes.",
  outcomes: ["Run Python in the REPL, scripts and notebooks, and understand how it executes", "Use every built-in type correctly: numbers, booleans, None, strings, lists, tuples, dicts, sets", "Control program flow with conditions, loops and pattern matching", "Write functions with all parameter kinds, understand scope, and use lambdas and recursion", "Organise code in modules and packages and use the standard library", "Read and write files, handle errors, and write classes with inheritance and special methods"],
  chapters: [
  {
    id: "start", title: "Getting started: running Python",
    lead: "What Python is, where code runs, and the rules every line follows.",
    sections: [
      { t: "What Python is", body: `<p>Python is a high-level, general-purpose programming language created by Guido van Rossum (first released 1991). <b>High-level</b> means you describe what you want (sort this list, open this file) and Python handles memory and machine details. It is <b>interpreted</b>: you do not compile to an executable first; the Python interpreter reads your code and runs it. It is <b>dynamically typed</b>: variables do not declare a type; values carry their types. It values readability: indentation is part of the syntax, so code looks the same everywhere.</p><p>The standard interpreter is <b>CPython</b> (written in C). Version 3.12–3.14 are current in late 2026; always use Python 3 (Python 2 ended in 2020).</p>` },
      { t: "How Python executes your code", body: `<p>When you run a file, CPython first <b>compiles</b> the source into <b>bytecode</b> (simple instructions for a virtual machine, cached in <code>__pycache__</code>), then the <b>Python virtual machine</b> executes the bytecode one instruction at a time. This is why pure-Python loops are slower than C: each instruction is interpreted. Libraries like NumPy run their heavy work in compiled C, which is how Python stays fast for AI.</p>`,
        diagram: D.flow([{ t: "hello.py", s: "source code" }, { t: "Compiler", s: "parse → AST", c: "vio" }, { t: "Bytecode", s: ".pyc in __pycache__", c: "acc" }, { t: "Python VM", s: "executes instructions", c: "alt" }, { t: "Output" }]), caption: "Source → bytecode → virtual machine." },
      { t: "Three ways to run code", body: `<p><b>1. The REPL</b> (Read–Eval–Print Loop): type <code>python</code> in a terminal and try expressions interactively; results print automatically. Great for experiments. <b>2. Scripts</b>: save code in a <code>.py</code> file and run <code>python hello.py</code>; this is how real programs run. <b>3. Notebooks</b> (Jupyter, VS Code, Colab): cells of code with output, plots and notes; great for data exploration.</p>`, syntax: R`
$ python                      # start the REPL (exit with exit() or Ctrl-D)
>>> 2 + 3
5
>>> print("Hello, AI engineer")
Hello, AI engineer

$ python hello.py             # run a script file
$ python -c "print(40 + 2)"   # run one line`, lang: "sh" },
      { t: "print, comments and your first program", body: `<p><code>print()</code> writes text to the screen. It accepts several values separated by commas, inserts spaces between them, and ends with a newline; <code>sep</code> and <code>end</code> change those. A <code>#</code> starts a <b>comment</b>: Python ignores everything after it on that line. Comments should explain <i>why</i>, not repeat <i>what</i>.</p>`, code: R`
# hello.py: my first program
name = "Sunita"                    # a variable holding text
print("Hello,", name)              # values are separated by a space
print("tokens", 128, sep=": ")     # custom separator
print("no newline", end=" ... ")
print("continued")`, output: R`
Hello, Sunita
tokens: 128
no newline ... continued` },
      { t: "Statements, expressions and indentation", body: `<p>An <b>expression</b> produces a value (<code>2 + 3</code>, <code>len("abc")</code>). A <b>statement</b> performs an action (<code>x = 5</code>, <code>if</code>, <code>for</code>, <code>def</code>). A statement that introduces a block ends with a colon <code>:</code>, and the block is the following lines indented by the same amount (4 spaces by convention). Indentation is not decoration; it defines structure.</p>`, code: R`
temperature = 0.7
if temperature > 0.5:
    print("creative mode")      # inside the if block (indented)
    print("still inside")
print("always runs")            # back at the outer level`, output: R`
creative mode
still inside
always runs`, warn: "Mixing tabs and spaces, or indenting by 3 in one place and 4 in another, causes IndentationError. Configure your editor to insert 4 spaces." },
      { t: "Getting help", body: `<p><code>help(obj)</code> shows documentation, <code>dir(obj)</code> lists its attributes and methods, <code>type(obj)</code> tells you what it is. In notebooks, <code>obj?</code> shows the docstring. The official docs at docs.python.org are excellent.</p>`, code: R`
print(type(3.14))
print([m for m in dir("text") if not m.startswith("_")][:8])
help(len)`, output: R`
<class 'float'>
['capitalize', 'casefold', 'center', 'count', 'encode', 'endswith', 'expandtabs', 'find']
Help on built-in function len in module builtins: ...` },
    ],
    recall: [["What does the Python compiler produce?", "Bytecode, executed by the Python virtual machine."], ["What defines a block in Python?", "Indentation after a line ending with a colon."], ["Expression vs statement?", "An expression produces a value; a statement performs an action."], ["Three ways to run Python?", "REPL, script file, notebook."]],
  },
  {
    id: "variables", title: "Variables, numbers, booleans and operators",
    lead: "Names, values and the arithmetic and logic you will use on every line.",
    sections: [
      { t: "Variables are names for objects", body: `<p>An assignment <code>x = 42</code> creates an object (the integer 42) and binds the <b>name</b> <code>x</code> to it. A variable is a label, not a box. Assigning <code>y = x</code> makes a second label on the same object. Rebinding <code>x = 7</code> moves the label; it does not change the 42 object.</p>`,
        diagram: D.flow([[{ t: "x", c: "acc" }, { t: "y", c: "acc" }], { t: "int object 42", s: "id 0x7f…, type int", c: "alt" }]), caption: "Two names, one object. id(x) == id(y) is True." ,
        code: R`
x = 42
y = x
print(x, y, id(x) == id(y))
x = 7                      # x now labels a different object; y still labels 42
print(x, y)`, output: R`
42 42 True
7 42` },
      { t: "Naming rules and conventions", body: `<p>Names contain letters, digits and underscores, cannot start with a digit, and are case-sensitive (<code>Model</code> and <code>model</code> differ). Avoid keywords (<code>if</code>, <code>class</code>, <code>lambda</code>…) and built-in names (<code>list</code>, <code>str</code>, <code>id</code>, <code>type</code>) because shadowing them causes confusing bugs. Conventions (PEP 8): <code>snake_case</code> for variables and functions, <code>PascalCase</code> for classes, <code>UPPER_CASE</code> for constants, a leading underscore for 'internal'.</p>`, code: R`
learning_rate = 3e-4        # good
MAX_TOKENS = 4096           # constant by convention
class TextClassifier: ...   # class name
# list = [1, 2]             # bad: hides the built-in list()` },
      { t: "Numbers: int, float, complex", body: `<p><code>int</code> holds whole numbers of any size (no overflow). <code>float</code> is a 64-bit IEEE 754 number: about 15–17 significant digits and tiny rounding errors. Scientific notation: <code>3e-4</code> = 0.0003. Underscores make big numbers readable: <code>1_000_000</code>. <code>complex</code> numbers (<code>2 + 3j</code>) appear in signal processing.</p>`, code: R`
big = 2 ** 100
print(big)
print(0.1 + 0.2, 0.1 + 0.2 == 0.3)
import math
print(math.isclose(0.1 + 0.2, 0.3), round(2.675, 2), 7_000_000_000)
print(int("128"), float("3.5"), int(3.99), round(3.5), round(4.5))`, output: R`
1267650600228229401496703205376
0.30000000000000004 False
True 2.67 7000000000
128 3.5 3 4 4`, warn: "round() uses banker's rounding (to even): round(4.5) is 4. Floats cannot represent 0.1 exactly; compare with math.isclose." },
      { t: "Arithmetic operators and precedence", body: `<p><code>+ - *</code>, <code>/</code> true division (always float), <code>//</code> floor division, <code>%</code> remainder (modulo), <code>**</code> power. Precedence: <code>**</code> first, then unary minus, then <code>* / // %</code>, then <code>+ -</code>. Use parentheses when in doubt. Augmented assignment <code>x += 1</code> means <code>x = x + 1</code>.</p>`, code: R`
print(7 / 2, 7 // 2, 7 % 2, -7 // 2, 2 ** 3 ** 2, (2 ** 3) ** 2)
tokens, batch = 1050, 64
print("full batches:", tokens // batch, "left over:", tokens % batch)
steps = 0
steps += 10; steps *= 3
print(steps)`, output: R`
3.5 3 1 -4 512 64
full batches: 16 left over: 26
30`, tip: "// rounds toward negative infinity, so -7 // 2 is -4. ** is right-associative: 2 ** 3 ** 2 = 2 ** 9." },
      { t: "Booleans, comparisons and logic", body: `<p><code>True</code> and <code>False</code> are the two booleans (a subtype of int: True == 1). Comparisons <code>== != &lt; &lt;= &gt; &gt;=</code> produce booleans and can be chained: <code>0 &lt; x &lt; 1</code>. Logical operators <code>and</code>, <code>or</code>, <code>not</code> short-circuit: <code>a and b</code> does not evaluate b if a is false.</p>`, code: R`
score = 0.83
print(0.8 <= score < 0.9)                   # chained comparison
print(True + True, isinstance(True, int))
api_key = ""
print(api_key or "missing")                 # 'or' returns the first truthy operand
print(len([]) > 0 and [][0])                # short-circuit: [][0] never runs`, output: R`
True
2 True
missing
False` },
      { t: "Truthiness and None", body: `<p>Every object has a truth value. <b>Falsy</b>: <code>False</code>, <code>None</code>, <code>0</code>, <code>0.0</code>, empty string <code>""</code>, empty containers <code>[] () {} set()</code>. Everything else is truthy. <code>None</code> means 'no value' (a function that returns nothing returns None). Test it with <code>is None</code>, not <code>== None</code>.</p>`, code: R`
for v in [0, 1, "", "hi", [], [0], None]:
    print(repr(v), "->", bool(v))
result = None
print(result is None)`, output: R`
0 -> False
1 -> True
'' -> False
'hi' -> True
[] -> False
[0] -> True
None -> False
True` },
      { t: "is vs ==", body: `<p><code>==</code> compares <b>values</b>; <code>is</code> compares <b>identity</b> (same object). Use <code>is</code> only for singletons like <code>None</code>, <code>True</code>, <code>False</code>.</p>`, code: R`
a = [1, 2, 3]
b = [1, 2, 3]
c = a
print(a == b, a is b, a is c)`, output: "True False True" },
      { t: "Reading input and converting types", body: `<p><code>input()</code> always returns a string; convert with <code>int()</code>, <code>float()</code>, <code>bool()</code>, <code>str()</code>. Invalid conversions raise <code>ValueError</code>.</p>`, code: R`
age_text = "29"                       # pretend: age_text = input("Your age? ")
age = int(age_text)
print(age + 1, str(age) + "1", type(age_text), type(age))`, output: "30 291 <class 'str'> <class 'int'>" },
    ],
    pitfalls: ["Using = (assignment) when you meant == (comparison) inside a condition.", "Expecting / to give an integer: 6 / 3 is 2.0.", "Comparing floats with ==.", "Testing for None with == or relying on truthiness when 0 is a valid value."],
    recall: [["What does y = x do for objects?", "Binds y to the same object as x; no copy is made."], ["7 // 2 and -7 // 2?", "3 and -4 (floor division)."], ["List the falsy values.", "False, None, 0, 0.0, '', and empty containers."], ["is vs ==?", "is checks identity (same object); == checks equality of values."], ["What does 'a or b' return?", "a if a is truthy, otherwise b."]],
  },
  {
    id: "strings", title: "Strings and text",
    lead: "Text is the raw material of language models. Master Python's string toolbox.",
    sections: [
      { t: "Creating strings", body: `<p>A string (<code>str</code>) is an immutable sequence of Unicode characters. Use single or double quotes, triple quotes for multi-line text, backslash escapes (<code>\n</code> newline, <code>\t</code> tab, <code>\\</code> backslash), and raw strings <code>r"..."</code> where backslashes are literal (useful for regex and Windows paths).</p>`, code: R`
a = 'single'; b = "double with 'quotes' inside"
prompt = """You are a helpful assistant.
Answer in two sentences."""
print(prompt)
print("line1\nline2\ttabbed")
print(r"C:\new\models", len("héllo"))`, output: R`
You are a helpful assistant.
Answer in two sentences.
line1
line2	tabbed
C:\new\models 5` },
      { t: "Indexing and slicing", body: `<p>Each character has a position. Indexes start at <b>0</b>; negative indexes count from the end (<code>-1</code> is the last). <b>Slicing</b> <code>s[start:stop:step]</code> takes characters from start up to <i>but not including</i> stop. Omitted start means 0, omitted stop means the end; a step of -1 reverses.</p>`,
        diagram: D.cells(["P", "y", "t", "h", "o", "n"], { hl: [1, 2, 3], label: "s =" }), caption: "s[1:4] is 'yth' (indexes 1, 2, 3). Top row: positive indexes; bottom row: negative indexes.",
        syntax: R`
s[i]              # one character
s[start:stop]     # from start up to stop-1
s[start:stop:step]
s[:3]  s[3:]  s[-3:]  s[::-1]`, code: R`
s = "Python"
print(s[0], s[-1], s[1:4], s[:2], s[-3:], s[::2], s[::-1])`, output: "P n yth Py hon Pto nohtyP" },
      { t: "Strings are immutable", body: `<p>You cannot change a character in place; every 'modification' creates a new string. This makes strings safe to share and usable as dictionary keys.</p>`, code: R`
s = "cat"
try:
    s[0] = "b"
except TypeError as e:
    print("TypeError:", e)
s = "b" + s[1:]          # build a new string instead
print(s)`, output: R`
TypeError: 'str' object does not support item assignment
bat` },
      { t: "Essential string methods", body: `<p>Methods return new strings (or other values); the original is unchanged.</p>`,
        syntax: R`
s.lower() s.upper() s.title() s.casefold()
s.strip() s.lstrip() s.rstrip()            # remove whitespace (or given chars)
s.split(sep=None, maxsplit=-1)             # -> list of str
sep.join(iterable_of_str)                  # -> str
s.replace(old, new) s.find(sub) s.count(sub)
s.startswith(prefix) s.endswith(suffix)
s.isdigit() s.isalpha() s.isspace()
s.removeprefix(p) s.removesuffix(p)`, code: R`
raw = "  Attention Is All You Need  "
clean = raw.strip()
print(clean.lower())
words = clean.split()
print(words, len(words))
print("-".join(words).lower())
print(clean.replace("Need", "Want"), clean.find("All"), clean.count("e"))
print("model.safetensors".endswith(".safetensors"), "Bearer sk-123".removeprefix("Bearer "))`, output: R`
attention is all you need
['Attention', 'Is', 'All', 'You', 'Need'] 5
attention-is-all-you-need
Attention Is All You Want 13 3
True sk-123` },
      { t: "f-strings and formatting", body: `<p>An <b>f-string</b> (<code>f"..."</code>) evaluates expressions inside braces. After a colon you can add a <b>format spec</b>: width, alignment, decimals, thousands separators, percentages. Adding <code>=</code> prints the expression and its value, handy for debugging.</p>`,
        syntax: R`
f"{value}"            f"{value:.2f}"     # 2 decimals
f"{n:,}"              f"{ratio:.1%}"     # 1,234,567   83.0%
f"{name:>10}"         f"{name:<10}"      # right / left align in width 10
f"{x=}"                                  # 'x=42' for debugging`, code: R`
model, acc, tokens, lr = "qwen3-8b", 0.8312, 15_000_000_000_000, 3e-4
print(f"{model} scored {acc:.1%} after {tokens:,} tokens (lr={lr:.0e})")
print(f"|{'name':<10}|{'score':>8}|")
print(f"|{model:<10}|{acc:>8.3f}|")
x = 42; print(f"{x=}, {x * 2 = }")`, output: R`
qwen3-8b scored 83.1% after 15,000,000,000,000 tokens (lr=3e-04)
|name      |   score|
|qwen3-8b  |   0.831|
x=42, x * 2 = 84` },
      { t: "Unicode, bytes and encodings", body: `<p>A <code>str</code> holds Unicode code points; a <code>bytes</code> object holds raw bytes. Convert with <code>.encode("utf-8")</code> and <code>.decode("utf-8")</code>. Files and network data are bytes; always state the encoding. LLM tokenizers work on UTF-8 bytes, which is why non-English text often costs more tokens.</p>`, code: R`
text = "नमस्ते AI 🤖"
data = text.encode("utf-8")
print(len(text), "characters,", len(data), "bytes")
print(data[:6], data.decode("utf-8") == text)
print(ord("A"), chr(97))`, output: R`
11 characters, 26 bytes
b'\xe0\xa4\xa8\xe0\xa4\xae' True
65 a` },
      { t: "Membership and comparisons", body: `<p><code>"sub" in s</code> tests for a substring. Strings compare lexicographically by code point (so uppercase letters sort before lowercase). For human-friendly case-insensitive comparison use <code>.casefold()</code>.</p>`, code: R`
print("token" in "tokenizer", "Apple" < "apple", sorted(["b", "A", "a", "B"]))
print("STRASSE".casefold() == "straße".casefold())`, output: R`
True True ['A', 'B', 'a', 'b']
True` },
    ],
    pitfalls: ["Calling s.upper() and expecting s to change (strings are immutable; assign the result).", "Building a long string with += in a loop; collect parts in a list and ''.join them.", "Forgetting the encoding when reading or writing files."],
    recall: [["What does s[1:4] include?", "Indexes 1, 2 and 3 (stop is excluded)."], ["Reverse a string?", "s[::-1]."], ["Join a list of words with spaces?", "' '.join(words)."], ["Format 0.8312 as a percentage with 1 decimal?", "f'{0.8312:.1%}' → '83.1%'."], ["str vs bytes?", "str is Unicode text; bytes is raw data; convert with encode/decode."]],
  },
  {
    id: "control", title: "Control flow: conditions, loops and match",
    lead: "Make decisions and repeat work.",
    sections: [
      { t: "if, elif, else", body: `<p>Python checks conditions top to bottom and runs the first block whose condition is truthy; <code>else</code> runs if none matched. Only one branch runs.</p>`,
        diagram: D.flow([{ t: "condition 1?" }, [{ t: "True → block 1", c: "alt" }, { t: "False → condition 2?", c: "vio" }], [{ t: "True → block 2", c: "alt" }, { t: "False → else block", c: "hi" }]]),
        syntax: R`
if condition:
    ...
elif other_condition:
    ...
else:
    ...`, code: R`
def label(score: float) -> str:
    if score >= 0.9:
        return "excellent"
    elif score >= 0.7:
        return "good"
    elif score >= 0.5:
        return "needs work"
    else:
        return "failing"
print([label(s) for s in (0.95, 0.72, 0.5, 0.1)])`, output: "['excellent', 'good', 'needs work', 'failing']" },
      { t: "Conditional expressions", body: `<p>A one-line if/else that produces a value: <code>a if condition else b</code>.</p>`, code: R`
tokens = 5200
mode = "long" if tokens > 4096 else "short"
print(mode)`, output: "long" },
      { t: "while loops", body: `<p><code>while</code> repeats as long as its condition is truthy. Make sure something inside changes the condition, or the loop never ends. Useful when you do not know the number of iterations in advance (retries, polling, convergence).</p>`, code: R`
loss, step = 2.0, 0
while loss > 0.5:
    loss *= 0.8          # pretend training reduces loss
    step += 1
print(f"converged after {step} steps, loss={loss:.3f}")`, output: "converged after 7 steps, loss=0.419" },
      { t: "for loops and range", body: `<p><code>for</code> iterates over any <b>iterable</b>: lists, strings, dicts, files, ranges. <code>range(stop)</code>, <code>range(start, stop)</code>, <code>range(start, stop, step)</code> produce integers lazily (stop excluded).</p>`, code: R`
for ch in "GPU":
    print(ch, end=" ")
print()
print(list(range(5)), list(range(2, 10, 3)), list(range(5, 0, -1)))
total = 0
for n in range(1, 101):
    total += n
print(total)`, output: R`
G P U
[0, 1, 2, 3, 4] [2, 5, 8] [5, 4, 3, 2, 1]
5050` },
      { t: "enumerate and zip", body: `<p><code>enumerate(items, start=0)</code> gives (index, item) pairs, so you never need <code>range(len(x))</code>. <code>zip(a, b)</code> walks several iterables in parallel and stops at the shortest (<code>strict=True</code> raises if lengths differ).</p>`, code: R`
models = ["gpt", "claude", "qwen"]
scores = [0.81, 0.86, 0.79]
for i, m in enumerate(models, start=1):
    print(i, m)
for m, s in zip(models, scores, strict=True):
    print(f"{m}: {s:.0%}")`, output: R`
1 gpt
2 claude
3 qwen
gpt: 81%
claude: 86%
qwen: 79%` },
      { t: "break, continue and loop else", body: `<p><code>break</code> exits the loop immediately; <code>continue</code> skips to the next iteration. A loop's <code>else</code> block runs only if the loop finished without <code>break</code>, which is handy for searches.</p>`, code: R`
docs = ["intro", "", "pricing", "STOP", "appendix"]
for d in docs:
    if not d:
        continue                 # skip empty
    if d == "STOP":
        break                    # stop entirely
    print("processing", d)

for n in [9, 15, 21]:
    if n % 2 == 0:
        print("found even", n); break
else:
    print("no even numbers")     # runs because no break happened`, output: R`
processing intro
processing pricing
no even numbers` },
      { t: "Nested loops", body: `<p>A loop inside a loop runs the inner loop completely for each outer iteration: n × m steps. Keep nesting shallow; extract inner logic into a function.</p>`, code: R`
for lr in (1e-4, 3e-4):
    for bs in (16, 32):
        print(f"run lr={lr:g} batch={bs}")`, output: R`
run lr=0.0001 batch=16
run lr=0.0001 batch=32
run lr=0.0003 batch=16
run lr=0.0003 batch=32` },
      { t: "match / case (structural pattern matching)", body: `<p>Since Python 3.10, <code>match</code> compares a value against <b>patterns</b>: literals, alternatives with <code>|</code>, captures, sequences, mappings (dicts), class patterns, and guards with <code>if</code>. <code>case _</code> is the wildcard. Excellent for parsing messages and tool calls.</p>`, code: R`
def handle(event: dict) -> str:
    match event:
        case {"type": "text", "content": str(text)}:
            return f"text of {len(text)} chars"
        case {"type": "tool_call", "name": "search" | "browse" as tool, "args": {"q": q}}:
            return f"{tool} for {q!r}"
        case {"type": "error", "code": int(code)} if code >= 500:
            return "server error, retry"
        case _:
            return "unknown event"
for e in [{"type": "text", "content": "hi"}, {"type": "tool_call", "name": "search", "args": {"q": "MoE"}},
          {"type": "error", "code": 503}, {"type": "ping"}]:
    print(handle(e))`, output: R`
text of 2 chars
search for 'MoE'
server error, retry
unknown event` },
    ],
    pitfalls: ["Off-by-one errors with range (stop is excluded).", "Modifying a list while iterating over it; iterate over a copy or build a new list.", "Infinite while loops when the condition never changes."],
    recall: [["range(2, 10, 3) gives?", "2, 5, 8."], ["When does a for loop's else run?", "When the loop completes without break."], ["How to get index and item together?", "enumerate(items)."], ["What does zip do when lengths differ?", "Stops at the shortest (or raises with strict=True)."], ["Wildcard pattern in match?", "case _:"]],
  },
  {
    id: "lists", title: "Lists and tuples",
    lead: "Ordered collections: the workhorses of everyday Python.",
    sections: [
      { t: "Creating and indexing lists", body: `<p>A <code>list</code> is an ordered, <b>mutable</b> sequence that can hold any objects (even mixed types). Indexing and slicing work exactly as with strings; slices return new lists.</p>`,
        diagram: D.cells(["'a'", "'b'", "'c'", "'d'", "'e'"], { hl: [1, 2], label: "items =" }), caption: "items[1:3] → ['b', 'c'];  items[-1] → 'e'.",
        code: R`
items = ["a", "b", "c", "d", "e"]
print(items[0], items[-1], items[1:3], items[::-1], len(items))
mixed = [1, "two", 3.0, [4, 5], None]
print(mixed[3][1])
items[0] = "A"                         # lists are mutable
print(items)`, output: R`
a e ['b', 'c'] ['e', 'd', 'c', 'b', 'a'] 5
5
['A', 'b', 'c', 'd', 'e']` },
      { t: "Adding, removing and searching", syntax: R`
lst.append(x)          # add one item at the end           O(1)
lst.extend(iterable)   # add many items                     O(k)
lst.insert(i, x)       # insert at position i               O(n)
lst.pop()  lst.pop(i)  # remove and return (last / at i)
lst.remove(x)          # remove first occurrence of value x
del lst[i]  del lst[a:b]
x in lst               # membership test                    O(n)
lst.index(x)  lst.count(x)  lst.clear()`, code: R`
queue = ["doc1"]
queue.append("doc2"); queue.extend(["doc3", "doc4"]); queue.insert(0, "urgent")
print(queue)
first = queue.pop(0); last = queue.pop()
queue.remove("doc2")
print(first, last, queue, "doc3" in queue, queue.index("doc3"))`, output: R`
['urgent', 'doc1', 'doc2', 'doc3', 'doc4']
urgent doc4 ['doc1', 'doc3'] True 1` },
      { t: "Sorting", body: `<p><code>sorted(iterable)</code> returns a new sorted list; <code>lst.sort()</code> sorts in place and returns None. Both accept <code>key=</code> (a function computing the sort key) and <code>reverse=True</code>. Python's sort is stable: equal keys keep their original order.</p>`, code: R`
runs = [("run-a", 0.81, 120), ("run-b", 0.86, 300), ("run-c", 0.86, 90)]
by_score = sorted(runs, key=lambda r: r[1], reverse=True)
print([r[0] for r in by_score])
by_score_then_cost = sorted(runs, key=lambda r: (-r[1], r[2]))
print([r[0] for r in by_score_then_cost])
words = ["banana", "Apple", "cherry"]
words.sort(key=str.lower); print(words)`, output: R`
['run-b', 'run-c', 'run-a']
['run-c', 'run-b', 'run-a']
['Apple', 'banana', 'cherry']` },
      { t: "Copying and nested lists", body: `<p>Assignment does not copy. <code>lst.copy()</code>, <code>list(lst)</code> or <code>lst[:]</code> make a <b>shallow copy</b> (a new outer list sharing the same inner objects). For nested structures use <code>copy.deepcopy</code>. The classic trap: <code>[[0]*3]*3</code> repeats the <i>same</i> inner list three times.</p>`,
        diagram: D.flow([[{ t: "a", c: "acc" }, { t: "b = a", c: "acc" }], { t: "list object", s: "[[1, 2], [3, 4]]", c: "alt" }, [{ t: "inner [1, 2]" }, { t: "inner [3, 4]" }]]), caption: "a and b are two names for one list. A shallow copy would be a new outer list pointing at the same inner lists.",
        code: R`
import copy
grid_bad = [[0] * 3] * 3
grid_bad[0][0] = 9
print(grid_bad)                           # every row changed!
grid = [[0] * 3 for _ in range(3)]        # three independent rows
grid[0][0] = 9
print(grid)
a = [[1, 2], [3, 4]]
shallow, deep = a.copy(), copy.deepcopy(a)
a[0].append(99)
print(shallow, deep)`, output: R`
[[9, 0, 0], [9, 0, 0], [9, 0, 0]]
[[9, 0, 0], [0, 0, 0], [0, 0, 0]]
[[1, 2, 99], [3, 4]] [[1, 2], [3, 4]]` },
      { t: "List comprehensions", body: `<p>A compact way to build a list from an iterable: <code>[expression for item in iterable if condition]</code>. Read it as 'the list of expression, for each item, if condition'. Faster and clearer than append in a loop for simple transformations.</p>`,
        syntax: R`
[expr for x in iterable]
[expr for x in iterable if cond]
[expr_if_true if cond else expr_if_false for x in iterable]
[f(x, y) for x in xs for y in ys]          # nested: x outer, y inner`, code: R`
texts = ["Hello world", "", "  ", "Transformers are neat"]
lengths = [len(t.split()) for t in texts if t.strip()]
print(lengths)
labels = ["long" if n > 2 else "short" for n in lengths]
print(labels)
pairs = [(lr, bs) for lr in (1e-4, 3e-4) for bs in (16, 32)]
print(pairs)
flat = [x for row in [[1, 2], [3], [4, 5]] for x in row]
print(flat)`, output: R`
[2, 3]
['short', 'long']
[(0.0001, 16), (0.0001, 32), (0.0003, 16), (0.0003, 32)]
[1, 2, 3, 4, 5]` },
      { t: "Tuples", body: `<p>A <code>tuple</code> is an ordered, <b>immutable</b> sequence: <code>(1, 2)</code>, or just <code>1, 2</code>. A one-element tuple needs a trailing comma: <code>(1,)</code>. Use tuples for fixed records (coordinates, (name, score) pairs), as dictionary keys, and to return several values from a function. Immutability makes intent clear and allows hashing.</p>`, code: R`
point = (3, 4)
single = (5,)
print(type(single), point[0], len(point))
shape = (32, 128, 768)               # e.g. (batch, seq_len, hidden)
batch, seq_len, hidden = shape       # unpacking
print(batch * seq_len, hidden)
cache = {("gpt", 0.0): "answer"}     # tuple as dict key
print(cache[("gpt", 0.0)])`, output: R`
<class 'tuple'> 3 2
4096 768
answer` },
      { t: "Unpacking and the star operator", body: `<p>Assign several names at once from any iterable. <code>*rest</code> collects the remaining items into a list. Swapping is one line: <code>a, b = b, a</code>. Use <code>_</code> for values you ignore.</p>`, code: R`
first, *middle, last = [1, 2, 3, 4, 5]
print(first, middle, last)
a, b = 1, 2
a, b = b, a
print(a, b)
name, _, score = ("run-7", "ignored", 0.9)
print(name, score)
print(*["a", "b", "c"], sep=" | ")       # * also unpacks into function arguments`, output: R`
1 [2, 3, 4] 5
2 1
run-7 0.9
a | b | c` },
    ],
    pitfalls: ["lst = lst.sort() sets lst to None (sort returns None).", "[[0]*n]*m creates m references to one row.", "Using a list for frequent membership tests on large data (use a set)."],
    recall: [["sorted() vs .sort()?", "sorted returns a new list; .sort() sorts in place and returns None."], ["Make an independent 3×3 grid?", "[[0]*3 for _ in range(3)]."], ["One-element tuple syntax?", "(x,) with a trailing comma."], ["first, *rest = [1, 2, 3] gives?", "first = 1, rest = [2, 3]."], ["Why use a tuple over a list?", "Immutability: fixed records, hashable keys, clear intent."]],
  },
  {
    id: "dicts-sets", title: "Dictionaries and sets",
    lead: "Fast lookup by key, and collections of unique items.",
    sections: [
      { t: "Dictionaries: key → value", body: `<p>A <code>dict</code> maps <b>keys</b> to <b>values</b>. Lookup, insert and delete are O(1) on average because keys are stored in a <b>hash table</b>: Python computes <code>hash(key)</code> to find a slot directly instead of scanning. Keys must be hashable (immutable: str, int, tuple of immutables); values can be anything. Dicts preserve insertion order.</p>`,
        diagram: D.flow([{ t: "key 'lr'" }, { t: "hash('lr')", s: "→ slot 5", c: "vio" }, { t: "slot 5: ('lr', 0.0003)", c: "acc" }]), caption: "Hashing jumps straight to the right slot, so lookups do not slow down as the dict grows.",
        code: R`
config = {"model": "qwen3-8b", "lr": 3e-4, "epochs": 3}
print(config["model"], len(config), "lr" in config)
config["batch_size"] = 32            # add
config["epochs"] = 5                 # update
del config["lr"]                     # remove
print(config)`, output: R`
qwen3-8b 3 True
{'model': 'qwen3-8b', 'epochs': 5, 'batch_size': 32}` },
      { t: "Safe access, defaults and merging", syntax: R`
d[key]                     # KeyError if missing
d.get(key, default)        # default (None) if missing
d.setdefault(key, default) # get, inserting default if missing
d.pop(key, default)        # remove and return
d.update(other)  d | other  d |= other   # merge (right side wins)`, code: R`
usage = {"input": 1200}
print(usage.get("output", 0))
usage.setdefault("calls", 0); usage["calls"] += 1
defaults = {"temperature": 0.7, "max_tokens": 512}
overrides = {"temperature": 0.0}
print(defaults | overrides, usage)
try:
    usage["missing"]
except KeyError as e:
    print("KeyError:", e)`, output: R`
0
{'temperature': 0.0, 'max_tokens': 512} {'input': 1200, 'calls': 1}
KeyError: 'missing'` },
      { t: "Iterating over dicts", body: `<p>Looping over a dict gives keys. Use <code>.items()</code> for (key, value) pairs, <code>.values()</code> for values. Do not add or remove keys while iterating; iterate over <code>list(d)</code> if you must.</p>`, code: R`
prices = {"small": 0.10, "mid": 0.60, "frontier": 3.00}
for name, price in prices.items():
    print(f"{name:<9} USD {price:.2f}/M")
print(max(prices, key=prices.get), sum(prices.values()))`, output: R`
small     USD 0.10/M
mid       USD 0.60/M
frontier  USD 3.00/M
frontier 3.7` },
      { t: "Dict comprehensions and nested dicts", code: R`
words = ["attention", "is", "all", "you", "need"]
lengths = {w: len(w) for w in words if len(w) > 2}
print(lengths)
inverted = {v: k for k, v in {"a": 1, "b": 2}.items()}
print(inverted)
runs = {"run-1": {"acc": 0.81, "params": {"lr": 1e-4}}, "run-2": {"acc": 0.86, "params": {"lr": 3e-4}}}
best = max(runs, key=lambda r: runs[r]["acc"])
print(best, runs[best]["params"]["lr"])`, output: R`
{'attention': 9, 'all': 3, 'you': 3, 'need': 4}
{1: 'a', 2: 'b'}
run-2 0.0003` },
      { t: "Counter and defaultdict", body: `<p>The <code>collections</code> module adds specialised dicts. <code>Counter</code> counts hashable items and finds the most common. <code>defaultdict(factory)</code> creates missing values automatically, perfect for grouping.</p>`, code: R`
from collections import Counter, defaultdict
text = "the cat sat on the mat the end"
counts = Counter(text.split())
print(counts.most_common(2), counts["dog"])
by_label = defaultdict(list)
for doc, label in [("d1", "spam"), ("d2", "ham"), ("d3", "spam")]:
    by_label[label].append(doc)
print(dict(by_label))`, output: R`
[('the', 3), ('cat', 1)] 0
{'spam': ['d1', 'd3'], 'ham': ['d2']}` },
      { t: "Sets", body: `<p>A <code>set</code> is an unordered collection of <b>unique</b>, hashable items with O(1) membership tests. Use it to deduplicate, test membership quickly and compare collections. <code>{}</code> is an empty dict; an empty set is <code>set()</code>. <code>frozenset</code> is the immutable version.</p>`,
        syntax: R`
a | b    a.union(b)                 # in either
a & b    a.intersection(b)          # in both
a - b    a.difference(b)            # in a, not in b
a ^ b    a.symmetric_difference(b)  # in exactly one
a <= b   a.issubset(b)
s.add(x)  s.discard(x)  s.remove(x)`, code: R`
train_ids = {"q1", "q2", "q3", "q4"}
test_ids = {"q4", "q5", "q6"}
print("leakage:", train_ids & test_ids)
print("all:", sorted(train_ids | test_ids))
print("only train:", sorted(train_ids - test_ids))
emails = ["a@x.com", "b@x.com", "a@x.com"]
print(len(set(emails)), "unique")
seen, ordered_unique = set(), []
for e in emails:
    if e not in seen:
        seen.add(e); ordered_unique.append(e)
print(ordered_unique)`, output: R`
leakage: {'q4'}
all: ['q1', 'q2', 'q3', 'q4', 'q5', 'q6']
only train: ['q1', 'q2', 'q3']
2 unique
['a@x.com', 'b@x.com']`, tip: "Checking train/test overlap with set intersection is a one-line leakage test you should run on every dataset." },
      { t: "Choosing the right collection", body: `<table class="mini-table"><thead><tr><th>Need</th><th>Use</th></tr></thead><tbody>
<tr><td>Ordered items, change over time</td><td>list</td></tr><tr><td>Fixed record, dict key, return several values</td><td>tuple</td></tr>
<tr><td>Look up by key</td><td>dict</td></tr><tr><td>Unique items, fast membership, set algebra</td><td>set</td></tr>
<tr><td>Counting</td><td>Counter</td></tr><tr><td>Grouping</td><td>defaultdict(list)</td></tr>
<tr><td>Queue with fast pops from both ends</td><td>collections.deque</td></tr><tr><td>Numeric arrays</td><td>NumPy array (later)</td></tr></tbody></table>` },
    ],
    pitfalls: ["Using a list as a dict key (TypeError: unhashable type).", "Writing {} expecting an empty set.", "Relying on set order (sets are unordered)."],
    recall: [["Why are dict lookups O(1)?", "Keys are hashed to find their slot directly."], ["Safe lookup with a default?", "d.get(key, default)."], ["Merge two dicts so the right side wins?", "a | b (or a.update(b))."], ["Find items in both sets?", "a & b."], ["Empty set literal?", "set() ({} is an empty dict)."]],
  },
  ],
  cheats: [
    ["Run", "python (REPL) · python file.py · notebooks; source → bytecode → VM"],
    ["Variables", "names bound to objects; = binds, never copies"],
    ["Numbers", "int unlimited · float 64-bit (isclose) · / float · // floor · % mod · ** power"],
    ["Truthiness", "falsy: False None 0 0.0 '' [] () {} set(); test None with is"],
    ["Strings", "immutable · s[a:b:c] · strip/split/join/replace · f'{x:.2f}' · encode/decode"],
    ["Control", "if/elif/else · x if c else y · while · for + range/enumerate/zip · break/continue/else · match"],
    ["Lists", "append/extend/insert/pop/remove · sorted(key=) · copy vs deepcopy · comprehensions"],
    ["Tuples", "immutable · (x,) · unpacking a, *b = ..."],
    ["Dicts", "d[k] · get · setdefault · items() · | merge · comprehension · Counter · defaultdict"],
    ["Sets", "unique · | & - ^ · set() empty · fast membership"],
  ],
  projects: [["Word statistics", "Read a text file, count words with Counter, print the top 20 with aligned f-string formatting, and find words that appear in one chapter but not another using sets."], ["Grade book", "Store students and scores in a dict of lists; compute averages, letter grades with if/elif, and a ranked table using sorted with a key."]],
  resources: [["The Python Tutorial (official)", "https://docs.python.org/3/tutorial/"], ["Automate the Boring Stuff with Python (free)", "https://automatetheboringstuff.com/"], ["Python Tutor: visualise code execution", "https://pythontutor.com/"], ["Real Python", "https://realpython.com/"]],
});
})();
