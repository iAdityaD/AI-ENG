/* Subject: MLOps, LLMOps and AI system design */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "mlops", title: "MLOps, deployment & system design", icon: "Ops", group: "Engineering & systems",
  blurb: "Getting models into production and keeping them healthy: experiment tracking, data and model versioning, serving APIs, containers and cloud GPUs, LLM serving, observability, CI/CD for models and prompts, and designing complete AI systems.",
  whyLearn: "Companies hire AI engineers to ship. A model that is accurate in a notebook but slow, expensive, unmonitored or impossible to update is worth little. These are the skills that turn experiments into reliable products, and the core of AI system-design interviews.",
  outcomes: ["Track experiments and version data, models and prompts", "Serve models behind a FastAPI or Rust API, containerised with Docker", "Deploy LLMs with vLLM/SGLang or use managed APIs with routing and fallbacks", "Monitor quality, drift, latency and cost with tracing and dashboards", "Automate tests and evals in CI/CD", "Design an end-to-end AI system with numbers: latency, throughput, cost"],
  chapters: [
  {
    id: "lifecycle", title: "The ML lifecycle and experiment tracking",
    lead: "Reproducibility first: know exactly which code, data and settings produced each result.",
    body: `<p><b>Lifecycle:</b> data → experiment → train → evaluate → register → deploy → monitor → retrain. MLOps automates and records each arrow.</p>
<p><b>Experiment tracking</b> (MLflow, Weights &amp; Biases, Neptune, Comet, TensorBoard): log hyperparameters, metrics over time, the git commit, dataset version, environment, and artefacts (plots, checkpoints). Compare runs side by side instead of in spreadsheets.</p>
<p><b>Versioning:</b> code in git; data with DVC, lakeFS, Delta/Iceberg tables or Hugging Face dataset revisions; models in a <b>model registry</b> (MLflow, W&amp;B, Hugging Face Hub, cloud registries) with stages such as staging and production; prompts in git or a prompt registry, each tied to eval results.</p>
<p><b>Configuration:</b> keep all settings in config files (Hydra, YAML, pydantic-settings), never hard-coded, so any run can be re-created.</p>`,
    code: { title: "Track a training run with MLflow", py: R`
import mlflow, numpy as np
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.ensemble import GradientBoostingClassifier
from sklearn.metrics import roc_auc_score

X, y = load_breast_cancer(return_X_y=True)
Xtr, Xte, ytr, yte = train_test_split(X, y, random_state=0)
mlflow.set_experiment("cancer-gbm")
for lr in (0.03, 0.1, 0.3):
    with mlflow.start_run(run_name=f"lr={lr}"):
        params = {"learning_rate": lr, "n_estimators": 200, "max_depth": 3}
        mlflow.log_params(params)
        m = GradientBoostingClassifier(**params, random_state=0).fit(Xtr, ytr)
        auc = roc_auc_score(yte, m.predict_proba(Xte)[:, 1])
        mlflow.log_metric("test_auc", auc)
        mlflow.sklearn.log_model(m, name="model")
        print(lr, round(auc, 4))
# then: mlflow ui  -> compare runs, register the best model
` },
    recall: [["What must a run record to be reproducible?", "Code commit, data version, config/hyperparameters, environment, seeds, and artefacts."], ["What is a model registry?", "A versioned store of models with stages/aliases (staging, production) and lineage."], ["Tools for data versioning?", "DVC, lakeFS, Delta/Iceberg, HF dataset revisions."]],
  },
  {
    id: "serving", title: "Serving models behind an API",
    lead: "Wrap the model in a clean, typed, observable HTTP service.",
    body: `<p><b>Patterns:</b> online (synchronous request/response), streaming (tokens via Server-Sent Events), asynchronous (queue + workers for long jobs), and batch (nightly scoring). Choose by latency need.</p>
<p><b>A good model service:</b> loads the model once at start-up; validates input with pydantic; batches requests where the hardware benefits; has health and readiness endpoints; sets timeouts; returns model version in responses; logs structured events; exposes metrics (requests, latency histograms, errors). <b>FastAPI</b> is the Python default; Rust (axum) or Go for the gateway layer; specialised servers (Triton, TorchServe, BentoML, Ray Serve, KServe) when you have many models.</p>
<p><b>Containers:</b> Docker images pin the OS, Python, CUDA libraries and your code. Use slim base images, multi-stage builds, non-root users, and keep weights out of the image (download at start or mount from a volume) when they are large.</p>`,
    code: { title: "A streaming LLM endpoint with FastAPI", py: R`
# uv add fastapi uvicorn openai ; run: uv run uvicorn app:app --port 8000
import os, time, uuid, logging, json
from fastapi import FastAPI, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field
from openai import AsyncOpenAI

log = logging.getLogger("svc"); logging.basicConfig(level=logging.INFO)
client = AsyncOpenAI(base_url=os.getenv("LLM_BASE_URL"), api_key=os.getenv("LLM_API_KEY"))
MODEL = os.getenv("LLM_MODEL", "gpt-5-mini")
app = FastAPI()

class Ask(BaseModel):
    question: str = Field(min_length=1, max_length=4000)
    max_tokens: int = Field(512, le=2048)

@app.get("/healthz")
def health(): return {"ok": True, "model": MODEL}

@app.post("/ask")
async def ask(req: Ask):
    rid, t0 = str(uuid.uuid4()), time.perf_counter()
    try:
        stream = await client.chat.completions.create(model=MODEL, stream=True, max_tokens=req.max_tokens,
                                                      messages=[{"role": "user", "content": req.question}], timeout=60)
    except Exception as e:
        log.error(json.dumps({"rid": rid, "error": str(e)})); raise HTTPException(502, "upstream model error")
    async def gen():
        n = 0
        async for chunk in stream:
            delta = chunk.choices[0].delta.content if chunk.choices else None
            if delta: n += 1; yield f"data: {json.dumps({'t': delta})}\n\n"
        log.info(json.dumps({"rid": rid, "model": MODEL, "chunks": n, "ms": round((time.perf_counter() - t0) * 1000)}))
        yield "data: [DONE]\n\n"
    return StreamingResponse(gen(), media_type="text/event-stream", headers={"x-request-id": rid})
`, sh: R`
# Dockerfile (multi-stage, uv, non-root)
FROM ghcr.io/astral-sh/uv:python3.12-bookworm-slim AS build
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev
COPY . .

FROM python:3.12-slim-bookworm
RUN useradd -m app
WORKDIR /app
COPY --from=build /app /app
USER app
ENV PATH="/app/.venv/bin:$PATH"
EXPOSE 8000
CMD ["uvicorn", "app:app", "--host", "0.0.0.0", "--port", "8000"]
` },
    recall: [["Four serving patterns?", "Online, streaming, async queue, batch."], ["How are tokens streamed over HTTP?", "Server-Sent Events (text/event-stream) or WebSockets."], ["Why keep large weights out of the Docker image?", "Huge images are slow to build, push and start; mount or download weights instead."]],
  },
  {
    id: "llm-serving", title: "Serving LLMs: APIs, self-hosting and gateways",
    lead: "Buy or host? Usually both: managed APIs for frontier quality, open-weight models where cost, privacy or control demand it.",
    body: `<p><b>Managed APIs</b> (Anthropic, OpenAI, Google, and Chinese providers DeepSeek, Qwen/Alibaba Cloud, Moonshot, Zhipu, MiniMax; also via AWS Bedrock, Google Vertex, Azure) give the best models with no infrastructure. Watch rate limits, data-retention terms, regions, and price changes.</p>
<p><b>Self-hosting open weights</b> with <b>vLLM</b> or <b>SGLang</b> (high-throughput GPU servers with continuous batching, PagedAttention/RadixAttention, prefix caching, speculative decoding, quantisation and OpenAI-compatible APIs), <b>TensorRT-LLM</b> (NVIDIA-optimised), <b>llama.cpp</b>/<b>Ollama</b>/<b>LM Studio</b> (laptops and CPUs, GGUF quantisation), <b>MLX</b> (Apple silicon). Hosted open-model platforms (Together, Fireworks, Groq, DeepInfra, OpenRouter) sit in between.</p>
<p><b>LLM gateway:</b> a layer in front of all providers for one API, keys, routing by task, fallbacks on errors and rate limits, retries, caching, budgets per team, PII redaction and logging (LiteLLM, Portkey, OpenRouter, Cloudflare AI Gateway, or your own).</p>
<p><b>Rule of thumb for self-hosting:</b> worth it when traffic is high and steady enough to keep GPUs busy, when data cannot leave your environment, or when you need a fine-tuned model. Otherwise APIs are usually cheaper once engineering time is counted.</p>`,
    code: { title: "Serve an open model with vLLM and call it like any API", sh: R`
# on a GPU machine
uv pip install vllm
vllm serve Qwen/Qwen3-8B --max-model-len 32768 --gpu-memory-utilization 0.9 \
     --enable-prefix-caching --api-key local-secret
# now any OpenAI-compatible client works:
curl http://localhost:8000/v1/chat/completions -H "Authorization: Bearer local-secret" \
  -H "Content-Type: application/json" \
  -d '{"model":"Qwen/Qwen3-8B","messages":[{"role":"user","content":"Hello"}],"max_tokens":50}'
`, py: R`
# a tiny gateway: try providers in order, fall back on errors
from openai import OpenAI
PROVIDERS = [
    {"name": "self-hosted", "client": OpenAI(base_url="http://localhost:8000/v1", api_key="local-secret"), "model": "Qwen/Qwen3-8B"},
    {"name": "deepseek", "client": OpenAI(base_url="https://api.deepseek.com", api_key="..."), "model": "deepseek-chat"},
]
def complete(messages, **kw):
    errors = []
    for p in PROVIDERS:
        try:
            r = p["client"].chat.completions.create(model=p["model"], messages=messages, timeout=30, **kw)
            return p["name"], r.choices[0].message.content
        except Exception as e:
            errors.append(f'{p["name"]}: {e}')
    raise RuntimeError("all providers failed: " + "; ".join(errors))
` },
    recall: [["Two high-throughput open LLM servers?", "vLLM and SGLang (also TensorRT-LLM)."], ["What does an LLM gateway add?", "Unified API, routing, fallbacks, retries, caching, budgets, logging, redaction."], ["When is self-hosting worth it?", "High steady traffic, strict data residency/privacy, or custom fine-tuned models."]],
    next: ["serving"],
  },
  {
    id: "observability", title: "Monitoring and observability",
    lead: "You cannot fix what you cannot see. AI systems need the usual service metrics plus quality signals.",
    body: `<p><b>Service metrics:</b> request rate, error rate, latency percentiles (and time to first token for streaming), saturation (GPU utilisation, KV-cache usage, queue length). The 'golden signals'.</p>
<p><b>Model and data metrics:</b> input drift (feature distributions, prompt lengths, languages, topics), output drift (prediction distribution, refusal rate, answer length), and quality: user feedback (thumbs, edits, retries), task success, and sampled LLM-judge scores on live traffic.</p>
<p><b>Cost:</b> tokens and cost per request, per user, per feature; cost per <i>successful</i> task.</p>
<p><b>Tracing for LLM apps:</b> one trace per request with nested spans for retrieval, each model call (prompt, response, tokens, latency), and each tool call. Tools: Langfuse, LangSmith, Arize Phoenix, Braintrust, Helicone, W&amp;B Weave, Logfire, all increasingly built on OpenTelemetry's GenAI semantic conventions. Redact PII before storage.</p>
<p><b>Alerting:</b> alert on symptoms users feel (error rate, p95 latency, quality drop), not on every metric.</p>`,
    code: { title: "OpenTelemetry-style spans around an LLM pipeline", py: R`
import time, json, contextvars, uuid
_trace = contextvars.ContextVar("trace", default=None)

class span:
    def __init__(self, name, **attrs): self.name, self.attrs = name, attrs
    def __enter__(self):
        self.t0 = time.perf_counter(); self.parent = _trace.get(); self.id = uuid.uuid4().hex[:8]; _trace.set(self); return self
    def set(self, **kw): self.attrs.update(kw)
    def __exit__(self, et, ev, tb):
        _trace.set(self.parent)
        print(json.dumps({"span": self.name, "id": self.id, "parent": getattr(self.parent, "id", None),
                          "ms": round((time.perf_counter() - self.t0) * 1000, 1), "error": repr(ev) if ev else None, **self.attrs}))

def answer(q):
    with span("request", user="u_123") as root:
        with span("retrieve", k=5) as s: docs = ["doc a", "doc b"]; time.sleep(0.02); s.set(hits=len(docs))
        with span("llm.call", model="mid-tier") as s:
            time.sleep(0.05); s.set(input_tokens=1200, output_tokens=180, cost_usd=0.0011)
        root.set(status="ok")
    return "answer"
answer("how do I reset my password?")
` },
    recall: [["Four golden signals?", "Latency, traffic, errors, saturation."], ["What is a trace in an LLM app?", "A tree of timed spans for one request: retrieval, model calls, tool calls with their inputs/outputs and costs."], ["Quality signals in production?", "User feedback, task success, retries/edits, sampled judge scores, refusal rates."]],
  },
  {
    id: "cicd", title: "CI/CD for models, prompts and agents",
    lead: "Every change, to code, prompt, model version or retrieval settings, should pass automated checks before users see it.",
    body: `<p><b>Pipeline:</b> on every pull request run unit tests, lint, type checks, then a <b>fast eval suite</b> (tens of cases, minutes) with thresholds; nightly run the full eval suite. Block merges that regress beyond the noise band.</p>
<p><b>Release strategies:</b> shadow mode (new version runs silently alongside), canary (1% → 10% → 100% of traffic with automatic rollback on metric regressions), A/B tests for product decisions, and feature flags to switch models or prompts without redeploying.</p>
<p><b>Continuous training:</b> retrain classical models on a schedule or when drift is detected, with the same eval gates. For LLM apps, 'retraining' is often updating prompts, retrieval indexes or a fine-tuned adapter.</p>
<p><b>Pin everything:</b> provider model snapshots (not floating aliases) in production, library versions, and index versions, so behaviour changes only when you choose.</p>`,
    code: { title: "GitHub Actions: tests plus an eval gate", sh: R`
# .github/workflows/ci.yml
name: ci
on: [pull_request]
jobs:
  test-and-eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      - run: uv sync --frozen
      - run: uv run ruff check . && uv run pytest -q
      - name: Fast eval suite (fails the PR below threshold)
        env:
          LLM_API_KEY: SECRET_FROM_REPO_SETTINGS     # use the secrets context in a real workflow
        run: uv run python evals/run.py --suite smoke --min-score 0.85 --report evals/report.md
      - uses: actions/upload-artifact@v4
        with: { name: eval-report, path: evals/report.md }
` },
    recall: [["Shadow vs canary?", "Shadow runs the new version without serving its output; canary serves it to a small, growing share of traffic."], ["Why pin model snapshots?", "Floating aliases can change behaviour without any change on your side."], ["What should block a merge?", "Failing tests or eval scores below threshold (beyond noise)."]],
  },
  {
    id: "infra", title: "Compute: GPUs, cloud and cost",
    lead: "Know your hardware options and the arithmetic of renting them.",
    body: `<p><b>Accelerators (late 2026):</b> NVIDIA Hopper (H100/H200) and Blackwell (B200/B300, GB200/GB300 NVL72 racks) dominate; AMD Instinct MI300X/MI325X/MI355X; Google TPUs (v5e/v5p, Trillium v6e, Ironwood v7); AWS Trainium2/3 and Inferentia; in China, Huawei Ascend 910C/950 and others, driven by export controls. Consumer GPUs (RTX 4090/5090) and Apple silicon are fine for development and small models.</p>
<p><b>Where to run:</b> hyperscalers (AWS, GCP, Azure), GPU clouds (CoreWeave, Lambda, Nebius, Crusoe, RunPod, Vast.ai), serverless GPU (Modal, Replicate, Baseten, Hugging Face Inference Endpoints). Spot/preemptible instances are much cheaper for interruptible training with checkpointing.</p>
<p><b>Orchestration:</b> Kubernetes (with KServe, KubeRay, or llm-d for distributed LLM serving), Ray for distributed Python, Slurm for training clusters, and autoscaling on queue length or GPU utilisation.</p>
<p><b>Cost arithmetic:</b> self-hosted cost per million tokens ≈ (GPU $/hour) ÷ (tokens/second × 3600) × 1e6. Throughput depends heavily on batch size, so utilisation is everything.</p>`,
    code: { title: "Self-hosting vs API break-even", py: R`
gpu_hour = 2.50                 # USD per H100-class GPU hour (varies widely)
gpus = 2
throughput_tps = 2500           # aggregate output tokens/s with good batching (model-dependent)
utilisation = 0.5               # fraction of the day you actually have traffic to fill
self_cost_per_m = gpu_hour * gpus / (throughput_tps * 3600 * utilisation) * 1e6
api_price_per_m = 1.10          # USD per 1M output tokens for a comparable hosted open model
print(f"self-hosted ≈ USD {self_cost_per_m:.2f} per 1M tokens vs API USD {api_price_per_m:.2f}")
monthly_tokens = 3e9
print(f"monthly: self USD {self_cost_per_m * monthly_tokens / 1e6:,.0f} (+ engineering) vs API USD {api_price_per_m * monthly_tokens / 1e6:,.0f}")
` },
    recall: [["Main cost driver for self-hosted inference?", "GPU utilisation (how full your batches are)."], ["When use spot instances?", "Interruptible jobs such as training with frequent checkpoints."], ["Cost per million tokens formula?", "GPU $/h ÷ (tokens/s × 3600) × 1e6."]],
  },
  {
    id: "system-design", title: "AI system design, end to end",
    lead: "Interview-style and real-world: design the whole system, with numbers.",
    body: `<p><b>A repeatable template:</b></p>
<ol><li><b>Requirements:</b> users and use cases; functional scope; non-functional targets (p95 latency, availability, throughput, budget, data residency, safety).</li>
<li><b>Back-of-envelope:</b> requests per second at peak, tokens per request, cost per day, storage for documents and vectors.</li>
<li><b>Architecture:</b> clients → API gateway (auth, rate limit) → orchestrator (workflow or agent) → retrieval (indexes, permissions) → model gateway (routing, fallbacks, caching) → tools/services; async queues for long tasks; data stores.</li>
<li><b>Model strategy:</b> which models for which steps, open vs closed, fine-tuning plans.</li>
<li><b>Data and indexing:</b> ingestion, chunking, freshness, deletions.</li>
<li><b>Evaluation:</b> offline eval sets, online metrics, human review loops.</li>
<li><b>Safety and privacy:</b> injection defences, PII handling, audit logs.</li>
<li><b>Operations:</b> monitoring, alerting, rollout, cost controls, failure modes and fallbacks.</li></ol>
<p><b>Practice prompts:</b> a support agent for 1M users; enterprise document Q&amp;A with permissions; a coding assistant for a 5M-line monorepo; a real-time voice assistant; a content-moderation pipeline for 10k posts per second; a personalised news summariser.</p>`,
    code: { title: "Back-of-envelope for a support assistant", py: R`
users_daily = 200_000; convs_per_user = 0.3; turns = 4
req_per_day = users_daily * convs_per_user * turns
peak_rps = req_per_day / 86_400 * 5                    # peak ≈ 5× average
tin, tout = 3_000, 250                                 # tokens: system + history + retrieved docs; answer
cached_frac = 0.5                                      # stable system prompt + docs prefix
price_in, price_out, cache_disc = 0.60, 2.40, 0.9      # USD per 1M, illustrative mid-tier model
cost_req = (tin * (1 - cached_frac) * price_in + tin * cached_frac * price_in * (1 - cache_disc) + tout * price_out) / 1e6
print(f"{req_per_day:,.0f} requests/day, peak {peak_rps:.1f} rps")
print(f"cost/request USD {cost_req:.5f}, per day USD {cost_req * req_per_day:,.0f}, per month USD {cost_req * req_per_day * 30:,.0f}")
` },
    recall: [["First two steps of an AI system design?", "Clarify requirements (incl. latency, cost, safety) and do back-of-envelope numbers."], ["Where do routing and fallbacks live?", "In the model gateway layer."], ["Typical peak-to-average ratio assumption?", "Around 2–5× (state your assumption)."]],
  },
  ],
  cheats: [
    ["Lifecycle", "data → experiment → train → eval → register → deploy → monitor → retrain"],
    ["Track", "MLflow / W&B: params, metrics, commit, data version, artefacts"],
    ["Version", "git (code, prompts) · DVC/lakeFS (data) · registry (models)"],
    ["Serve", "FastAPI/axum · pydantic · health · timeouts · SSE streaming · Docker multi-stage"],
    ["LLM hosting", "APIs · vLLM / SGLang / TensorRT-LLM · llama.cpp/Ollama · gateway (LiteLLM etc.)"],
    ["Observe", "golden signals · TTFT · drift · feedback · traces (OTel GenAI) · cost per success"],
    ["Release", "CI evals · shadow · canary · A/B · flags · pinned snapshots"],
    ["Compute", "H100/H200/B200/GB300 · MI3xx · TPU · Trainium · Ascend; spot + checkpoints"],
    ["Cost/token", "GPU $/h ÷ (tok/s × 3600) × 1e6; utilisation is king"],
    ["System design", "requirements → numbers → architecture → models → data → eval → safety → ops"],
  ],
  projects: [["Production RAG", "Containerise a RAG API with FastAPI, add tracing (Langfuse or Phoenix), an eval gate in GitHub Actions, and a canary switch between two models."], ["Self-host benchmark", "Serve an 8B model with vLLM on a rented GPU; measure throughput and latency at 1, 8, 32 concurrent users; compute cost per 1M tokens vs an API."], ["Design doc", "Write a full system-design doc for an enterprise document assistant with permissions, with numbers and failure modes."]],
  resources: [["Designing Machine Learning Systems (Chip Huyen)", "https://www.oreilly.com/library/view/designing-machine-learning/9781098107956/"], ["Made With ML (MLOps course)", "https://madewithml.com/"], ["Full Stack Deep Learning", "https://fullstackdeeplearning.com/"], ["vLLM documentation", "https://docs.vllm.ai/"], ["Google: Rules of Machine Learning", "https://developers.google.com/machine-learning/guides/rules-of-ml"], ["OpenTelemetry GenAI semantic conventions", "https://opentelemetry.io/docs/specs/semconv/gen-ai/"]],
});
})();
