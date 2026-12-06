/* Tools and their evolution. Each category: lineage (timeline) + comparison table + guidance. */
(function () {
const esc = ATLAS.esc;
const CATS = [
  { id: "frameworks", title: "Deep learning frameworks",
    intro: "How we write and train models. The big shift: from static computation graphs (define, then run) to dynamic 'define-by-run' (PyTorch), then compilers on top (XLA, torch.compile), and Rust frameworks for safe, fast deployment.",
    lineage: [["Theano", "2007", "Symbolic graphs + GPU, Montréal"], ["Torch7 (Lua)", "2011", "PyTorch's ancestor"], ["Caffe", "2013", "Vision, config files"], ["TensorFlow 1", "2015", "Google, static graphs, production"], ["Keras", "2015", "High-level API"], ["PyTorch", "2016", "Dynamic graphs; research default", true], ["JAX", "2018", "Functional + XLA; Google/DeepMind"], ["TF 2 (eager)", "2019", "Copied PyTorch's ergonomics"], ["Burn (Rust)", "2022", "Training + inference in Rust"], ["torch.compile", "2023", "PyTorch 2 compiler"], ["Candle (Rust)", "2023", "Hugging Face, minimalist"], ["MLX", "2023", "Apple silicon"], ["PaddlePaddle / MindSpore", "2016 / 2020", "Baidu / Huawei (Ascend)"]],
    cols: ["Tool", "Language", "Style", "Best for", "Watch out"],
    rows: [["PyTorch", "Python (C++/CUDA core)", "Eager + compile", "Almost everything: research, fine-tuning, most open-source LLM code", "Deployment needs extra tooling (ONNX, TensorRT, vLLM)"],
      ["JAX", "Python", "Functional, jit/vmap/pmap", "TPUs, large-scale research (Gemini, many DeepMind projects)", "Smaller ecosystem; functional style has a learning curve"],
      ["TensorFlow / Keras 3", "Python", "Keras 3 is multi-backend", "Legacy production, mobile (LiteRT)", "Declining in new LLM work"],
      ["Burn", "Rust", "Backends: CUDA, WGPU, Metal, ndarray", "Rust-native training + portable inference", "Younger, APIs change; fewer pretrained ports"],
      ["Candle", "Rust", "Minimal tensors + model zoo", "Serverless/edge inference, loading HF models in Rust", "Training support is basic compared with PyTorch"],
      ["MLX", "Python/Swift", "NumPy-like, lazy", "Running and fine-tuning on Macs", "Apple-only"],
      ["MindSpore / PaddlePaddle", "Python", "Graph + eager", "Huawei Ascend / Baidu ecosystems in China", "Smaller international community"]] },
  { id: "app", title: "LLM application & agent frameworks",
    intro: "Glue between models, data and tools. They evolved from prompt-chaining libraries (2022) to graph/state-machine orchestrators (2024) and official agent SDKs from model labs (2025). Learn the raw loop first: frameworks change faster than concepts.",
    lineage: [["LangChain", "Oct 2022", "Chains, prompts, integrations", true], ["LlamaIndex", "Nov 2022", "Data/RAG focus"], ["Haystack 2", "2023", "Pipelines (deepset)"], ["Semantic Kernel", "2023", "Microsoft, C#/Python"], ["DSPy", "2023", "Program and optimise prompts (Stanford)"], ["AutoGen", "2023", "Multi-agent conversations (Microsoft)"], ["CrewAI", "2024", "Role-based agent teams"], ["LangGraph", "2024", "Stateful agent graphs"], ["PydanticAI / smolagents", "2024–25", "Typed / minimal agents"], ["OpenAI Agents SDK, Claude Agent SDK, Google ADK", "2025", "Lab-official agent runtimes", true], ["MCP ecosystem", "2024–26", "Tools as protocol servers"], ["Rig (Rust)", "2024", "LLM apps in Rust"]],
    cols: ["Tool", "Core idea", "Use when", "Avoid when"],
    rows: [["Raw SDK (OpenAI/Anthropic/Google)", "Direct API calls + your own loop", "You want control, few dependencies, easy debugging", "Never really: always know this layer"],
      ["LangGraph", "Agent as a state graph with checkpoints", "Complex multi-step flows, human-in-the-loop, persistence", "A single prompt or simple RAG"],
      ["LlamaIndex", "Data connectors, indexes, query engines", "Document-heavy RAG quickly", "You need fine control of retrieval internals"],
      ["DSPy", "Declare modules; optimiser tunes prompts/few-shots", "You have a metric and data and want systematic prompt optimisation", "No eval set"],
      ["OpenAI Agents SDK / Claude Agent SDK / ADK", "Official agent loop, tools, handoffs, tracing", "Building on that vendor's models", "Strict multi-vendor neutrality needed"],
      ["MCP servers", "Expose tools/data via a standard protocol", "Your tools should work across many agents", "Internal one-off function calls"]] },
  { id: "serving", title: "Inference & serving engines",
    intro: "From generic model servers to LLM-specific engines built around the KV cache, batching and speculative decoding (see the 'Serving LLMs' milestone).",
    lineage: [["TF Serving", "2016", "Generic model serving"], ["NVIDIA Triton Inference Server", "2018", "Multi-framework"], ["ONNX Runtime", "2018", "Portable inference (Rust: ort)"], ["FasterTransformer", "2021", "NVIDIA LLM kernels"], ["llama.cpp", "Mar 2023", "CPU/Apple/GGUF", true], ["TGI", "2023", "Hugging Face, Rust router"], ["vLLM", "Jun 2023", "PagedAttention", true], ["TensorRT-LLM", "Oct 2023", "NVIDIA optimised"], ["Ollama", "2023", "Local model manager"], ["SGLang", "2024", "RadixAttention, agents"], ["mistral.rs", "2024", "Rust inference"], ["NVIDIA Dynamo, Mooncake, llm-d", "2025", "Disaggregated, distributed serving"]],
    cols: ["Engine", "Language", "Strength", "Typical use"],
    rows: [["vLLM", "Python + CUDA", "Broad model support, PagedAttention, OpenAI-compatible server, multi-LoRA", "Default for self-hosting open models"],
      ["SGLang", "Python + CUDA", "Prefix-cache reuse, structured output, strong MoE/DeepSeek support", "Agentic workloads, large MoE deployments"],
      ["TensorRT-LLM / Dynamo", "C++/Python", "Peak NVIDIA performance, disaggregated serving", "Large-scale production on NVIDIA"],
      ["llama.cpp / Ollama / LM Studio", "C/C++ (Go wrapper)", "CPU, Apple silicon, quantised GGUF", "Laptops, edge, privacy-local"],
      ["mistral.rs / Candle", "Rust", "Single binary, memory safety, embedding in Rust services", "Rust products, edge, WASM"],
      ["ONNX Runtime", "C++ (bindings incl. Rust 'ort')", "Portable classic models", "CNNs, small Transformers, embeddings in production"]] },
  { id: "vector", title: "Vector databases & search",
    intro: "Retrieval infrastructure for RAG and semantic search. The trend: from libraries to managed databases, then vectors as a feature inside existing databases (Postgres, Elasticsearch) plus Rust-native engines.",
    lineage: [["Lucene / Elasticsearch", "1999 / 2010", "Keyword search (BM25)"], ["Annoy", "2013", "Spotify ANN"], ["FAISS", "2017", "Meta, GPU ANN", true], ["Milvus", "2019", "Open-source vector DB (Zilliz)"], ["Pinecone", "2019", "Managed vector DB"], ["Weaviate", "2019", "Hybrid search"], ["pgvector", "2021", "Vectors in Postgres", true], ["Qdrant", "2021", "Rust engine"], ["Chroma", "2022", "Dev-friendly, Python"], ["LanceDB", "2023", "Rust, columnar (Lance format)"], ["Turbopuffer and object-storage-first DBs", "2024–25", "Cheap at huge scale"]],
    cols: ["Option", "Written in", "Strength", "Pick when"],
    rows: [["pgvector", "C (Postgres extension)", "Same DB as your app data, SQL filters, transactions", "You already run Postgres and have < ~10–50M vectors"],
      ["Qdrant", "Rust", "Fast filtering + HNSW, payload indexes, quantisation", "Dedicated vector search with rich filters"],
      ["Milvus", "Go/C++", "Massive scale, GPU indexes", "Billions of vectors"],
      ["Elasticsearch / OpenSearch", "Java", "Mature keyword + vector hybrid", "Existing search stack"],
      ["LanceDB", "Rust", "Embedded, multimodal, on object storage", "Local/serverless, multimodal data"],
      ["FAISS", "C++/Python", "Library (not a DB), research", "Batch jobs, custom systems"]] },
  { id: "finetune", title: "Fine-tuning & post-training",
    intro: "From full fine-tuning scripts to PEFT libraries, single-GPU speed tools and RL frameworks for reasoning and agents.",
    lineage: [["HF Transformers", "2019", "Model hub + Trainer", true], ["DeepSpeed (ZeRO)", "2020", "Microsoft, memory sharding"], ["PEFT", "2023", "LoRA & co."], ["TRL", "2023", "SFT/DPO/GRPO trainers"], ["Axolotl", "2023", "Config-driven fine-tuning"], ["LLaMA-Factory", "2023", "Web UI, 100+ models (Chinese-led project)"], ["Unsloth", "2023", "2× faster, less memory"], ["torchtune", "2024", "PyTorch-native"], ["OpenRLHF / verl", "2024", "Scalable RLHF / RL (verl by ByteDance)", true], ["slime / AReaL", "2025", "RL infra from Zhipu / Ant Group"]],
    cols: ["Tool", "For", "Notes"],
    rows: [["TRL + PEFT", "SFT, DPO, GRPO, reward modelling with LoRA", "Most documented; integrates with Transformers"],
      ["Unsloth", "Fast single-GPU LoRA/QLoRA, including RL", "Great for learning and small teams"],
      ["LLaMA-Factory", "Many models and methods via config/UI", "Popular in China and globally"],
      ["Axolotl", "YAML configs, multi-GPU", "Reproducible recipes"],
      ["verl / OpenRLHF", "Large-scale RL (PPO/GRPO), agentic RL", "Ray-based, scales to hundreds of GPUs"],
      ["Hosted fine-tuning (OpenAI, Together, Fireworks, Tinker, Alibaba Model Studio…)", "No infra", "Less control, vendor lock-in"]] },
  { id: "mlops", title: "MLOps, LLMOps & evaluation",
    intro: "Tracking, deploying and monitoring models. LLM-specific tools add prompt versioning, traces of agent steps, and LLM-as-judge evaluation.",
    lineage: [["scikit-learn", "2007", "Classical ML standard"], ["Kubeflow", "2018", "ML on Kubernetes"], ["MLflow", "2018", "Tracking + registry", true], ["Weights & Biases", "2018", "Experiment tracking"], ["Ray", "2017–20", "Distributed Python"], ["DVC", "2017", "Data versioning"], ["LangSmith", "2023", "LLM tracing/evals"], ["Langfuse / Phoenix", "2023", "Open-source LLM observability", true], ["Inspect (UK AISI)", "2024", "Evaluation framework"], ["OpenTelemetry GenAI conventions", "2024–25", "Standard traces for LLM calls"]],
    cols: ["Need", "Tools", "Why it matters"],
    rows: [["Experiment tracking", "W&B, MLflow", "Reproduce and compare training runs"],
      ["LLM tracing", "Langfuse, LangSmith, Phoenix, Braintrust, OpenTelemetry", "See every prompt, tool call, latency and cost"],
      ["Evals", "promptfoo, Inspect, OpenAI Evals, DeepEval, RAGAS", "Catch regressions before users do"],
      ["Data & feature pipelines", "Polars, DuckDB, Spark, Airflow/Dagster", "Clean data is most of the work"],
      ["Deployment", "Docker, Kubernetes, Ray Serve, Modal, BentoML", "Reliable, scalable serving"]] },
  { id: "coding", title: "AI coding tools",
    intro: "From autocomplete to autonomous agents. This is the fastest-moving category and the one you will use every day.",
    lineage: [["Kite / TabNine", "2014–18", "Statistical / GPT-2 completion"], ["GitHub Copilot", "Jun 2021", "Codex-based autocomplete", true], ["ChatGPT for code", "Nov 2022", "Chat-based coding"], ["Cursor", "2023", "AI-first editor"], ["Aider", "2023", "Terminal pair programmer"], ["Devin", "Mar 2024", "First 'AI software engineer' demo"], ["Claude Code", "Feb 2025", "Terminal coding agent", true], ["OpenAI Codex (agent)", "May 2025", "Cloud + CLI agent"], ["Gemini CLI", "Jun 2025", "Open-source CLI agent"], ["Qwen Code / Kimi CLI / GLM coding plans", "2025", "Chinese-model coding agents"], ["Agent swarms & background agents", "2026", "Many parallel agents on one codebase"]],
    cols: ["Generation", "Interaction", "Example tools", "Your role"],
    rows: [["1 · Completion (2021–22)", "Suggest next lines", "Copilot, TabNine", "Write code, accept suggestions"],
      ["2 · Chat (2023)", "Ask, paste code", "ChatGPT, Copilot Chat", "Copy, adapt, verify"],
      ["3 · Editor agents (2024)", "Multi-file edits in IDE", "Cursor, Windsurf, Copilot agent mode", "Review diffs"],
      ["4 · Autonomous agents (2025–26)", "Delegate tasks; agent runs tests, opens PRs", "Claude Code, Codex, Gemini CLI, Qwen Code, Kimi CLI", "Specify, review, design systems, own quality"]] },
];

const RUST = [
  ["tokenizers", "Hugging Face tokenizers (BPE/WordPiece/Unigram)", "Used by Transformers in Python via bindings"],
  ["safetensors", "Safe, zero-copy model weight format", "The standard checkpoint format"],
  ["candle / burn", "Tensor + NN frameworks", "Inference (candle) and full training (burn)"],
  ["mistral.rs", "LLM inference engine", "Quantisation, OpenAI-compatible server"],
  ["text-embeddings-inference (TEI)", "Embedding/reranker server", "Production embeddings"],
  ["ort", "ONNX Runtime bindings", "Serve exported models"],
  ["Qdrant, LanceDB, Tantivy", "Vector and full-text search", "RAG infrastructure"],
  ["Polars, DataFusion, Arrow-rs", "DataFrames and query engines", "Data pipelines 10× faster than pandas"],
  ["tiktoken core, llguidance", "Tokenizer / constrained decoding", "Inside OpenAI and other stacks"],
  ["uv, ruff, pydantic-core", "Python tooling written in Rust", "You already use Rust when you use modern Python"],
  ["rmcp, rig, async-openai", "MCP SDK, LLM app framework, API client", "Agents and LLM services in Rust"],
];

ATLAS.page("tools", {
  index: CATS.map((c) => ({ t: c.title, s: "Tools & evolution", href: "#/tools", body: c.intro + " " + c.lineage.map((l) => l[0]).join(" ") + " " + c.rows.map((r) => r[0]).join(" ") })).concat([{ t: "Rust in the AI stack", s: "Tools", href: "#/tools", body: RUST.map((r) => r.join(" ")).join(" ") }]),
  render() {
    let h = `<div class="crumbs">Beyond the timeline</div><h1>Tools and how they evolved</h1>
<p class="lede">Every tool solves a problem from a specific era. Knowing the lineage tells you why a tool exists, what replaced what, and which concepts will outlast today's libraries. Gold boxes mark turning points.</p>
<div class="meta-row">${CATS.map((c) => `<a class="chip" href="#/tools" data-jump="${c.id}">${esc(c.title)}</a>`).join("")}<a class="chip" href="#/tools" data-jump="rust">Rust in the AI stack</a></div>`;
    CATS.forEach((c) => {
      h += `<h2 id="tool-${c.id}">${esc(c.title)}</h2><p>${c.intro}</p><div class="lineage">${c.lineage.map(([n, d, note, key]) => `<div class="node ${key ? "key" : ""}"><b>${esc(n)}</b><div class="d">${esc(d)}</div><div class="small">${esc(note)}</div></div>`).join("")}</div>`;
      h += `<div class="table-wrap"><table><thead><tr>${c.cols.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>${c.rows.map((r) => `<tr>${r.map((x, i) => `<td>${i ? esc(x) : `<b>${esc(x)}</b>`}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    });
    h += `<h2 id="tool-rust">Rust in the AI stack: where it already runs</h2><p>Python is the language of research and orchestration; Rust is increasingly the language of the fast, safe parts underneath. You do not need Rust to start, but it differentiates you for inference, tooling, data and infrastructure roles.</p>
<div class="table-wrap"><table><thead><tr><th>Crate / project</th><th>What it is</th><th>Where you meet it</th></tr></thead><tbody>${RUST.map((r) => `<tr><td><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`).join("")}</tbody></table></div>
<div class="callout"><span class="label">Python + Rust together</span>The common pattern: prototype and train in Python; move hot paths (tokenisation, data loading, serving, vector search) to Rust; expose them back to Python with <b>PyO3</b> + <b>maturin</b>. Example: <code>#[pyfunction] fn cosine(a: Vec&lt;f32&gt;, b: Vec&lt;f32&gt;) -> f32 {…}</code> becomes <code>import mylib; mylib.cosine(a, b)</code>.</div>`;
    return h;
  },
  mount(root) {
    root.querySelectorAll("[data-jump]").forEach((a) => (a.onclick = (e) => { e.preventDefault(); const el = document.getElementById("tool-" + a.dataset.jump); if (el) el.scrollIntoView({ behavior: "smooth" }); }));
  },
});
})();
