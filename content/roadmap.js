/* Roadmap derived from the timeline: each phase walks a slice of history and adds modern practice. */
(function () {
const esc = ATLAS.esc;
const PHASES = [
  { id: "p0", title: "Phase 0 · Set up and learn how to learn", weeks: "Week 1",
    why: "Every later phase needs a working environment and a habit of building things, not just reading.",
    milestones: [],
    tasks: ["Install Python 3.12+, uv (fast package manager), VS Code or Cursor, Git; create a GitHub profile you'll fill with projects", "Install Rust with rustup; finish chapters 1–6 of 'The Rust Programming Language' (the Book)", "Set up a GPU option: Google Colab / Kaggle free GPUs, or a rented GPU (RunPod, Lambda, Vast)", "Get API keys for one closed model (OpenAI / Anthropic / Google) and one Chinese open model API (DeepSeek, Qwen, Kimi, GLM or MiniMax)", "Start a learning log (a markdown file or blog): one entry per milestone"],
    project: "Write a CLI in Python and in Rust that calls an LLM API and prints the answer with token counts and cost.",
    py: "Virtual envs, pip/uv, functions, classes, list/dict comprehensions, type hints", rs: "cargo, ownership, borrowing, structs, enums, Result/Option" },
  { id: "p1", title: "Phase 1 · Foundations: maths, Python, first neurons", weeks: "Weeks 2–6",
    why: "The 1943–1986 milestones are pure maths: weighted sums, linear separability, gradients. Without linear algebra, calculus and probability, later papers are unreadable.",
    milestones: ["mcculloch-pitts", "turing-dartmouth", "perceptron", "backprop"],
    tasks: ["Linear algebra: vectors, dot products, matrix multiply, transpose, norms, eigenvectors (3Blue1Brown + Strang 18.06)", "Calculus: derivatives, chain rule, partial derivatives, gradients", "Probability & statistics: Bayes, distributions, expectation, variance, maximum likelihood", "NumPy fluency: broadcasting, vectorisation, no Python loops over arrays", "Implement perceptron, micrograd-style autograd and a 2-layer MLP from scratch", "Rust: implement the same perceptron and an autodiff tape (as in the Backprop milestone)"],
    project: "From-scratch neural network library (Python) that trains an MLP on MNIST to > 95%, plus a Rust port of the forward pass.",
    py: "NumPy, matplotlib, Jupyter", rs: "Vec, slices, iterators, closures, traits" },
  { id: "p2", title: "Phase 2 · Classical ML and data skills", weeks: "Weeks 7–10",
    why: "Most business data is tabular, and the workflow (splits, leakage, metrics) from this era is how every model is evaluated, including LLMs.",
    milestones: ["expert-systems", "classical-ml"],
    tasks: ["pandas and Polars; SQL (joins, window functions); DuckDB", "scikit-learn pipelines, cross-validation, hyper-parameter search", "XGBoost/LightGBM; SHAP explanations", "Metrics: precision/recall, ROC-AUC vs PR-AUC, calibration, regression metrics", "One Kaggle tabular competition end-to-end"],
    project: "Churn or fraud model with time-based validation, SHAP report, and a small FastAPI service; add a Polars (Rust-powered) data pipeline.",
    py: "pandas/Polars, scikit-learn, XGBoost", rs: "polars crate, linfa, serde for CSV/JSON" },
  { id: "p3", title: "Phase 3 · Deep learning core with PyTorch", weeks: "Weeks 11–16",
    why: "CNNs, LSTMs, ResNets and the training toolkit are the vocabulary of every modern architecture.",
    milestones: ["cnn", "lstm", "gpu-imagenet", "alexnet", "resnet", "gans-vaes", "deep-rl"],
    tasks: ["PyTorch: tensors, autograd, nn.Module, DataLoader, training loops, mixed precision", "Train a CNN (LeNet → ResNet fine-tune) on an image dataset", "Train a character-level LSTM language model", "Debugging: overfit one batch, check gradients, LR finder, loss curves", "Read 3 papers fully: AlexNet, ResNet, Adam", "Tabular Q-learning and REINFORCE implementations", "Rust: run an ONNX-exported CNN with the 'ort' crate or Candle"],
    project: "Image classifier with transfer learning deployed behind a Rust (axum) HTTP service using ONNX Runtime.",
    py: "PyTorch, torchvision, W&B", rs: "candle or ort, axum, tokio" },
  { id: "p4", title: "Phase 4 · NLP, Transformers and building a GPT", weeks: "Weeks 17–22",
    why: "2013–2020 is the direct ancestry of every LLM. Building a small GPT yourself removes all the magic.",
    milestones: ["word2vec", "seq2seq-attention", "transformer", "pretraining", "gpt3-scaling"],
    tasks: ["Word2vec skip-gram from scratch; explore embeddings", "Implement attention, multi-head attention and a decoder block from scratch", "Build and train a ~10–50M parameter GPT on a text corpus (Karpathy's nanoGPT / 'build-nanogpt' path)", "Train a BPE tokenizer in Python and in Rust; compare with tiktoken / HF tokenizers", "Fine-tune a BERT-family model for classification", "Read: Attention Is All You Need, GPT-2, BERT, Chinchilla"],
    project: "Your own mini-GPT trained from scratch with your own BPE tokenizer, with loss curves and a scaling mini-study (3 model sizes).",
    py: "PyTorch, Hugging Face transformers/datasets/tokenizers", rs: "tokenizers crate, candle transformers examples" },
  { id: "p5", title: "Phase 5 · LLM application engineering (the core AI-engineer job)", weeks: "Weeks 23–30",
    why: "Most AI engineering roles in 2026 build products on top of models: prompting, RAG, tools, evaluation, cost and latency control.",
    milestones: ["rag", "prompting-tools", "open-weights", "clip-diffusion"],
    tasks: ["Use 3+ model APIs, including at least one Chinese provider via an OpenAI-compatible endpoint", "Structured outputs (JSON schema), function calling, streaming", "RAG: chunking, embeddings, hybrid BM25 + vectors, reranking, citations", "Build an evaluation set and harness (golden answers + LLM-as-judge + human review)", "Observability: traces, token/cost tracking (Langfuse or OpenTelemetry)", "Security: prompt injection, data leakage, PII handling", "Multimodal: image understanding and one image-generation pipeline", "Rust: an embedding search service with Qdrant or your own HNSW, exposed via HTTP"],
    project: "Production-style RAG assistant over a real document set with hybrid search, citations, eval dashboard, cost per query, and a Rust retrieval microservice.",
    py: "OpenAI/Anthropic SDKs, FastAPI, pydantic, sentence-transformers", rs: "reqwest, serde, qdrant-client or lancedb, axum" },
  { id: "p6", title: "Phase 6 · Fine-tuning, alignment and reasoning", weeks: "Weeks 31–36",
    why: "When prompting and RAG are not enough, you adapt the model itself. Since 2025, RL for reasoning and agents is a key skill.",
    milestones: ["lora", "rlhf-chatgpt", "reasoning"],
    tasks: ["LoRA / QLoRA SFT of an open model (Qwen, GLM, Llama) with TRL or Unsloth", "Preference tuning with DPO", "GRPO on a verifiable task (maths or unit tests)", "Distil a large model's outputs into a small model", "Evaluate before/after on your own benchmark; watch for regressions"],
    project: "Fine-tune a 1–8B model for a narrow task (e.g. SQL generation) with SFT + GRPO and a verifier; publish weights, eval results and a model card on Hugging Face.",
    py: "TRL, PEFT, Unsloth, vLLM for rollouts", rs: "Merge LoRA weights / quantise in Rust (safetensors crate)" },
  { id: "p7", title: "Phase 7 · Inference, systems and efficiency", weeks: "Weeks 37–42",
    why: "Cost and latency decide whether AI products survive. This is also where Rust and GPU knowledge pay off most.",
    milestones: ["chinchilla-flash", "serving", "moe-longctx"],
    tasks: ["Serve an open model with vLLM and SGLang; load-test (TTFT, TPOT, throughput)", "Quantisation: AWQ/GPTQ/FP8; measure quality vs speed", "Prefix caching, speculative decoding, batching trade-offs", "Read the FlashAttention and vLLM papers; write a simple kernel in Triton", "KV-cache memory maths for MoE/MLA/GQA models", "Rust: build a small inference server with Candle or mistral.rs; add streaming via SSE"],
    project: "Benchmark report: same model on 3 engines and 3 precisions with cost per 1M tokens, plus your Rust server's numbers.",
    py: "vLLM, SGLang, Triton", rs: "candle, mistral.rs, tokio, SSE streaming" },
  { id: "p8", title: "Phase 8 · Agents and MCP", weeks: "Weeks 43–48",
    why: "The 2025–26 frontier is agentic. Companies hire AI engineers to build reliable agents with guardrails and evaluations.",
    milestones: ["agents-mcp"],
    tasks: ["Implement a ReAct/tool loop from scratch, then with an official agent SDK", "Write MCP servers in Python and Rust (rmcp); connect them to an agent host", "Context engineering: summarisation, memory files, sub-agents", "Sandboxing and least privilege; human approval for risky actions", "Agent evals: task success, cost, steps, failure taxonomy from transcripts"],
    project: "A coding or ops agent that uses your MCP tools, runs in a sandbox, has an eval suite of 30 tasks and a written safety design.",
    py: "MCP Python SDK, Agents SDKs, LangGraph (optional)", rs: "rmcp, tokio, process sandboxing" },
  { id: "p9", title: "Phase 9 · The frontier, Chinese models and staying current", weeks: "Week 49 onward (ongoing)",
    why: "The field changes monthly. The final skill is reading new model cards and papers quickly and judging them.",
    milestones: ["frontier-arch-2026"],
    tasks: ["Read the Frontier 2026 and Chinese models pages of this atlas", "For each new major model: read the card, answer the 'five questions', try it on your eval set", "Read one paper per week (arXiv, Hugging Face daily papers); write a one-paragraph summary", "Follow model releases from both US and Chinese labs; test open weights yourself", "Contribute to an open-source AI project (Python or Rust)"],
    project: "A public 'model watch' repo or blog that benchmarks each new model on your own task suite.",
    py: "Everything above", rs: "Contribute to candle, burn, mistral.rs, qdrant or tokenizers" },
];

const ROLES = [
  ["AI engineer", "Builds products on foundation models: RAG, agents, evals, fine-tuning, serving", "Python, APIs, RAG, evals, cloud, some ML depth", "Phases 0–8"],
  ["ML engineer", "Trains and deploys models; data and MLOps pipelines", "PyTorch, data engineering, MLOps, distributed training", "Phases 1–7"],
  ["Research engineer", "Implements and scales research ideas at labs", "Deep PyTorch/JAX, GPU performance, paper reading", "Phases 1–9 in depth"],
  ["Inference / systems engineer", "Makes models fast and cheap", "CUDA/Triton, Rust/C++, serving engines, quantisation", "Phases 3, 4, 7 in depth"],
  ["Applied scientist / data scientist", "Experiments, metrics, classical + modern ML", "Statistics, experiment design, ML, communication", "Phases 1–6"],
];

ATLAS.page("roadmap", {
  index: PHASES.map((p) => ({ t: p.title, s: "Roadmap · " + p.weeks, href: "#/roadmap", body: p.why + " " + p.tasks.join(" ") + " " + p.project })),
  progress() {
    const s = new Set(ATLAS.store.get("roadmap", []));
    const total = PHASES.reduce((n, p) => n + p.tasks.length + 1, 0);
    const pct = Math.round((s.size / total) * 100);
    return `Roadmap progress: ${s.size}/${total} items (${pct}%)<div class="bar"><span style="width:${pct}%"></span></div>`;
  },
  render() {
    const s = new Set(ATLAS.store.get("roadmap", []));
    let h = `<div class="crumbs">Beyond the timeline</div><h1>Your roadmap to AI engineer, derived from the timeline</h1>
<p class="lede">The roadmap follows history on purpose: each phase walks a slice of the timeline (so you understand why things exist), then adds the modern practice for that layer. Python is your main language from day one; Rust runs alongside for the systems parts. About 12 months at 10–15 hours a week; faster if full-time. Tick items as you go: progress is saved in your browser.</p>
<div class="card" id="rmProgress">${this.progress()}</div>
<h2>Roles this prepares you for</h2><div class="table-wrap"><table><thead><tr><th>Role</th><th>What they do</th><th>Key skills</th><th>Focus phases</th></tr></thead><tbody>${ROLES.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td></tr>`).join("")}</tbody></table></div>
<h2>The phases</h2>`;
    PHASES.forEach((p) => {
      const ms = p.milestones.map((id) => ATLAS.byId(id)).filter(Boolean);
      h += `<div class="phase"><h3>${esc(p.title)}</h3><div class="weeks">${esc(p.weeks)}</div><p>${esc(p.why)}</p>
${ms.length ? `<div class="meta-row">Timeline milestones: ${ms.map((m) => `<a class="chip acc" href="#/m/${m.id}">${m.year} · ${esc(m.title)}</a>`).join("")}</div>` : ""}
${p.tasks.map((t, i) => { const k = p.id + ":" + i; return `<label class="check"><input type="checkbox" data-rm="${k}" ${s.has(k) ? "checked" : ""}><span>${esc(t)}</span></label>`; }).join("")}
<label class="check"><input type="checkbox" data-rm="${p.id}:project" ${s.has(p.id + ":project") ? "checked" : ""}><span><b>Portfolio project:</b> ${esc(p.project)}</span></label>
<div class="grid2"><div class="small"><b>Python:</b> ${esc(p.py)}</div><div class="small"><b>Rust:</b> ${esc(p.rs)}</div></div></div>`;
    });
    h += `<h2>Habits that matter more than any course</h2><div class="grid2">
<div class="card"><h4>Build in public</h4><div class="small">Every phase ends with a project on GitHub with a README explaining decisions and numbers. Hiring managers read code and write-ups, not certificates.</div></div>
<div class="card"><h4>Read papers with code</h4><div class="small">Read the abstract, figures and method; then find or write an implementation. Use this atlas's 'core topics' lists as a reading guide.</div></div>
<div class="card"><h4>Evaluate everything</h4><div class="small">Keep a personal benchmark of 30–100 tasks you care about. Run every new model and every prompt change against it.</div></div>
<div class="card"><h4>Follow both ecosystems</h4><div class="small">US labs (OpenAI, Google, Anthropic, Meta, xAI) and Chinese labs (DeepSeek, Qwen, Kimi, GLM, MiniMax, ByteDance Seed) release at a monthly pace. Open Chinese weights are often the best models you can self-host.</div></div>
</div>
<h2>Interview topics checklist</h2><div class="table-wrap"><table><thead><tr><th>Area</th><th>Be able to explain / do</th></tr></thead><tbody>
<tr><td>Fundamentals</td><td>Bias–variance, overfitting, regularisation, cross-entropy, softmax gradient, backprop on paper</td></tr>
<tr><td>Transformers</td><td>Attention maths and shapes, why √d, KV cache, positional encodings (RoPE), MHA vs GQA vs MLA, MoE routing</td></tr>
<tr><td>Training</td><td>Adam/AdamW, warm-up, mixed precision, FSDP/ZeRO, scaling laws (6ND), Chinchilla</td></tr>
<tr><td>Post-training</td><td>SFT, RLHF (RM + PPO), DPO, GRPO, LoRA</td></tr>
<tr><td>Systems</td><td>Prefill vs decode, batching, PagedAttention, quantisation, speculative decoding, cost estimation</td></tr>
<tr><td>Applications</td><td>RAG design and evaluation, agents and tool calling, prompt injection, guardrails, observability</td></tr>
<tr><td>System design</td><td>"Design a customer-support agent / document QA / code review bot for 1M users" with latency, cost, safety and evals</td></tr>
<tr><td>Coding</td><td>Python data structures, NumPy/PyTorch tensor manipulation, implement attention or k-means live; Rust basics for systems roles</td></tr>
</tbody></table></div>`;
    return h;
  },
});
})();
