/* Related side topics that every AI engineer needs alongside the main timeline. */
(function () {
const esc = ATLAS.esc;
const TOPICS = [
  { t: "Mathematics for machine learning", tag: "foundation",
    body: `<p><b>Linear algebra</b>: vectors, matrices, matrix multiplication (shapes!), transpose, inverse, rank, eigen-decomposition, SVD (the basis of PCA and LoRA's low-rank idea). <b>Calculus</b>: derivatives, partial derivatives, chain rule, gradients, Jacobians; derive softmax + cross-entropy's gradient (ŷ − y) yourself. <b>Probability</b>: random variables, Bayes' rule, Gaussian, categorical, expectation, variance, KL divergence, entropy, maximum likelihood. <b>Optimisation</b>: convexity, gradient descent, momentum, learning rates.</p><p class="small"><b>Resources:</b> 3Blue1Brown (linear algebra, calculus, neural networks), MIT 18.06 (Strang), <i>Mathematics for Machine Learning</i> (Deisenroth et al., free PDF), <i>Deep Learning</i> (Goodfellow et al.) part I.</p>` },
  { t: "Python for AI engineers", tag: "language",
    body: `<p>Beyond basics: type hints and <code>pydantic</code> models, <code>dataclasses</code>, generators, context managers, <code>asyncio</code> for concurrent API calls, packaging with <code>uv</code>/<code>pyproject.toml</code>, testing with <code>pytest</code>, logging, and profiling. Libraries: NumPy, pandas/Polars, PyTorch, Hugging Face (transformers, datasets, tokenizers, peft, trl), FastAPI, httpx, the OpenAI/Anthropic/Google SDKs.</p><p class="small">Practise: write an async script that calls an LLM API 500 times with a concurrency limit, retries with exponential back-off, and records cost.</p>` },
  { t: "Rust for AI engineers", tag: "language",
    body: `<p><b>Why Rust:</b> memory safety without garbage collection, C++-level speed, fearless concurrency, single-binary deployment, and WebAssembly. It is behind tokenizers, safetensors, Polars, Qdrant, Candle, Burn, TEI, uv and ruff.</p>
<p><b>Learning path:</b> (1) The Book chapters 1–10 (ownership, borrowing, structs, enums, error handling, generics, traits); (2) Rustlings exercises; (3) iterators and closures; (4) <code>tokio</code> async + <code>reqwest</code> + <code>serde</code> to call LLM APIs; (5) <code>axum</code> HTTP servers; (6) <code>ndarray</code> → <code>candle</code> or <code>burn</code> tensors; (7) PyO3 + maturin to speed up Python; (8) contribute to an AI crate.</p>
<table><thead><tr><th>Python habit</th><th>Rust equivalent</th></tr></thead><tbody>
<tr><td>Exceptions</td><td><code>Result&lt;T, E&gt;</code> + <code>?</code></td></tr><tr><td>None</td><td><code>Option&lt;T&gt;</code></td></tr><tr><td>Classes</td><td><code>struct</code> + <code>impl</code> + traits</td></tr><tr><td>Duck typing</td><td>Traits and generics with bounds</td></tr><tr><td>GIL-limited threads</td><td>Real parallelism with <code>rayon</code>, compile-time race checks</td></tr><tr><td>pip/uv</td><td>cargo</td></tr></tbody></table>` },
  { t: "GPUs, CUDA and performance", tag: "systems",
    body: `<p>Know the numbers for your hardware: FLOPs (BF16/FP8), HBM capacity, memory bandwidth, interconnect (NVLink, InfiniBand). Understand compute-bound vs memory-bound (roofline), kernel fusion, mixed precision, and why batch size changes throughput. Learn to profile with <code>torch.profiler</code> and Nsight. Write one kernel in Triton. For distributed training learn DDP, FSDP/ZeRO, tensor/pipeline/expert parallelism.</p><p class="small">Rust angle: <code>cudarc</code>, CubeCL (used by Burn), wgpu for portable GPU compute.</p>` },
  { t: "Evaluation (the most underrated skill)", tag: "practice",
    body: `<p>Public benchmarks: MMLU-Pro, GPQA, HLE (knowledge/reasoning); AIME, FrontierMath (maths); HumanEval → SWE-bench Verified/Pro, LiveCodeBench, Terminal-Bench (code); τ²-bench, BrowseComp, OSWorld (agents); RULER, MRCR (long context); LMArena (human preference). But your product needs <b>your own eval set</b>: representative inputs, expected outputs or rubrics, automatic checks, LLM-as-judge with calibration against humans, and regression tracking in CI. Watch for contamination, judge bias (length, position, self-preference) and overfitting to the eval.</p>` },
  { t: "LLMOps: deploying and running AI systems", tag: "practice",
    body: `<p>Versioning prompts and models; feature flags and A/B tests; tracing every call (inputs, outputs, tool calls, latency, tokens, cost); caching; rate limits and fallbacks between providers; guardrails (input/output filters, PII redaction); human feedback loops; incident response for bad outputs. Track cost per successful task, not just per token.</p>` },
  { t: "Data engineering for AI", tag: "practice",
    body: `<p>Data beats architecture. Skills: SQL, Polars/Spark, deduplication (MinHash), quality filtering (classifier-based like FineWeb-Edu), PII removal, synthetic data generation and verification, labelling workflows, dataset documentation (datasheets). For RAG: document parsing (PDF/tables/OCR), chunking, metadata, freshness and permissions.</p>` },
  { t: "System design for AI applications", tag: "practice",
    body: `<p>Practise designing: a support agent for 1M users, enterprise document QA, a code-review bot, a voice assistant. Cover: requirements and SLOs (latency, availability), model choice and routing (small vs large, open vs closed), RAG/index design, tool permissions, caching, cost estimate (tokens × price × traffic), evaluation plan, safety, monitoring, and fallbacks. Draw the diagram and estimate numbers.</p>` },
  { t: "AI safety and alignment", tag: "responsibility",
    body: `<p>Practical safety: jailbreaks and prompt injection, data exfiltration through tools, hallucination and over-reliance, bias and fairness, privacy. Research safety: reward hacking, specification gaming, deceptive behaviour, scalable oversight, interpretability (sparse autoencoders, circuits), chain-of-thought monitoring, evaluations for dangerous capabilities (cyber, bio), and lab safety frameworks (Responsible Scaling Policies, Preparedness Framework, Frontier Safety Framework).</p>` },
  { t: "Law, policy and ethics", tag: "responsibility",
    body: `<p>EU AI Act (risk tiers; GPAI model obligations from Aug 2025); China's rules on generative AI services, algorithm filing and AI-content labelling (Sep 2025); US export controls on chips and executive actions; copyright and training-data litigation; data protection (GDPR, India's DPDP Act). As an engineer: document data sources, respect licences (model and data), log decisions, and design for consent and transparency.</p>` },
  { t: "Multimodal and speech", tag: "breadth",
    body: `<p>Vision-language models (image/document understanding, OCR-free parsing), speech-to-text (Whisper and successors), text-to-speech, real-time voice agents (speech-to-speech models), image and video generation (diffusion/flow models), and 3-D. Learn the input formats, token costs of images/audio, and latency budgets for voice (&lt; 500 ms to first audio).</p>` },
  { t: "Robotics and embodied AI", tag: "breadth",
    body: `<p>Vision-language-action models (RT-2, π0, Gemini Robotics, GR00T), simulation (Isaac, MuJoCo), sim-to-real, imitation learning and RL. A growing frontier where Chinese hardware companies (Unitree, UBTech, AgiBot) are prominent.</p>` },
];

ATLAS.page("side", {
  index: TOPICS.map((x) => ({ t: x.t, s: "Side topic · " + x.tag, href: "#/side", body: x.body })),
  render() {
    return `<div class="crumbs">Beyond the timeline</div><h1>Side topics every AI engineer needs</h1>
<p class="lede">The milestones teach the core ideas. These cross-cutting skills turn ideas into a career: maths, the two languages, GPUs, evaluation, operations, data, system design, safety and law. Each milestone's own "Side topics" tab links narrower subjects to its era.</p>
${TOPICS.map((x) => `<div class="card"><div class="meta-row"><span class="chip">${esc(x.tag)}</span></div><h3 style="margin-top:4px">${esc(x.t)}</h3>${x.body}</div>`).join("")}`;
  },
});
})();
