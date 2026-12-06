/* Subject: Rust for AI engineering */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "rust", title: "Rust for AI", icon: "Rs", group: "Engineering & systems",
  blurb: "The systems language behind tokenizers, safetensors, Polars, uv, Qdrant and fast inference servers. Ownership, types, errors, traits, iterators, concurrency, async, then tensors with Candle and Burn and Python extensions with PyO3.",
  whyLearn: "When Python is too slow, too memory-hungry or too hard to ship, AI teams reach for Rust: tokenizers, data pipelines, vector databases, inference servers, edge and WebAssembly deployment, and speeding up Python hot spots. Rust gives C++-level speed with memory safety and fearless concurrency.",
  outcomes: ["Write idiomatic Rust: ownership, borrowing, lifetimes, structs, enums, pattern matching", "Handle errors with Result, Option and the ? operator", "Use traits, generics and iterators fluently", "Write safe concurrent and async code (rayon, tokio)", "Call LLM APIs and build an HTTP service (reqwest, serde, axum)", "Run tensors and models with ndarray, Candle or Burn, and speed up Python with PyO3"],
  chapters: [
  {
    id: "setup", title: "Setup, cargo and the first program",
    lead: "One toolchain manager, one build tool, one package registry. Rust tooling is a pleasure.",
    body: `<p>Install with <b>rustup</b> (manages compiler versions). <b>cargo</b> creates projects, builds, tests, runs benchmarks, formats (<code>cargo fmt</code>), lints (<code>cargo clippy</code>) and fetches crates from <b>crates.io</b>. <code>Cargo.toml</code> lists dependencies; <code>Cargo.lock</code> pins them.</p>
<p>Build modes: <code>cargo run</code> builds in debug (fast compile, slow code, overflow checks); <code>cargo run --release</code> enables optimisations, often 10–50× faster. Always benchmark in release.</p>
<p>Variables are <b>immutable by default</b> (<code>let x = 5;</code>); opt in to mutation with <code>let mut</code>. Types are inferred but static. Integer types are explicit (<code>i32</code>, <code>u64</code>, <code>usize</code> for indexes), floats are <code>f32</code>/<code>f64</code>. Expressions return values: the last line of a block without a semicolon is its value.</p>`,
    code: { title: "Hello, tokens", sh: R`
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
cargo new token-stats && cd token-stats
cargo add serde --features derive
cargo add serde_json
cargo run --release
cargo clippy && cargo fmt && cargo test
`, rs: R`
fn word_count(text: &str) -> usize {
    text.split_whitespace().count()          // last expression = return value
}

fn main() {
    let doc = "Attention is all you need";
    let n = word_count(doc);
    let approx_tokens = (n as f64 / 0.75).ceil() as usize;   // explicit casts
    let mut total = 0;
    for w in doc.split_whitespace() { total += w.len(); }
    println!("{n} words, ~{approx_tokens} tokens, {total} letters");
}
` },
    recall: [["Debug vs release builds?", "Debug compiles fast with checks; release (--release) is optimised and much faster."], ["Default mutability?", "Immutable; use let mut to allow mutation."], ["Linter and formatter?", "cargo clippy and cargo fmt."]],
  },
  {
    id: "ownership", title: "Ownership, borrowing and lifetimes",
    lead: "Rust's central idea: every value has one owner, and the compiler checks every reference. No garbage collector, no dangling pointers, no data races.",
    body: `<p><b>Three rules:</b> (1) each value has one owner; (2) when the owner goes out of scope, the value is dropped (memory freed); (3) assigning or passing a heap value <b>moves</b> ownership, so the old name can no longer be used. Cheap <code>Copy</code> types (integers, floats, bools) are copied instead.</p>
<p><b>Borrowing:</b> instead of moving, lend a reference. Either <b>many shared</b> references (<code>&amp;T</code>, read-only) <b>or one mutable</b> reference (<code>&amp;mut T</code>), never both at once. This single rule prevents data races and iterator invalidation at compile time.</p>
<p><b>Lifetimes</b> are the compiler's way of proving a reference never outlives the data it points to. Usually inferred; you annotate (<code>'a</code>) when a function returns a reference derived from its inputs.</p>
<p><b>Mental model from Python:</b> in Python every name is a shared, garbage-collected reference. In Rust you decide: give it away (move), lend it (<code>&amp;</code>), lend it for writing (<code>&amp;mut</code>), duplicate it (<code>.clone()</code>), or share ownership explicitly (<code>Rc</code>/<code>Arc</code>).</p>`,
    code: { title: "Move, borrow, mutate", rs: R`
fn total_len(docs: &[String]) -> usize {          // borrow a slice, read-only
    docs.iter().map(|d| d.len()).sum()
}
fn add_doc(docs: &mut Vec<String>, d: &str) {      // exclusive mutable borrow
    docs.push(d.to_string());
}
fn longest<'a>(a: &'a str, b: &'a str) -> &'a str { // result lives as long as both inputs
    if a.len() >= b.len() { a } else { b }
}
fn main() {
    let mut docs = vec![String::from("hello world")];
    add_doc(&mut docs, "rust is fast");
    println!("{} chars in {} docs", total_len(&docs), docs.len());

    let moved = docs;              // ownership moves
    // println!("{}", docs.len()); // compile error: value used after move
    let copy = moved.clone();      // explicit deep copy when you really need one
    println!("{}", longest(&moved[0], &copy[1]));
}
`, py: R`
# the Python equivalent never complains, and that is the point:
docs = ["hello world"]
alias = docs              # both names share one list
alias.append("surprise")  # docs changed too; Rust would make you write &mut explicitly
print(docs)
` },
    why: [["Why does Rust allow many readers or one writer, never both?", "<p>A data race needs two accesses to the same memory at the same time, at least one a write. Forbidding shared mutation at compile time makes data races impossible in safe Rust, which is why parallel code in Rust is 'fearless'.</p>"]],
    recall: [["What happens on let b = a for a String?", "Ownership moves to b; a can no longer be used."], ["The borrowing rule?", "Any number of &T or exactly one &mut T at a time."], ["What do lifetimes guarantee?", "References never outlive the data they point to."]],
  },
  {
    id: "types", title: "Structs, enums and pattern matching",
    lead: "Model your domain precisely, so invalid states cannot be represented.",
    body: `<p><b>Structs</b> group fields; <code>impl</code> blocks add methods (<code>&amp;self</code>, <code>&amp;mut self</code>, or <code>self</code> to consume). <b>Enums</b> are tagged unions: each variant can carry different data. Combined with exhaustive <b>match</b>, the compiler forces you to handle every case.</p>
<p>Example: an LLM message is <i>either</i> text, <i>or</i> a tool call with a name and JSON arguments, <i>or</i> a tool result. In Python you would use a dict with optional keys; in Rust an enum makes each shape explicit.</p>
<p><code>#[derive(Debug, Clone, PartialEq)]</code> auto-implements common traits; with <code>serde</code>, <code>#[derive(Serialize, Deserialize)]</code> gives JSON conversion.</p>`,
    code: { title: "A chat message type with serde", rs: R`
use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
#[serde(tag = "type", rename_all = "snake_case")]
enum Content {
    Text { text: String },
    ToolCall { id: String, name: String, arguments: serde_json::Value },
    ToolResult { id: String, output: String },
}

#[derive(Debug, Serialize, Deserialize)]
struct Message { role: String, content: Vec<Content> }

impl Message {
    fn text(role: &str, t: &str) -> Self {
        Message { role: role.into(), content: vec![Content::Text { text: t.into() }] }
    }
    fn describe(&self) -> String {
        self.content.iter().map(|c| match c {               // must cover every variant
            Content::Text { text } => format!("text({} chars)", text.len()),
            Content::ToolCall { name, .. } => format!("call {name}"),
            Content::ToolResult { output, .. } => format!("result {output}"),
        }).collect::<Vec<_>>().join(", ")
    }
}

fn main() -> Result<(), serde_json::Error> {
    let raw = r#"{"role":"assistant","content":[{"type":"tool_call","id":"c1","name":"search","arguments":{"q":"rust"}}]}"#;
    let m: Message = serde_json::from_str(raw)?;
    println!("{}", m.describe());
    println!("{}", serde_json::to_string(&Message::text("user", "hi"))?);
    Ok(())
}
` },
    recall: [["What makes match safer than if/elif?", "It must be exhaustive: every enum variant must be handled."], ["Which crate gives JSON (de)serialisation?", "serde (+ serde_json)."], ["What does &self vs self mean in a method?", "Borrow the instance vs take ownership (consume it)."]],
  },
  {
    id: "errors", title: "Errors: Option, Result and ?",
    lead: "No exceptions and no null. Failure is a value you must handle, and the ? operator makes it painless.",
    body: `<p><code>Option&lt;T&gt;</code> is <code>Some(value)</code> or <code>None</code>. <code>Result&lt;T, E&gt;</code> is <code>Ok(value)</code> or <code>Err(error)</code>. The <b>?</b> operator returns early with the error if there is one, otherwise unwraps the value: Rust's equivalent of letting an exception propagate, but visible in the signature.</p>
<p>Libraries define error types (often with <code>thiserror</code>); applications usually use <code>anyhow::Result</code> for convenient error chains with context (<code>.context("loading config")</code>). <code>unwrap()</code> and <code>expect()</code> panic on errors: fine in tests and prototypes, avoid in production paths.</p>`,
    code: { title: "Parse a JSONL dataset robustly", rs: R`
use anyhow::{Context, Result};
use serde::Deserialize;
use std::fs::File;
use std::io::{BufRead, BufReader};

#[derive(Deserialize)]
struct Example { question: String, answer: String }

fn load(path: &str) -> Result<(Vec<Example>, usize)> {
    let file = File::open(path).with_context(|| format!("opening {path}"))?;
    let mut good = Vec::new();
    let mut bad = 0;
    for (i, line) in BufReader::new(file).lines().enumerate() {
        let line = line.with_context(|| format!("reading line {}", i + 1))?;
        match serde_json::from_str::<Example>(&line) {
            Ok(ex) if !ex.question.trim().is_empty() => good.push(ex),
            _ => bad += 1,
        }
    }
    Ok((good, bad))
}

fn main() -> Result<()> {
    let (data, bad) = load("data/clean.jsonl")?;
    let first = data.first().map(|e| e.answer.as_str()).unwrap_or("<empty>");
    println!("{} examples, {bad} skipped, first answer: {first}", data.len());
    Ok(())
}
` },
    recall: [["What does ? do?", "Returns early with the Err/None, otherwise unwraps the value."], ["anyhow vs thiserror?", "anyhow for applications (easy context chains); thiserror for libraries (typed errors)."], ["When is unwrap acceptable?", "Tests, prototypes, or when failure is truly impossible."]],
  },
  {
    id: "traits", title: "Traits, generics, closures and iterators",
    lead: "Write code once for many types, and process data with iterator chains as fast as hand-written loops.",
    body: `<p>A <b>trait</b> is a set of methods a type promises to implement (like a Python Protocol or a Java interface). <b>Generics</b> with trait bounds (<code>fn index&lt;E: Embedder&gt;(e: &amp;E)</code>) are compiled into specialised code for each type: zero runtime cost. <code>dyn Trait</code> gives runtime polymorphism when you need a list of different implementations (for example, several LLM providers).</p>
<p><b>Closures</b> capture their environment (<code>|x| x * scale</code>). <b>Iterators</b> are lazy chains: <code>.iter().filter(...).map(...).sum()</code>. The compiler fuses them into a single loop, so they are as fast as manual loops, and with <b>rayon</b> changing <code>.iter()</code> to <code>.par_iter()</code> runs them on all cores.</p>`,
    code: { title: "A provider-agnostic embedder trait and a top-k search", rs: R`
trait Embedder {
    fn name(&self) -> &str;
    fn embed(&self, text: &str) -> Vec<f32>;
}
struct HashEmbedder { dim: usize }
impl Embedder for HashEmbedder {
    fn name(&self) -> &str { "hash" }
    fn embed(&self, text: &str) -> Vec<f32> {
        let mut v = vec![0.0; self.dim];
        for w in text.to_lowercase().split_whitespace() {
            let h = w.bytes().fold(0usize, |a, b| a.wrapping_mul(31).wrapping_add(b as usize));
            v[h % self.dim] += 1.0;
        }
        let n = v.iter().map(|x| x * x).sum::<f32>().sqrt().max(1e-9);
        v.into_iter().map(|x| x / n).collect()
    }
}
fn top_k<E: Embedder>(e: &E, query: &str, docs: &[&str], k: usize) -> Vec<(f32, String)> {
    let q = e.embed(query);
    let mut scored: Vec<(f32, String)> = docs.iter()
        .map(|d| (e.embed(d).iter().zip(&q).map(|(a, b)| a * b).sum(), d.to_string()))
        .collect();
    scored.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
    scored.into_iter().take(k).collect()
}
fn main() {
    let e = HashEmbedder { dim: 256 };
    let docs = ["reset your password in settings", "invoices are emailed monthly", "change password securely"];
    for (s, d) in top_k(&e, "how to change my password", &docs, 2) { println!("{s:.3} {d} ({})", e.name()); }
}
` },
    recall: [["Static vs dynamic dispatch?", "Generics (monomorphised, zero cost) vs dyn Trait (vtable at runtime)."], ["Are iterator chains slower than loops?", "No, they compile to equivalent loops (zero-cost abstraction)."], ["How to parallelise an iterator?", "rayon: .par_iter()."]],
  },
  {
    id: "concurrency", title: "Concurrency and async: rayon, threads, tokio",
    lead: "CPU parallelism without data races, and async I/O for thousands of concurrent API calls.",
    body: `<p><b>Data parallelism:</b> rayon splits iterator work across a thread pool. There is no GIL, so CPU-bound work (tokenising a corpus, computing features) scales with cores.</p>
<p><b>Threads and sharing:</b> <code>std::thread</code>, channels (<code>mpsc</code>), <code>Arc</code> (shared ownership across threads) and <code>Mutex</code>/<code>RwLock</code>. The compiler's <code>Send</code>/<code>Sync</code> traits reject unsafe sharing at compile time.</p>
<p><b>Async:</b> <code>async fn</code> + <code>.await</code> with the <b>tokio</b> runtime, the standard for network services. Limit concurrency with a <code>Semaphore</code> or <code>buffer_unordered</code>, as in Python's asyncio, but with real parallelism across cores as well.</p>`,
    code: { title: "Call an LLM API concurrently with reqwest + tokio", rs: R`
// Cargo.toml: tokio = { version = "1", features = ["full"] }, reqwest = { version = "0.12", features = ["json"] },
//             serde_json = "1", futures = "0.3", anyhow = "1"
use futures::stream::{self, StreamExt};
use serde_json::json;

async fn ask(client: &reqwest::Client, key: &str, prompt: String) -> anyhow::Result<String> {
    let body = json!({"model": "deepseek-chat", "messages": [{"role": "user", "content": prompt}], "max_tokens": 64});
    let v: serde_json::Value = client.post("https://api.deepseek.com/chat/completions")
        .bearer_auth(key).json(&body).send().await?.error_for_status()?.json().await?;
    Ok(v["choices"][0]["message"]["content"].as_str().unwrap_or_default().to_string())
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let key = std::env::var("DEEPSEEK_API_KEY")?;            // any OpenAI-compatible endpoint works
    let client = reqwest::Client::new();
    let prompts: Vec<String> = (1..=20).map(|i| format!("Give one fact about the number {i}.")).collect();
    let results: Vec<_> = stream::iter(prompts)
        .map(|p| { let c = &client; let k = &key; async move { ask(c, k, p).await } })
        .buffer_unordered(8)                                  // at most 8 requests in flight
        .collect().await;
    let ok = results.iter().filter(|r| r.is_ok()).count();
    println!("{ok}/{} succeeded", results.len());
    Ok(())
}
` },
    recall: [["Rust equivalent of asyncio.gather with a limit?", "futures stream + buffer_unordered(n) (or a tokio Semaphore)."], ["Arc vs Rc?", "Arc is atomically reference-counted and thread-safe; Rc is single-threaded."], ["What prevents unsafe sharing across threads?", "Send and Sync traits checked at compile time."]],
  },
  {
    id: "ml", title: "Tensors and models in Rust: ndarray, Candle, Burn",
    lead: "Rust can run, and even train, neural networks, and it shines for small fast binaries and edge deployment.",
    body: `<table class="mini-table"><thead><tr><th>Crate</th><th>What</th><th>Use for</th></tr></thead><tbody>
<tr><td>ndarray</td><td>NumPy-like n-d arrays</td><td>numeric code, classical ML</td></tr>
<tr><td>Polars</td><td>DataFrames (the Rust core of Python Polars)</td><td>data pipelines</td></tr>
<tr><td>Candle (Hugging Face)</td><td>minimal PyTorch-like tensors with CUDA/Metal, many LLM/vision model implementations</td><td>serverless and edge inference, loading safetensors from the Hub</td></tr>
<tr><td>Burn</td><td>full DL framework with autodiff and swappable backends (CUDA, WGPU, Metal, ndarray)</td><td>training and portable inference</td></tr>
<tr><td>tokenizers</td><td>the Hugging Face tokenizer library itself</td><td>fast tokenisation anywhere</td></tr>
<tr><td>ort</td><td>ONNX Runtime bindings</td><td>run exported models from any framework</td></tr>
<tr><td>mistral.rs, llama.cpp bindings</td><td>LLM inference engines</td><td>local LLM serving</td></tr>
<tr><td>linfa, smartcore</td><td>classical ML algorithms</td><td>scikit-learn-like tasks</td></tr></tbody></table>
<p>Typical pattern: train in Python/PyTorch, export to safetensors or ONNX, serve from a Rust binary that starts in milliseconds and uses little memory.</p>`,
    code: { title: "Matmul and softmax in Candle", rs: R`
// Cargo.toml: candle-core = "0.9"
use candle_core::{Device, Tensor, D};

fn main() -> candle_core::Result<()> {
    let dev = Device::cuda_if_available(0)?;
    let q = Tensor::randn(0f32, 1.0, (2, 4, 8), &dev)?;          // (batch, seq, d)
    let k = Tensor::randn(0f32, 1.0, (2, 4, 8), &dev)?;
    let v = Tensor::randn(0f32, 1.0, (2, 4, 8), &dev)?;
    let scores = (q.matmul(&k.t()?)? / (8f64).sqrt())?;          // (2, 4, 4)
    let max = scores.max_keepdim(D::Minus1)?;
    let e = scores.broadcast_sub(&max)?.exp()?;
    let attn = e.broadcast_div(&e.sum_keepdim(D::Minus1)?)?;     // softmax
    let out = attn.matmul(&v)?;
    println!("attention output shape {:?}", out.shape());
    Ok(())
}
` },
    recall: [["Which Rust framework supports training with autodiff on many backends?", "Burn."], ["Hugging Face's Rust tensor library?", "Candle."], ["How do you run a PyTorch model in Rust without reimplementing it?", "Export to ONNX and use ort (or reimplement in Candle with safetensors weights)."]],
  },
  {
    id: "pyo3", title: "Speeding up Python with PyO3 and maturin",
    lead: "Keep Python for the glue, move the hot loop to Rust. This is how tokenizers, Polars, pydantic-core and ruff are built.",
    body: `<p><b>PyO3</b> lets you write Python modules in Rust: annotate functions with <code>#[pyfunction]</code> and a module with <code>#[pymodule]</code>. <b>maturin</b> builds and publishes the wheel. Release the GIL with <code>py.allow_threads</code> around heavy work so Python threads keep running, and use <code>rayon</code> inside for multi-core speed.</p>
<p>Good candidates: text normalisation and tokenisation, custom similarity search, parsing large files, feature computation in tight loops. Measure first; if NumPy can vectorise it, you may not need Rust.</p>`,
    code: { title: "A parallel n-gram counter callable from Python", rs: R`
// maturin new --bindings pyo3 fastgrams && cd fastgrams && cargo add rayon
use pyo3::prelude::*;
use rayon::prelude::*;
use std::collections::HashMap;

#[pyfunction]
fn count_bigrams(py: Python<'_>, docs: Vec<String>) -> HashMap<String, usize> {
    py.allow_threads(|| {                                  // release the GIL
        docs.par_iter()
            .map(|d| {
                let w: Vec<&str> = d.split_whitespace().collect();
                let mut m = HashMap::new();
                for p in w.windows(2) { *m.entry(format!("{} {}", p[0], p[1])).or_insert(0) += 1; }
                m
            })
            .reduce(HashMap::new, |mut a, b| { for (k, v) in b { *a.entry(k).or_insert(0) += v; } a })
    })
}

#[pymodule]
fn fastgrams(m: &Bound<'_, PyModule>) -> PyResult<()> {
    m.add_function(wrap_pyfunction!(count_bigrams, m)?)
}
// build: maturin develop --release
// python: import fastgrams; fastgrams.count_bigrams(["the cat sat", "the cat ran"])
` },
    recall: [["Tool that builds Rust Python wheels?", "maturin."], ["How do you let Python threads run during Rust work?", "py.allow_threads(...) releases the GIL."], ["Famous Python libraries written in Rust?", "tokenizers, Polars, pydantic-core, ruff, uv, orjson."]],
  },
  {
    id: "service", title: "Shipping an AI service in Rust",
    lead: "Put it together: an HTTP API that embeds, searches and calls a model, in one small binary.",
    body: `<p><b>axum</b> (on tokio) is the most popular web framework. Pattern: shared state in an <code>Arc</code> (model handle, index, HTTP client), typed JSON extractors with serde, tracing for logs, graceful shutdown. Build a static binary into a tiny container (distroless or scratch). Rust services typically use a fraction of the memory of a Python equivalent and have predictable latency without GC pauses.</p>
<p>Production AI infrastructure in Rust you can study: Hugging Face Text Embeddings Inference (TEI), Qdrant and LanceDB (vector databases), mistral.rs, the router in Text Generation Inference, and the OpenAI-compatible gateways many teams build.</p>`,
    code: { title: "A tiny search API with axum", rs: R`
// Cargo.toml: axum = "0.8", tokio = { version = "1", features = ["full"] }, serde = { version = "1", features = ["derive"] }
use axum::{extract::State, routing::post, Json, Router};
use serde::{Deserialize, Serialize};
use std::sync::Arc;

struct AppState { docs: Vec<String> }
#[derive(Deserialize)] struct Query { q: String, k: Option<usize> }
#[derive(Serialize)] struct Hit { doc: String, score: usize }

async fn search(State(st): State<Arc<AppState>>, Json(req): Json<Query>) -> Json<Vec<Hit>> {
    let terms: Vec<String> = req.q.to_lowercase().split_whitespace().map(String::from).collect();
    let mut hits: Vec<Hit> = st.docs.iter().map(|d| {
        let dl = d.to_lowercase();
        Hit { doc: d.clone(), score: terms.iter().filter(|t| dl.contains(t.as_str())).count() }
    }).filter(|h| h.score > 0).collect();
    hits.sort_by(|a, b| b.score.cmp(&a.score));
    hits.truncate(req.k.unwrap_or(3));
    Json(hits)
}

#[tokio::main]
async fn main() {
    let state = Arc::new(AppState { docs: vec!["Reset password in settings".into(), "Invoices are monthly".into()] });
    let app = Router::new().route("/search", post(search)).with_state(state);
    let listener = tokio::net::TcpListener::bind("0.0.0.0:8080").await.unwrap();
    axum::serve(listener, app).await.unwrap();
}
// curl -X POST localhost:8080/search -H 'content-type: application/json' -d '{"q":"password"}'
` },
    recall: [["Most popular Rust web framework?", "axum (on tokio)."], ["How is shared state passed to handlers?", "Arc<AppState> via with_state and the State extractor."], ["Name two Rust AI infrastructure projects.", "Qdrant, Text Embeddings Inference (also LanceDB, mistral.rs, Candle)."]],
  },
  ],
  cheats: [
    ["Toolchain", "rustup · cargo new/add/run --release/test · clippy · fmt"],
    ["Ownership", "one owner · move on assign · drop at scope end"],
    ["Borrowing", "many &T or one &mut T"],
    ["Types", "struct + impl · enum + exhaustive match · derive(Serialize, Deserialize)"],
    ["Errors", "Option / Result · ? · anyhow (apps) · thiserror (libs)"],
    ["Abstraction", "traits · generics (static) · dyn Trait (dynamic) · closures"],
    ["Iterators", "lazy, zero-cost; rayon par_iter for cores"],
    ["Async", "tokio · reqwest · buffer_unordered / Semaphore"],
    ["Sharing", "Arc + Mutex/RwLock; Send/Sync"],
    ["ML crates", "ndarray · Polars · Candle · Burn · tokenizers · ort · mistral.rs"],
    ["Python bridge", "PyO3 + maturin; py.allow_threads"],
    ["Services", "axum · serde · tracing · tiny static binaries"],
  ],
  projects: [["Rustlings + The Book", "Finish chapters 1–10 of The Rust Programming Language and all Rustlings exercises."], ["Fast tokenizer stats", "Use the tokenizers crate to count tokens for a 1 GB corpus with rayon; compare with Python."], ["Rust RAG service", "axum API: embed with Candle (a small sentence-embedding model), store in Qdrant, answer with an OpenAI-compatible LLM."], ["PyO3 speed-up", "Move a slow Python text-processing function to Rust and publish a wheel; benchmark 10×+."]],
  resources: [["The Rust Programming Language (The Book)", "https://doc.rust-lang.org/book/"], ["Rustlings", "https://github.com/rust-lang/rustlings"], ["Rust by Example", "https://doc.rust-lang.org/rust-by-example/"], ["Candle", "https://github.com/huggingface/candle"], ["Burn book", "https://burn.dev/books/burn/"], ["PyO3 user guide", "https://pyo3.rs/"], ["Tokio tutorial", "https://tokio.rs/tokio/tutorial"]],
});
})();
