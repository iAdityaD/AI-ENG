/* Rust for AI: deeper concept chapters (Milestone 5). Every Rust example was compiled with rustc (edition 2024) and run; outputs are real. */
(function () {
const R = String.raw;
const D = window.D;
const s = ATLAS.subj("rust");
const ins = (afterId, ch) => {
  const i = afterId ? s.chapters.findIndex((c) => c.id === afterId) + 1 : 0;
  s.chapters.splice(i, 0, ch);
};
const rs = (code, title) => ({ title: title || "main.rs", rs: code });

ins(null, {
  id: "rust-start", title: "Start here: Rust basics for Python programmers",
  lead: "Variables, mutability, types, functions, control flow, strings and vectors, each compared with the Python you already know. Run every example with cargo run.",
  sections: [
    { t: "Why learn Rust as an AI engineer", body: `<p>Rust gives C++-level speed with memory safety checked at compile time, no garbage collector, and excellent tooling (cargo). In AI it powers fast tokenizers (Hugging Face tokenizers), data tools (Polars), inference engines and servers (candle, mistral.rs, Text Embeddings Inference), vector databases (Qdrant, LanceDB) and Python extensions via PyO3. You write the hot path in Rust and call it from Python.</p>`,
      diagram: D.flow([{ t: "Python", s: "glue, experiments" }, { t: "PyO3 bindings", s: "call Rust from Python", c: "acc" }, { t: "Rust core", s: "fast, safe, parallel", c: "vio" }, { t: "ships as a wheel", s: "pip install", c: "alt" }]), caption: "The common pattern: Python on top, Rust underneath." },
    { t: "Variables, mutability and types", body: `<p>Variables are <b>immutable by default</b>; add <code>mut</code> to change them. Types are static but usually inferred. Integers have explicit sizes (<code>i32</code>, <code>u8</code>, <code>usize</code> for indexes), floats are <code>f32</code>/<code>f64</code>. <b>Shadowing</b> (<code>let x = ...</code> again) creates a new variable, often used to change type.</p>`,
      syntax: R`
let x = 5;              // immutable, type inferred as i32
let mut count = 0;      // mutable
let y: f64 = 2.5;       // explicit type
let x = x * 2;          // shadowing: a new x
const MAX_TOKENS: usize = 4096;`, lang: "rs",
      code: rs(R`
fn main() {
    let name = "tiny-gpt";
    let params: u64 = 124_000_000;
    let mut lr = 3e-4_f64;
    lr *= 0.5;                                   // allowed: lr is mut
    let bytes = params * 2;                      // bf16
    let gb = bytes as f64 / 1e9;                 // explicit numeric cast with 'as'
    println!("{name}: {params} params, {gb:.3} GB in bf16, lr = {lr:e}");
    let layers = "12";
    let layers: u32 = layers.parse().unwrap();   // shadowing changes the type
    println!("layers + 1 = {}", layers + 1);
    let (a, b) = (7_i32, 2_i32);
    println!("7 / 2 = {}, 7 % 2 = {}, 7.0 / 2.0 = {}", a / b, a % b, 7.0 / 2.0);
}`), output: R`
tiny-gpt: 124000000 params, 0.248 GB in bf16, lr = 1.5e-4
layers + 1 = 13
7 / 2 = 3, 7 % 2 = 1, 7.0 / 2.0 = 3.5` },
    { t: "Functions and control flow", body: `<p>Functions declare parameter and return types. The last expression without a semicolon is the return value. <code>if</code>, <code>match</code> and blocks are <b>expressions</b> that produce values. Loops: <code>for x in iterator</code>, <code>while</code>, and <code>loop</code> (infinite, can <code>break</code> with a value).</p>`, code: rs(R`
fn relu(x: f32) -> f32 {
    if x > 0.0 { x } else { 0.0 }               // if is an expression
}
fn grade(acc: f64) -> &'static str {
    match acc {
        a if a >= 0.9 => "excellent",
        a if a >= 0.7 => "good",
        _ => "needs work",
    }
}
fn main() {
    let xs = [-2.0_f32, -0.5, 0.0, 1.5, 3.0];
    for x in xs {
        print!("{} ", relu(x));
    }
    println!();
    for acc in [0.95, 0.8, 0.4] {
        println!("{acc} -> {}", grade(acc));
    }
    let mut step = 0;
    let first_big = loop {                          // loop can return a value with break
        step += 1;
        if step * step > 50 { break step; }
    };
    println!("first step with step^2 > 50: {first_big}");
    for i in (0..10).step_by(3) { print!("{i} "); }
    println!();
}`), output: R`
0 0 0 1.5 3 
0.95 -> excellent
0.8 -> good
0.4 -> needs work
first step with step^2 > 50: 8
0 3 6 9` },
    { t: "Strings, vectors and hash maps", body: `<p><code>String</code> is an owned, growable UTF-8 string; <code>&amp;str</code> is a borrowed view of one (string literals are <code>&amp;str</code>). <code>Vec&lt;T&gt;</code> is the growable array (like a Python list of one type). <code>HashMap&lt;K, V&gt;</code> is the dict.</p>`, code: rs(R`
use std::collections::HashMap;
fn main() {
    let text = "the cat sat on the mat the end";
    let mut counts: HashMap<&str, usize> = HashMap::new();
    for word in text.split_whitespace() {
        *counts.entry(word).or_insert(0) += 1;    // like dict.get(w, 0) + 1
    }
    let mut pairs: Vec<(&str, usize)> = counts.into_iter().collect();
    pairs.sort_by(|a, b| b.1.cmp(&a.1).then(a.0.cmp(b.0)));
    println!("top 3: {:?}", &pairs[..3]);

    let mut owned = String::from("token");
    owned.push_str("izer");
    let upper = owned.to_uppercase();
    println!("{owned} {upper} len={} first={:?}", owned.len(), owned.chars().next());

    let mut v: Vec<f32> = vec![0.1, 0.7, 0.2];
    v.push(0.0);
    let total: f32 = v.iter().sum();
    let argmax = v.iter().enumerate().max_by(|a, b| a.1.total_cmp(b.1)).map(|(i, _)| i).unwrap();
    println!("{v:?} sum={total:.1} argmax={argmax}");
}`), output: R`
top 3: [("the", 3), ("cat", 1), ("end", 1)]
tokenizer TOKENIZER len=9 first=Some('t')
[0.1, 0.7, 0.2, 0.0] sum=1.0 argmax=1` },
    { t: "Create and run a project", code: { title: "Terminal", sh: R`
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh    # install rustup, cargo, rustc
cargo new hello && cd hello        # creates Cargo.toml and src/main.rs
cargo run                          # build (debug) and run
cargo run --release                # optimised build: use this for any benchmark
cargo add serde --features derive  # add a dependency
cargo clippy && cargo fmt          # lints and formatting
cargo test                         # run tests` } },
  ],
  pitfalls: ["Benchmarking a debug build: always use --release.", "Using integer division by accident (7 / 2 == 3).", "Indexing a String by position; strings are UTF-8, use .chars()."],
  recall: [["Are Rust variables mutable by default?", "No; use let mut."], ["What is the return value of a Rust function?", "The final expression without a semicolon (or an explicit return)."], ["String vs &str?", "String is owned and growable; &str is a borrowed string slice."], ["Python list / dict in Rust?", "Vec<T> / HashMap<K, V>."], ["How to cast numbers?", "With as, e.g. x as f64."], ["Build for benchmarks?", "cargo run --release."]],
});

ins("ownership", {
  id: "rust-ownership-lab", title: "Ownership lab: moves, borrows and lifetimes in running code",
  lead: "The rules that make Rust memory-safe without a garbage collector, each shown with code that compiles and the error you get when you break the rule.",
  sections: [
    { t: "The three rules", body: `<ol><li>Each value has exactly one <b>owner</b>.</li><li>When the owner goes out of scope, the value is dropped (memory freed).</li><li>You can have <b>either</b> any number of shared borrows <code>&amp;T</code> <b>or</b> exactly one mutable borrow <code>&amp;mut T</code> at a time, and borrows cannot outlive the owner.</li></ol><p>Assignment or passing by value <b>moves</b> ownership for heap types (String, Vec); small Copy types (integers, floats, bool) are copied.</p>`,
      diagram: D.flow([{ t: "let a = vec![..]", s: "a owns the Vec" }, { t: "let b = a", s: "moved: a is invalid", c: "hi" }, { t: "&b", s: "shared borrows (many)", c: "acc" }, { t: "&mut b", s: "one exclusive borrow", c: "vio" }, { t: "end of scope", s: "dropped, freed", c: "alt" }]), caption: "Ownership moves; borrows lend access without moving." },
    { t: "Moves, clones and copies", code: rs(R`
fn total_len(v: Vec<String>) -> usize {        // takes ownership
    v.iter().map(|s| s.len()).sum()
}                                               // v dropped here
fn total_len_borrowed(v: &[String]) -> usize { // borrows a slice: caller keeps ownership
    v.iter().map(|s| s.len()).sum()
}
fn main() {
    let tokens = vec!["hello".to_string(), "world".to_string()];
    println!("borrowed: {}", total_len_borrowed(&tokens));
    println!("still usable: {:?}", tokens);
    let copy = tokens.clone();                  // explicit deep copy
    println!("moved: {}", total_len(tokens));   // tokens moved into the function
    // println!("{:?}", tokens);                // error[E0382]: borrow of moved value: 'tokens'
    println!("clone survives: {:?}", copy);
    let x = 5; let y = x;                       // i32 is Copy: both valid
    println!("x={x} y={y}");
}`), output: R`
borrowed: 10
still usable: ["hello", "world"]
moved: 10
clone survives: ["hello", "world"]
x=5 y=5`,
      tip: "Default to borrowing (&T or &[T]) in function parameters; take ownership only when the function needs to keep or consume the value." },
    { t: "Mutable borrows", body: `<p>A <code>&amp;mut</code> borrow is exclusive: while it exists, nobody else can read or write the value. This rule eliminates data races at compile time and also prevents bugs like modifying a vector while iterating over it.</p>`, code: rs(R`
fn normalize(v: &mut [f32]) {
    let norm = v.iter().map(|x| x * x).sum::<f32>().sqrt();
    for x in v.iter_mut() { *x /= norm; }
}
fn main() {
    let mut emb = vec![3.0_f32, 4.0];
    normalize(&mut emb);
    println!("{emb:?}");
    let first = &emb[0];                     // shared borrow
    println!("first = {first}");             // last use of 'first' ...
    emb.push(1.0);                           // ... so mutating now is fine
    println!("{emb:?}");
    // let r = &emb[0]; emb.push(2.0); println!("{r}");
    // error[E0502]: cannot borrow 'emb' as mutable because it is also borrowed as immutable
    // (push may reallocate the buffer, which would leave r dangling)
}`), output: R`
[0.6, 0.8]
first = 0.6
[0.6, 0.8, 1.0]` },
    { t: "Lifetimes", body: `<p>A <b>lifetime</b> names how long a borrow is valid. Usually the compiler infers it. When a function returns a reference derived from its inputs, you sometimes annotate which input it comes from, so the compiler can check that the result is not used after that input is gone.</p>`, code: rs(R`
// the returned &str lives as long as both inputs ('a)
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str {
    if a.len() >= b.len() { a } else { b }
}
struct Tokenizer<'v> {
    vocab: &'v [&'v str],                 // borrows the vocabulary, does not own it
}
impl<'v> Tokenizer<'v> {
    fn lookup(&self, id: usize) -> Option<&'v str> { self.vocab.get(id).copied() }
}
fn main() {
    println!("{}", longest("attention", "is all you need"));
    let vocab = ["<pad>", "the", "cat", "sat"];
    let tok = Tokenizer { vocab: &vocab };
    let ids = [1, 2, 3, 9];
    let words: Vec<_> = ids.iter().map(|&i| tok.lookup(i).unwrap_or("<unk>")).collect();
    println!("{words:?}");
}`), output: R`
is all you need
["the", "cat", "sat", "<unk>"]` },
  ],
  pitfalls: ["Fighting the borrow checker with .clone() everywhere: fine while learning, but restructure hot paths to borrow.", "Holding a reference into a Vec while pushing to it.", "Returning a reference to a local variable (it is dropped at the end of the function); return an owned value instead."],
  recall: [["Ownership rules?", "One owner; dropped at end of scope; many &T or one &mut T, never outliving the owner."], ["What happens on let b = a for a Vec?", "Ownership moves; a can no longer be used."], ["Which types are copied instead of moved?", "Copy types: integers, floats, bool, char, and tuples/arrays of them."], ["Why can't you push while holding &v[0]?", "push may reallocate, leaving the reference dangling."], ["What does a lifetime annotation express?", "How long a returned reference is valid relative to inputs."]],
});

ins("types", {
  id: "rust-enums-lab", title: "Structs, enums and match, modelling AI data",
  lead: "Model messages, tool calls and configurations with structs and data-carrying enums, add methods with impl, and handle every case with exhaustive match.",
  sections: [
    { t: "Structs and impl blocks", body: `<p>A <code>struct</code> groups named fields; an <code>impl</code> block adds methods (<code>&amp;self</code> to read, <code>&amp;mut self</code> to modify) and associated functions such as constructors (<code>Self::new</code>). <code>#[derive(Debug, Clone, PartialEq)]</code> generates common traits.</p>`, code: rs(R`
#[derive(Debug, Clone, PartialEq)]
struct Config {
    d_model: usize,
    n_layers: usize,
    n_heads: usize,
    vocab: usize,
}
impl Config {
    fn small() -> Self { Self { d_model: 768, n_layers: 12, n_heads: 12, vocab: 50_257 } }
    fn head_dim(&self) -> usize { self.d_model / self.n_heads }
    fn params(&self) -> usize {
        let per_layer = 12 * self.d_model * self.d_model;     // attention (4d^2) + MLP (8d^2)
        self.n_layers * per_layer + self.vocab * self.d_model
    }
    fn widen(&mut self, factor: usize) { self.d_model *= factor; }
}
fn main() {
    let mut cfg = Config::small();
    println!("{cfg:?}");
    println!("head_dim={} params~{:.0}M", cfg.head_dim(), cfg.params() as f64 / 1e6);
    let base = cfg.clone();
    cfg.widen(2);
    println!("widened params~{:.0}M, equal to base: {}", cfg.params() as f64 / 1e6, cfg == base);
}`), output: R`
Config { d_model: 768, n_layers: 12, n_heads: 12, vocab: 50257 }
head_dim=64 params~124M
widened params~417M, equal to base: false` },
    { t: "Enums that carry data", body: `<p>Rust enums are <b>sum types</b>: a value is exactly one of several variants, and each variant can hold different data. Perfect for messages and events (text vs tool call vs tool result). <code>match</code> must handle every variant, so adding a new variant makes the compiler point at every place that needs updating.</p>`, code: rs(R`
#[derive(Debug)]
enum Block {
    Text(String),
    ToolUse { id: String, name: String, input: Vec<(String, f64)> },
    ToolResult { id: String, ok: bool, content: String },
}
fn describe(b: &Block) -> String {
    match b {
        Block::Text(t) if t.is_empty() => "empty text".to_string(),
        Block::Text(t) => format!("text: {t}"),
        Block::ToolUse { name, input, .. } => format!("call {name} with {} args", input.len()),
        Block::ToolResult { ok: false, content, .. } => format!("tool FAILED: {content}"),
        Block::ToolResult { id, .. } => format!("result for {id}"),
    }
}
fn main() {
    let convo = vec![
        Block::Text("Let me compute that.".into()),
        Block::ToolUse { id: "t1".into(), name: "calc".into(), input: vec![("a".into(), 2.0), ("b".into(), 3.0)] },
        Block::ToolResult { id: "t1".into(), ok: true, content: "5".into() },
        Block::ToolResult { id: "t2".into(), ok: false, content: "timeout".into() },
        Block::Text(String::new()),
    ];
    for b in &convo { println!("{}", describe(b)); }
    let calls = convo.iter().filter(|b| matches!(b, Block::ToolUse { .. })).count();
    println!("{calls} tool call(s)");
}`), output: R`
text: Let me compute that.
call calc with 2 args
result for t1
tool FAILED: timeout
empty text
1 tool call(s)` },
    { t: "Option instead of null", body: `<p>There is no null. A value that may be absent is <code>Option&lt;T&gt;</code>: <code>Some(value)</code> or <code>None</code>, and the compiler forces you to handle <code>None</code>. Combinators (<code>map</code>, <code>unwrap_or</code>, <code>and_then</code>, <code>?</code> inside functions returning Option) keep it concise.</p>`, code: rs(R`
fn token_id(vocab: &[&str], word: &str) -> Option<usize> {
    vocab.iter().position(|w| *w == word)
}
fn main() {
    let vocab = ["<unk>", "deep", "learning", "rust"];
    for w in ["rust", "python"] {
        match token_id(&vocab, w) {
            Some(id) => println!("{w} -> {id}"),
            None => println!("{w} -> not in vocab"),
        }
    }
    let ids: Vec<usize> = ["deep", "python", "learning"].iter().map(|w| token_id(&vocab, w).unwrap_or(0)).collect();
    println!("with <unk> fallback: {ids:?}");
    let maybe_len = token_id(&vocab, "learning").map(|id| vocab[id].len());
    println!("{maybe_len:?}");
    if let Some(id) = token_id(&vocab, "deep") { println!("found deep at {id}"); }
}`), output: R`
rust -> 3
python -> not in vocab
with <unk> fallback: [1, 0, 2]
Some(8)
found deep at 1` },
  ],
  recall: [["How do you add methods to a struct?", "In an impl block; &self to read, &mut self to modify."], ["What makes Rust enums more powerful than C enums?", "Each variant can carry different data."], ["Why is match exhaustiveness useful?", "Adding a variant forces you to handle it everywhere."], ["Rust's replacement for null?", "Option<T>: Some(T) or None."], ["Shorthand to handle just one variant?", "if let Some(x) = ..."]],
});

ins("errors", {
  id: "rust-errors-lab", title: "Error handling lab: Result, ? and custom error types",
  lead: "Write functions that can fail, propagate errors with ?, define an error enum for a config loader, and know when panicking is appropriate.",
  sections: [
    { t: "Result and the ? operator", body: `<p>A function that can fail returns <code>Result&lt;T, E&gt;</code>: <code>Ok(value)</code> or <code>Err(error)</code>. Inside such a function, <code>expr?</code> returns early with the error, or unwraps the value: the equivalent of letting an exception propagate, but visible in the signature. Use <code>panic!</code> / <code>unwrap</code> only for bugs (states that should be impossible), not for expected failures like bad input.</p>`,
      syntax: R`
fn load(path: &str) -> Result<Config, ConfigError> {
    let text = std::fs::read_to_string(path)?;   // early return on Err
    parse(&text)
}`, lang: "rs" },
    { t: "A config parser with a custom error", code: rs(R`
use std::fmt;
#[derive(Debug)]
enum ConfigError {
    MissingKey(&'static str),
    BadNumber { key: String, value: String },
    OutOfRange { key: String, value: f64 },
}
impl fmt::Display for ConfigError {
    fn fmt(&self, f: &mut fmt::Formatter) -> fmt::Result {
        match self {
            ConfigError::MissingKey(k) => write!(f, "missing key '{k}'"),
            ConfigError::BadNumber { key, value } => write!(f, "'{key}' is not a number: '{value}'"),
            ConfigError::OutOfRange { key, value } => write!(f, "'{key}' out of range: {value}"),
        }
    }
}
impl std::error::Error for ConfigError {}

#[derive(Debug)]
struct Train { lr: f64, epochs: u32 }

fn get<'a>(text: &'a str, key: &'static str) -> Result<&'a str, ConfigError> {
    text.lines()
        .filter_map(|l| l.split_once('='))
        .find(|(k, _)| k.trim() == key)
        .map(|(_, v)| v.trim())
        .ok_or(ConfigError::MissingKey(key))
}
fn num(text: &str, key: &'static str) -> Result<f64, ConfigError> {
    let raw = get(text, key)?;
    raw.parse::<f64>().map_err(|_| ConfigError::BadNumber { key: key.into(), value: raw.into() })
}
fn parse(text: &str) -> Result<Train, ConfigError> {
    let lr = num(text, "lr")?;
    if !(0.0..1.0).contains(&lr) { return Err(ConfigError::OutOfRange { key: "lr".into(), value: lr }); }
    let epochs = num(text, "epochs")? as u32;
    Ok(Train { lr, epochs })
}
fn main() {
    for cfg in ["lr = 0.001\nepochs = 10", "epochs = 10", "lr = fast\nepochs = 3", "lr = 5\nepochs = 3"] {
        match parse(cfg) {
            Ok(t) => println!("ok: {t:?}"),
            Err(e) => println!("error: {e}"),
        }
    }
}`), output: R`
ok: Train { lr: 0.001, epochs: 10 }
error: missing key 'lr'
error: 'lr' is not a number: 'fast'
error: 'lr' out of range: 5`,
      tip: "In applications, the anyhow crate gives one convenient error type with context (.context(\"loading config\")); in libraries, thiserror derives Display and Error for your enum." },
    { t: "Converting between error types", body: `<p><code>?</code> calls <code>From::from</code> on the error, so implementing <code>From&lt;std::io::Error&gt; for MyError</code> lets you use <code>?</code> on I/O calls inside functions returning <code>Result&lt;T, MyError&gt;</code>. <code>Box&lt;dyn std::error::Error&gt;</code> accepts any error, handy in <code>main</code> and scripts.</p>`, code: rs(R`
use std::error::Error;
fn mean_of(text: &str) -> Result<f64, Box<dyn Error>> {
    let nums: Vec<f64> = text.split(',').map(|s| s.trim().parse::<f64>()).collect::<Result<_, _>>()?;
    if nums.is_empty() { return Err("no numbers".into()); }
    Ok(nums.iter().sum::<f64>() / nums.len() as f64)
}
fn main() {
    println!("{:?}", mean_of("1, 2, 3.5").map(|m| (m * 100.0).round() / 100.0));
    println!("{}", mean_of("1, x, 3").unwrap_err());
}`), output: R`
Ok(2.17)
invalid float literal` },
  ],
  recall: [["Result variants?", "Ok(T) and Err(E)."], ["What does ? do?", "Unwraps Ok, or returns the Err early (converting it with From)."], ["When is panic appropriate?", "For bugs and impossible states, not expected failures."], ["Crates for errors in apps vs libraries?", "anyhow for apps, thiserror for libraries."], ["Collecting an iterator of Results?", "collect::<Result<Vec<_>, _>>() stops at the first error."]],
});

ins("traits", {
  id: "rust-iter-lab", title: "Traits, generics and iterators: a tiny tokenizer and vector math",
  lead: "Define a Tokenizer trait with two implementations, write generic functions over it, and use iterator chains for fast, allocation-light numeric code.",
  sections: [
    { t: "Traits are interfaces", body: `<p>A <b>trait</b> declares methods a type must provide (like a Python protocol or abstract base class). Functions can accept any type implementing a trait: statically with generics (<code>fn f&lt;T: Tokenizer&gt;(t: &amp;T)</code> or <code>impl Tokenizer</code>, compiled separately per type, zero cost) or dynamically with <code>&amp;dyn Tokenizer</code> (one compiled function, a virtual call).</p>`, code: rs(R`
use std::collections::HashMap;
trait Tokenizer {
    fn encode(&self, text: &str) -> Vec<u32>;
    fn name(&self) -> String { "tokenizer".into() }      // default method
}
struct Bytes;
impl Tokenizer for Bytes {
    fn encode(&self, text: &str) -> Vec<u32> { text.bytes().map(u32::from).collect() }
    fn name(&self) -> String { "bytes".into() }
}
struct Words { vocab: HashMap<String, u32> }
impl Words {
    fn fit(corpus: &str) -> Self {
        let mut vocab = HashMap::new();
        for w in corpus.split_whitespace() { let n = vocab.len() as u32; vocab.entry(w.to_string()).or_insert(n + 1); }
        Self { vocab }
    }
}
impl Tokenizer for Words {
    fn encode(&self, text: &str) -> Vec<u32> {
        text.split_whitespace().map(|w| *self.vocab.get(w).unwrap_or(&0)).collect()
    }
}
fn report(t: &impl Tokenizer, text: &str) {                  // generic: static dispatch
    let ids = t.encode(text);
    println!("{:<9} {} tokens {:?}", t.name(), ids.len(), &ids[..ids.len().min(6)]);
}
fn main() {
    let words = Words::fit("the cat sat on the mat");
    report(&Bytes, "the cat");
    report(&words, "the cat sat by the dog");
    let all: Vec<Box<dyn Tokenizer>> = vec![Box::new(Bytes), Box::new(Words::fit("a b c"))];   // dynamic dispatch
    println!("{:?}", all.iter().map(|t| t.encode("a c").len()).collect::<Vec<_>>());
}`), output: R`
bytes     7 tokens [116, 104, 101, 32, 99, 97]
tokenizer 6 tokens [1, 2, 3, 0, 1, 0]
[3, 2]` },
    { t: "Iterator chains", body: `<p>Iterators are lazy and compile to tight loops, often as fast as hand-written indexing (bounds checks are removed). <code>map</code>, <code>filter</code>, <code>zip</code>, <code>enumerate</code>, <code>fold</code>, <code>sum</code>, <code>collect</code> cover most numeric code.</p>`, code: rs(R`
fn dot(a: &[f32], b: &[f32]) -> f32 { a.iter().zip(b).map(|(x, y)| x * y).sum() }
fn norm(a: &[f32]) -> f32 { dot(a, a).sqrt() }
fn cosine(a: &[f32], b: &[f32]) -> f32 { dot(a, b) / (norm(a) * norm(b)) }
fn softmax(logits: &[f32]) -> Vec<f32> {
    let m = logits.iter().copied().fold(f32::NEG_INFINITY, f32::max);   // subtract max for stability
    let exps: Vec<f32> = logits.iter().map(|x| (x - m).exp()).collect();
    let z: f32 = exps.iter().sum();
    exps.into_iter().map(|e| e / z).collect()
}
fn top_k(scores: &[f32], k: usize) -> Vec<(usize, f32)> {
    let mut idx: Vec<(usize, f32)> = scores.iter().copied().enumerate().collect();
    idx.sort_by(|a, b| b.1.total_cmp(&a.1));
    idx.into_iter().take(k).collect()
}
fn main() {
    let q = [0.1, 0.9, 0.2];
    let docs = [[0.1, 0.8, 0.3], [0.9, 0.1, 0.0], [0.2, 0.7, 0.1]];
    let sims: Vec<f32> = docs.iter().map(|d| cosine(&q, d)).collect();
    println!("cosine: {:?}", sims.iter().map(|s| (s * 1000.0).round() / 1000.0).collect::<Vec<_>>());
    println!("top-2: {:?}", top_k(&sims, 2).iter().map(|(i, _)| i).collect::<Vec<_>>());
    let p = softmax(&[2.0, 1.0, 0.1, 1000.0]);
    println!("softmax with a huge logit stays finite: {:?}", p.iter().map(|x| (x * 1000.0).round() / 1000.0).collect::<Vec<_>>());
}`), output: R`
cosine: [0.99, 0.214, 0.983]
top-2: [0, 2]
softmax with a huge logit stays finite: [0.0, 0.0, 0.0, 1.0]` },
  ],
  recall: [["What is a trait?", "A set of methods a type promises to implement (an interface)."], ["impl Trait / generics vs dyn Trait?", "Static dispatch (monomorphised, zero cost) vs dynamic dispatch (vtable, one function)."], ["Are Rust iterators eager or lazy?", "Lazy, until consumed by collect, sum, for, etc."], ["Compare floats for sorting?", "total_cmp (f32 is not Ord because of NaN)."], ["Why subtract the max in softmax?", "Prevents overflow in exp."]],
});

ins("concurrency", {
  id: "rust-concurrency-lab", title: "Fearless concurrency lab: threads, channels, Arc and Mutex",
  lead: "Split work across threads with scoped threads, pass results through channels, share state safely with Arc<Mutex>, and see why data races cannot compile.",
  sections: [
    { t: "Scoped threads for data parallelism", body: `<p><code>std::thread::scope</code> lets threads borrow local data safely because all of them are joined before the scope ends. Split a slice into chunks, process each on its own thread, combine results. (For real projects, the <b>rayon</b> crate does this with <code>par_iter()</code>.)</p>`, code: rs(R`
use std::thread;
fn main() {
    let data: Vec<u64> = (1..=1_000_000).collect();
    let n_threads = 4;
    let chunk = data.len().div_ceil(n_threads);
    let partials: Vec<u64> = thread::scope(|s| {
        let handles: Vec<_> = data.chunks(chunk)
            .map(|part| s.spawn(move || part.iter().map(|x| x * x % 7).sum::<u64>()))
            .collect();
        handles.into_iter().map(|h| h.join().unwrap()).collect()
    });
    let serial: u64 = data.iter().map(|x| x * x % 7).sum();
    println!("partials {partials:?}");
    println!("parallel total {} == serial {}: {}", partials.iter().sum::<u64>(), serial, partials.iter().sum::<u64>() == serial);
}`), output: R`
partials [500001, 500000, 500001, 499997]
parallel total 1999999 == serial 1999999: true` },
    { t: "Channels: workers send results", body: `<p>A channel (<code>mpsc</code>: multiple producers, single consumer) moves values between threads; ownership of each message moves with it, so no locking is needed. This is the pipeline pattern: loaders produce batches, a consumer trains on them.</p>`, code: rs(R`
use std::sync::mpsc;
use std::thread;
fn main() {
    let (tx, rx) = mpsc::channel::<(usize, Vec<f32>)>();
    let mut handles = Vec::new();
    for worker in 0..3 {
        let tx = tx.clone();
        handles.push(thread::spawn(move || {
            for b in 0..2 {
                let batch: Vec<f32> = (0..4).map(|i| (worker * 10 + b * 4 + i) as f32).collect();
                tx.send((worker, batch)).unwrap();
            }
        }));
    }
    drop(tx);                                         // close our copy so rx ends when workers finish
    let mut received: Vec<(usize, Vec<f32>)> = rx.iter().collect();
    for h in handles { h.join().unwrap(); }
    received.sort_by(|a, b| a.0.cmp(&b.0).then(a.1[0].total_cmp(&b.1[0])));
    println!("{} batches", received.len());
    for (w, b) in received.iter().take(3) { println!("worker {w}: {b:?}"); }
}`), output: R`
6 batches
worker 0: [0.0, 1.0, 2.0, 3.0]
worker 0: [4.0, 5.0, 6.0, 7.0]
worker 1: [10.0, 11.0, 12.0, 13.0]` },
    { t: "Shared state: Arc<Mutex<T>>", body: `<p><code>Arc</code> (atomic reference count) lets several threads own the same value; <code>Mutex</code> guards mutation. The type system enforces it: a plain <code>&amp;mut</code> or a non-thread-safe <code>Rc</code> cannot be sent to another thread, so the Python-style lost-update race simply does not compile.</p>`, code: rs(R`
use std::sync::{Arc, Mutex, atomic::{AtomicU64, Ordering}};
use std::thread;
fn main() {
    let counter = Arc::new(Mutex::new(0u64));
    let fast = Arc::new(AtomicU64::new(0));                // lock-free for simple counters
    let handles: Vec<_> = (0..4).map(|_| {
        let (c, f) = (Arc::clone(&counter), Arc::clone(&fast));
        thread::spawn(move || {
            for _ in 0..100_000 {
                *c.lock().unwrap() += 1;
                f.fetch_add(1, Ordering::Relaxed);
            }
        })
    }).collect();
    for h in handles { h.join().unwrap(); }
    println!("mutex counter = {}", *counter.lock().unwrap());
    println!("atomic counter = {}", fast.load(Ordering::Relaxed));
    // let mut n = 0; thread::spawn(|| n += 1);
    // error[E0373]: closure may outlive the current function, but it borrows 'n'
}`), output: R`
mutex counter = 400000
atomic counter = 400000` },
    { t: "Async with tokio", body: `<p>For I/O-heavy services (calling model APIs, serving HTTP), use async Rust with the <b>tokio</b> runtime: thousands of concurrent tasks on a few threads. It needs the tokio crate, so this one is shown without output.</p>`, code: { title: "main.rs (with tokio and reqwest)", rs: R`
// Cargo.toml: tokio = { version = "1", features = ["full"] }, reqwest = { version = "0.12", features = ["json"] }
#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let client = reqwest::Client::new();
    let urls = ["https://example.com", "https://example.org"];
    let tasks: Vec<_> = urls.iter().map(|u| {
        let (c, u) = (client.clone(), u.to_string());
        tokio::spawn(async move { c.get(&u).send().await.map(|r| (u, r.status())) })
    }).collect();
    for t in tasks {
        let (url, status) = t.await??;
        println!("{url}: {status}");
    }
    Ok(())
}` } },
  ],
  recall: [["Why can scoped threads borrow local data?", "All threads are joined before the scope ends."], ["mpsc stands for?", "Multiple producer, single consumer."], ["Arc vs Rc?", "Arc uses atomic reference counting and is thread-safe; Rc is not."], ["Cheapest shared counter?", "An atomic (AtomicU64)."], ["Crate for data parallel iterators?", "rayon (par_iter)."], ["Runtime for async I/O?", "tokio."]],
});

ins("ml", {
  id: "rust-ml-scratch", title: "Machine learning from scratch in plain Rust",
  lead: "Train logistic regression with gradient descent using only the standard library: data generation, a matrix-free forward pass, gradients, and evaluation. The same algorithm as the Python chapters, now with Rust's types and speed.",
  sections: [
    { t: "The model and the loop", body: `<p>Logistic regression: p = σ(w·x + b), loss = binary cross-entropy, gradient ∂L/∂w = (p − y)·x averaged over the batch. We generate two Gaussian blobs with a tiny deterministic random-number generator (no crates), train with full-batch gradient descent, and report accuracy.</p>`, code: rs(R`
struct Rng(u64);                                       // xorshift: tiny deterministic PRNG
impl Rng {
    fn next_f64(&mut self) -> f64 {
        self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17;
        (self.0 >> 11) as f64 / (1u64 << 53) as f64
    }
    fn normal(&mut self) -> f64 {                      // Box-Muller
        let (u1, u2) = (self.next_f64().max(1e-12), self.next_f64());
        (-2.0 * u1.ln()).sqrt() * (2.0 * std::f64::consts::PI * u2).cos()
    }
}
fn sigmoid(z: f64) -> f64 { 1.0 / (1.0 + (-z).exp()) }

fn main() {
    let mut rng = Rng(42);
    let (mut xs, mut ys) = (Vec::new(), Vec::new());
    for i in 0..400 {
        let label = (i % 2) as f64;
        let c = if label == 1.0 { 1.5 } else { -1.5 };
        xs.push([c + rng.normal(), c + rng.normal()]);
        ys.push(label);
    }
    let (train_x, test_x) = xs.split_at(300);
    let (train_y, test_y) = ys.split_at(300);

    let (mut w, mut b, lr) = ([0.0_f64; 2], 0.0_f64, 0.5);
    for epoch in 0..=200 {
        let (mut gw, mut gb, mut loss) = ([0.0; 2], 0.0, 0.0);
        for (x, &y) in train_x.iter().zip(train_y) {
            let p = sigmoid(w[0] * x[0] + w[1] * x[1] + b);
            loss -= y * p.max(1e-12).ln() + (1.0 - y) * (1.0 - p).max(1e-12).ln();
            gw[0] += (p - y) * x[0]; gw[1] += (p - y) * x[1]; gb += p - y;
        }
        let n = train_x.len() as f64;
        for j in 0..2 { w[j] -= lr * gw[j] / n; }
        b -= lr * gb / n;
        if epoch % 50 == 0 { println!("epoch {epoch:>3} loss {:.4}", loss / n); }
    }
    let correct = test_x.iter().zip(test_y)
        .filter(|(x, y)| (sigmoid(w[0] * x[0] + w[1] * x[1] + b) > 0.5) == (**y == 1.0))
        .count();
    println!("w = [{:.3}, {:.3}], b = {:.3}", w[0], w[1], b);
    println!("test accuracy {}/{} = {:.3}", correct, test_x.len(), correct as f64 / test_x.len() as f64);
}`, "main.rs (no dependencies)"), output: R`
epoch   0 loss 0.6931
epoch  50 loss 0.0601
epoch 100 loss 0.0513
epoch 150 loss 0.0479
epoch 200 loss 0.0461
w = [2.407, 2.246], b = 0.023
test accuracy 99/100 = 0.990`,
      tip: "For real work use crates: ndarray for n-dimensional arrays, linfa for classical ML, candle or burn for neural networks with GPU support." },
    { t: "Where Rust fits in an ML stack", body: `<ul><li><b>Preprocessing at scale</b>: tokenisation, deduplication, parsing terabytes of text (multi-threaded, low memory).</li><li><b>Inference servers</b>: small static binaries with predictable latency (candle, ort for ONNX Runtime, mistral.rs).</li><li><b>Python extensions</b>: move the slow loop into Rust with PyO3 and ship a wheel built by maturin.</li><li><b>Edge and WebAssembly</b>: run models in browsers and devices.</li></ul>` },
  ],
  recall: [["Logistic regression gradient for w?", "Average of (p − y)·x."], ["Crate for n-dimensional arrays?", "ndarray."], ["Crates for neural networks in Rust?", "candle, burn."], ["Tool to build a Python wheel from Rust?", "maturin (with PyO3)."], ["Typical Rust roles in AI systems?", "Data preprocessing, tokenizers, inference servers, Python extensions, edge/WASM."]],
});

})();
