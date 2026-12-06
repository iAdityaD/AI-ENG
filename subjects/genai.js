/* Subject: Generative AI engineering */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "genai", title: "Generative AI", icon: "Gen", group: "Building with AI",
  blurb: "Building products with generative models: the generative model families, prompt and context engineering, structured outputs, RAG, fine-tuning, multimodal and image generation, evaluation, safety and cost.",
  whyLearn: "This is the day-to-day work of most AI engineers in 2026: turning a model API or open-weight model into a reliable feature. The difference between a demo and a product is context design, retrieval, evaluation and guardrails.",
  outcomes: ["Explain how VAEs, GANs, autoregressive and diffusion/flow models generate data", "Engineer prompts and context systematically, with templates and versioning", "Get reliable structured outputs and function calls", "Build and tune a RAG pipeline: parsing, chunking, embeddings, hybrid search, reranking", "Decide between prompting, RAG and fine-tuning and run a LoRA/QLoRA fine-tune", "Evaluate, guard and cost-optimise a generative application"],
  chapters: [
  {
    id: "families", title: "How generative models work",
    lead: "Four families learn to produce new data that looks like the training data. Each makes a different trade-off.",
    body: `<table class="mini-table"><thead><tr><th>Family</th><th>Idea</th><th>Strengths</th><th>Where today</th></tr></thead><tbody>
<tr><td>Autoregressive</td><td>predict the next token given all previous ones; sample step by step</td><td>exact likelihood, scales superbly, any discrete data</td><td>all LLMs; also image/audio tokens (GPT-image, speech models)</td></tr>
<tr><td>VAE</td><td>encode to a latent Gaussian, decode back; maximise ELBO = reconstruction − KL</td><td>smooth latent space, fast sampling</td><td>the latent autoencoder inside Stable Diffusion/FLUX-type models</td></tr>
<tr><td>GAN</td><td>generator vs discriminator game</td><td>sharp images, one-step sampling</td><td>super-resolution, some real-time uses; mostly displaced by diffusion</td></tr>
<tr><td>Diffusion / flow matching</td><td>learn to reverse gradual noising (or a straight-line flow from noise to data); sample by iterative denoising</td><td>stable training, top image/video/audio quality, conditioning</td><td>Stable Diffusion 3.x, FLUX, Imagen, Veo, Sora-class video models</td></tr></tbody></table>
<div class="eq">diffusion training: x_t = √ᾱ_t x₀ + √(1−ᾱ_t) ε;  minimise ‖ε − ε_θ(x_t, t, c)‖²</div>
<p><b>Conditioning</b> on text uses a text encoder (CLIP, T5 or an LLM) and cross-attention or joint attention (MMDiT). <b>Classifier-free guidance</b> mixes conditional and unconditional predictions to follow the prompt more strongly. Modern image models use <b>Diffusion Transformers (DiT)</b> in a VAE latent space with <b>flow matching</b> and few-step distillation for speed.</p>`,
    code: { title: "Diffusion in 1-D: train a denoiser and sample", py: R`
import torch, torch.nn as nn, math
torch.manual_seed(0)
data = torch.cat([torch.randn(5000) * 0.3 - 2, torch.randn(5000) * 0.3 + 2])[:, None]   # two modes
T = 100; betas = torch.linspace(1e-4, 0.05, T); abar = torch.cumprod(1 - betas, 0)
net = nn.Sequential(nn.Linear(2, 128), nn.SiLU(), nn.Linear(128, 128), nn.SiLU(), nn.Linear(128, 1))
opt = torch.optim.Adam(net.parameters(), 2e-3)
for step in range(3000):
    x0 = data[torch.randint(0, len(data), (256,))]; t = torch.randint(0, T, (256,))
    eps = torch.randn_like(x0); xt = abar[t, None].sqrt() * x0 + (1 - abar[t, None]).sqrt() * eps
    loss = ((net(torch.cat([xt, t[:, None] / T], 1)) - eps) ** 2).mean()
    opt.zero_grad(); loss.backward(); opt.step()
x = torch.randn(2000, 1)                                     # start from pure noise
with torch.no_grad():
    for t in reversed(range(T)):
        eps = net(torch.cat([x, torch.full_like(x, t / T)], 1))
        x = (x - betas[t] / (1 - abar[t]).sqrt() * eps) / (1 - betas[t]).sqrt()
        if t > 0: x += betas[t].sqrt() * torch.randn_like(x)
print("samples near -2:", (x < 0).float().mean().item(), " mean |x|:", x.abs().mean().item())  # ~0.5, ~2
` },
    recall: [["What does a diffusion model learn to predict?", "The noise added to the data at step t (or equivalently the clean data / velocity)."], ["What is classifier-free guidance?", "Extrapolating from the unconditional toward the conditional prediction to follow the prompt more strongly."], ["VAE objective?", "ELBO: reconstruction likelihood minus KL(posterior ‖ prior)."]],
    next: ["gans-vaes", "clip-diffusion"],
  },
  {
    id: "prompting", title: "Prompt and context engineering",
    lead: "A prompt is a program written in natural language. Treat it with the same discipline as code.",
    body: `<p><b>Anatomy of a production prompt:</b> role and goal; context the model cannot know (user profile, retrieved documents, tool results); the task with explicit success criteria; constraints (tone, length, what to refuse); output format; and 2–5 diverse examples for tricky formats. Put long documents first and the question last; use clear delimiters (XML-style tags work well).</p>
<p><b>Techniques:</b> few-shot examples; asking for reasoning before the answer (or using a reasoning model with a thinking budget); decomposing into steps or a chain of prompts; self-critique and revision; self-consistency (sample several, vote); giving the model an 'I don't know' option to reduce hallucination.</p>
<p><b>Context engineering</b> is the broader 2025–2026 term: deciding everything that goes into the context window at each step: system prompt, conversation history (summarised or trimmed), retrieved knowledge, tool definitions, memories and scratchpads. Too little context and the model guesses; too much and it gets distracted and costs more (context rot).</p>
<p><b>Operational discipline:</b> version prompts in git, keep a test set for each prompt, review diffs of outputs when a prompt changes, use prompt caching for long stable prefixes, and pin model versions.</p>`,
    code: { title: "A structured, testable prompt", py: R`
SYSTEM = """You are a support assistant for Acme Cloud.
Answer only from the <docs>. If the docs do not contain the answer, say
"I don't know based on our documentation" and suggest contacting support.
Be concise: at most 5 sentences. Cite the doc id in brackets like [d2]."""

def build_prompt(question: str, docs: list[dict]) -> list[dict]:
    doc_block = "\n".join(f'<doc id="{d["id"]}">\n{d["text"]}\n</doc>' for d in docs)
    user = f"<docs>\n{doc_block}\n</docs>\n\n<question>{question}</question>"
    return [{"role": "system", "content": SYSTEM}, {"role": "user", "content": user}]

TESTS = [  # (question, docs, must_contain, must_not_contain)
    ("How do I rotate an API key?", [{"id": "d1", "text": "Rotate keys in Settings > API > Rotate."}], ["[d1]"], []),
    ("What is your CEO's salary?", [{"id": "d1", "text": "Rotate keys in Settings > API > Rotate."}], ["don't know"], ["$"]),
]
for q, docs, must, must_not in TESTS:
    msgs = build_prompt(q, docs)
    print(msgs[1]["content"][:80].replace("\n", " "), "...")
    # answer = client.chat(msgs)  -> assert all(m in answer for m in must) and not any(...)
` },
    recall: [["Where should long documents go relative to the question?", "Documents first, question/instructions last."], ["What is context engineering?", "Designing everything placed in the context window each step: instructions, history, retrieval, tools, memory."], ["Cheap way to reduce hallucination in QA?", "Restrict to provided sources and give an explicit 'I don't know' option, with citations."]],
    next: ["prompting-tools"],
  },
  {
    id: "structured", title: "Structured outputs and function calling",
    lead: "Make model outputs machine-readable and let the model request actions.",
    body: `<p><b>Structured outputs:</b> give a JSON Schema (often generated from a pydantic model) and use the provider's strict/structured mode, which constrains decoding so the output always parses. Open-source servers do the same with grammar-constrained decoding (Outlines, XGrammar, llguidance).</p>
<p><b>Function (tool) calling:</b> you describe tools (name, description, parameter schema). The model replies with a tool call instead of text; your code executes it and returns the result as a tool message; the model continues. Good tool descriptions are prompts: say when to use the tool, what it returns and its limits.</p>
<p><b>Rules:</b> validate arguments (models still make semantic mistakes), make tools idempotent where possible, return concise results (not 10,000-row dumps), return errors as text the model can act on, and require confirmation for destructive actions.</p>`,
    code: { title: "A tool-calling loop (OpenAI-compatible API shape)", py: R`
import json
from pydantic import BaseModel

class WeatherArgs(BaseModel):
    city: str
    unit: str = "celsius"

def get_weather(city: str, unit: str = "celsius") -> dict:
    return {"city": city, "temp": 31 if unit == "celsius" else 88, "conditions": "humid"}

TOOLS = [{"type": "function", "function": {
    "name": "get_weather", "description": "Current weather for a city. Use for any weather question.",
    "parameters": WeatherArgs.model_json_schema()}}]
REGISTRY = {"get_weather": (WeatherArgs, get_weather)}

def run(client, model, user_msg, max_steps=5):
    msgs = [{"role": "user", "content": user_msg}]
    for _ in range(max_steps):
        resp = client.chat.completions.create(model=model, messages=msgs, tools=TOOLS)
        m = resp.choices[0].message
        if not m.tool_calls:
            return m.content
        msgs.append(m)
        for call in m.tool_calls:
            schema, fn = REGISTRY[call.function.name]
            try:
                args = schema.model_validate_json(call.function.arguments)
                result = fn(**args.model_dump())
            except Exception as e:
                result = {"error": str(e)}                    # let the model recover
            msgs.append({"role": "tool", "tool_call_id": call.id, "content": json.dumps(result)})
    return "stopped: too many steps"
# works with OpenAI, and with DeepSeek, Qwen, Kimi, GLM, vLLM... via their OpenAI-compatible endpoints
` },
    recall: [["How do open-source servers guarantee valid JSON?", "Grammar/schema-constrained decoding (Outlines, XGrammar, llguidance)."], ["What role carries a tool result back to the model?", "A tool message linked by tool_call_id."], ["Why return tool errors as text?", "So the model can correct its call or explain the failure."]],
  },
  {
    id: "rag", title: "Retrieval-augmented generation (RAG)",
    lead: "Give the model the right facts at question time. Most enterprise AI is RAG under the hood.",
    body: `<p><b>Indexing pipeline:</b> load sources → parse (PDF layout, tables, OCR; vision-language models are now good document parsers) → clean → <b>chunk</b> (by structure: headings, paragraphs; 200–800 tokens with some overlap; keep titles and metadata with each chunk) → embed → store in a vector index with metadata (source, date, permissions).</p>
<p><b>Query pipeline:</b> rewrite the query (resolve 'it' from chat history, expand acronyms, or generate several sub-queries) → <b>hybrid retrieval</b> (BM25 + dense vectors, fused with reciprocal rank fusion) → filter by metadata and access rights → <b>rerank</b> the top 50 with a cross-encoder or LLM reranker → put the top 5–10 in the prompt with ids → generate with citations.</p>
<p><b>Advanced:</b> parent-child chunks (retrieve small, show large), contextual retrieval (prepend a short LLM-written context to each chunk before embedding), GraphRAG for entity-heavy corpora, agentic RAG (the model decides when and what to search, iteratively), and long-context models (sometimes simply putting the whole manual in the prompt with caching beats RAG).</p>
<p><b>Evaluate retrieval and generation separately:</b> recall@k and MRR for retrieval; faithfulness (is every claim supported?), answer relevance and correctness for generation.</p>`,
    code: { title: "A minimal hybrid RAG with reciprocal rank fusion", py: R`
import numpy as np, re, math
from collections import Counter
docs = {"d1": "Reset your password from Settings > Security > Reset password.",
        "d2": "API keys can be rotated under Settings > API. Old keys expire after 24 hours.",
        "d3": "Invoices are emailed on the 1st of each month. Download past invoices in Billing.",
        "d4": "Two-factor authentication can be enabled in Security settings."}
ids = list(docs)
def embed(texts):                      # stand-in: hashing trick; use a real embedding model in practice
    out = np.zeros((len(texts), 256))
    for i, t in enumerate(texts):
        for w in re.findall(r"\w+", t.lower()): out[i, hash(w) % 256] += 1
    return out / np.linalg.norm(out, axis=1, keepdims=True)
D = embed([docs[i] for i in ids])
def dense(q, k=4): s = D @ embed([q])[0]; return [ids[i] for i in np.argsort(-s)[:k]]
def bm25(q, k=4):
    toks = {i: re.findall(r"\w+", docs[i].lower()) for i in ids}; df = Counter(w for t in toks.values() for w in set(t))
    sc = {i: sum(math.log(1 + (len(ids) - df[w] + .5) / (df[w] + .5)) for w in re.findall(r"\w+", q.lower()) if w in toks[i]) for i in ids}
    return sorted(ids, key=lambda i: -sc[i])[:k]
def rrf(*rankings, k=60):
    score = Counter()
    for r in rankings:
        for rank, d in enumerate(r): score[d] += 1 / (k + rank + 1)
    return [d for d, _ in score.most_common()]
q = "how do I change my password?"
top = rrf(dense(q), bm25(q))[:2]
context = "\n".join(f"[{i}] {docs[i]}" for i in top)
print(f"Answer using only these sources and cite them:\n{context}\n\nQuestion: {q}")
` },
    pitfalls: ["Chunking that splits tables or separates a heading from its content.", "Ignoring document permissions: retrieval leaks data users should not see.", "Only evaluating final answers, so you cannot tell whether retrieval or generation failed.", "Stale indexes: no re-indexing when documents change."],
    recall: [["What is reciprocal rank fusion?", "Combine rankings by summing 1/(k + rank) across retrievers."], ["Why rerank?", "Cross-encoders score query–document pairs jointly and are much more accurate than embedding similarity for the final ordering."], ["Two retrieval metrics?", "recall@k and MRR (also nDCG)."]],
    next: ["rag"],
  },
  {
    id: "finetuning", title: "Fine-tuning: when and how",
    lead: "Fine-tuning changes behaviour and style. It is not the best way to add knowledge that changes.",
    body: `<p><b>Decision guide:</b> needs fresh or private facts → RAG. Needs a specific format, tone, domain jargon, or a narrow task done cheaply and consistently → fine-tune (often a small model). Needs better reasoning on checkable tasks → RL fine-tuning. Try prompting first; fine-tune when a good prompt plus examples still fails, or to distil a big model's behaviour into a cheaper one.</p>
<p><b>Methods:</b> full fine-tuning; <b>LoRA</b> (train low-rank adapters, typically r = 8–64, on attention and MLP projections); <b>QLoRA</b> (LoRA on a 4-bit quantised base, fits a 70B fine-tune on one large GPU); DoRA and other variants. Tools: Hugging Face <code>peft</code> + <code>trl</code>, Unsloth, Axolotl, torchtune, LLaMA-Factory; or provider fine-tuning APIs.</p>
<p><b>Data matters most:</b> 500–5,000 high-quality, diverse, consistently formatted examples beat 100,000 noisy ones. Use the model's chat template, mask the loss on prompt tokens, hold out an eval set, and watch for overfitting (eval loss rising) and forgetting (general benchmarks dropping).</p>`,
    code: { title: "QLoRA supervised fine-tuning with peft + trl", py: R`
import torch
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForCausalLM, BitsAndBytesConfig
from peft import LoraConfig
from trl import SFTTrainer, SFTConfig

base = "Qwen/Qwen2.5-1.5B-Instruct"
tok = AutoTokenizer.from_pretrained(base)
model = AutoModelForCausalLM.from_pretrained(base, device_map="auto",
    quantization_config=BitsAndBytesConfig(load_in_4bit=True, bnb_4bit_quant_type="nf4",
                                           bnb_4bit_compute_dtype=torch.bfloat16))
ds = load_dataset("json", data_files="support_chats.jsonl")["train"].train_test_split(0.05)
# each row: {"messages": [{"role": "user", ...}, {"role": "assistant", ...}]}
peft_cfg = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, task_type="CAUSAL_LM",
                      target_modules=["q_proj", "k_proj", "v_proj", "o_proj", "gate_proj", "up_proj", "down_proj"])
args = SFTConfig(output_dir="out", num_train_epochs=2, per_device_train_batch_size=4, gradient_accumulation_steps=4,
                 learning_rate=2e-4, lr_scheduler_type="cosine", warmup_ratio=0.03, bf16=True,
                 eval_strategy="steps", eval_steps=50, logging_steps=10, assistant_only_loss=True)
trainer = SFTTrainer(model=model, args=args, train_dataset=ds["train"], eval_dataset=ds["test"],
                     processing_class=tok, peft_config=peft_cfg)
trainer.train(); trainer.save_model("out/adapter")
` },
    recall: [["RAG or fine-tune for frequently changing facts?", "RAG."], ["What is QLoRA?", "LoRA adapters trained on top of a 4-bit quantised frozen base model."], ["Why mask loss on prompt tokens?", "So the model learns to produce responses, not to reproduce user prompts."]],
    next: ["lora"],
  },
  {
    id: "multimodal", title: "Multimodal: vision, documents, speech and video",
    lead: "Frontier models see, hear and speak. Many products are multimodal pipelines.",
    body: `<ul><li><b>Vision-language models</b> (Claude, GPT, Gemini, Qwen-VL, InternVL, GLM-V) take images and documents: OCR-free reading of invoices, charts, screenshots, UI understanding for computer-use agents. Images cost tokens (often hundreds to a few thousand per image depending on resolution); resize to what the task needs.</li>
<li><b>Speech:</b> speech-to-text (Whisper-family, provider APIs), text-to-speech, and native speech-to-speech real-time models for voice agents; latency budget roughly under 500–800 ms to first audio.</li>
<li><b>Image generation and editing:</b> diffusion/flow models (FLUX, Stable Diffusion 3.x, Imagen, Seedream, Qwen-Image) and autoregressive image generation inside chat models; control with reference images, masks (inpainting), ControlNet-style conditioning and LoRA styles.</li>
<li><b>Video:</b> text/image-to-video models (Veo, Sora, Kling, Wan, Seedance, Hailuo) with growing length and audio.</li>
<li><b>Embeddings across modalities</b> for search (CLIP/SigLIP, multimodal embedding APIs).</li></ul>`,
    code: { title: "Extract structured data from an invoice image", py: R`
import base64
from pydantic import BaseModel
class Invoice(BaseModel):
    vendor: str
    invoice_number: str
    date: str
    total: float
    currency: str

def invoice_request(path: str) -> dict:
    b64 = base64.b64encode(open(path, "rb").read()).decode()
    return {
        "messages": [{"role": "user", "content": [
            {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{b64}"}},
            {"type": "text", "text": "Extract the invoice fields. Use ISO dates."}]}],
        "response_format": {"type": "json_schema", "json_schema": {"name": "invoice", "schema": Invoice.model_json_schema(), "strict": True}},
    }
# client.chat.completions.create(model=..., **invoice_request("inv.png")) -> Invoice.model_validate_json(...)
` },
    recall: [["Why resize images before sending?", "Image tokens scale with resolution; smaller images cost less and are faster."], ["Main latency target for voice agents?", "Roughly sub-second (≈500–800 ms) to first audio."], ["Model family behind most image/video generators?", "Diffusion / flow-matching transformers in a VAE latent space."]],
    next: ["clip-diffusion"],
  },
  {
    id: "evaluation", title: "Evaluating generative systems",
    lead: "If you cannot measure it, you cannot improve it, and every prompt change is a gamble.",
    body: `<ol><li><b>Build an eval set</b> from real traffic: 50–500 cases covering common paths, edge cases, adversarial inputs and known past failures. Tag by category.</li>
<li><b>Choose graders:</b> code checks (exact match, regex, JSON validity, unit tests, citations present), reference-based metrics, and <b>LLM-as-judge</b> with a clear rubric and few-shot examples, calibrated against human labels on a sample.</li>
<li><b>Run on every change</b> (prompt, model, retrieval settings) in CI; compare with confidence intervals (see Statistics).</li>
<li><b>Online:</b> user feedback, task-completion signals, A/B tests, and tracing of production failures that feed back into the eval set.</li></ol>
<p><b>Judge biases:</b> position (prefers first answer, so swap order), verbosity (prefers longer), self-preference (prefers its own model family). Use pairwise comparisons with swapped order, rubrics with concrete criteria, and a different model family as judge where possible.</p>
<p><b>Tools:</b> promptfoo, OpenAI Evals, Inspect (UK AISI), DeepEval, Ragas (RAG), LangSmith, Braintrust, Langfuse, Arize Phoenix.</p>`,
    code: { title: "A tiny eval harness with a judge rubric", py: R`
import json, statistics
JUDGE_PROMPT = """Score the ANSWER against the REFERENCE for the QUESTION.
Rubric: 3 = correct and complete; 2 = correct but missing a detail; 1 = partially wrong; 0 = wrong or unsupported.
Respond as JSON: {"score": int, "reason": str}"""

def code_checks(answer: str, case: dict) -> dict:
    return {"has_citation": "[" in answer, "under_limit": len(answer.split()) <= case.get("max_words", 120)}

def evaluate(cases, system_fn, judge_fn):
    rows = []
    for c in cases:
        ans = system_fn(c["question"])
        judged = json.loads(judge_fn(f"{JUDGE_PROMPT}\nQUESTION: {c['question']}\nREFERENCE: {c['reference']}\nANSWER: {ans}"))
        rows.append({"id": c["id"], "tag": c["tag"], "score": judged["score"], **code_checks(ans, c)})
    by_tag = {}
    for r in rows: by_tag.setdefault(r["tag"], []).append(r["score"] / 3)
    return {t: round(statistics.mean(v), 3) for t, v in by_tag.items()}, rows
` },
    recall: [["Three LLM-judge biases?", "Position, verbosity, self-preference."], ["Where do new eval cases come from?", "Production failures and real traffic, plus edge and adversarial cases."], ["Name a RAG-specific eval tool.", "Ragas (also DeepEval, TruLens)."]],
  },
  {
    id: "safety-cost", title: "Guardrails, security and cost control",
    lead: "Shipping safely and affordably is part of the job, not an afterthought.",
    body: `<p><b>Threats:</b> <b>prompt injection</b> (instructions hidden in retrieved documents, emails or web pages that hijack the model), jailbreaks, data exfiltration through tools or rendered links, PII leakage, harmful or off-brand content, and hallucinated facts presented confidently.</p>
<p><b>Defences in layers:</b> least-privilege tools; separating trusted instructions from untrusted content (and telling the model which is which); input and output classifiers (moderation APIs, Llama Guard-style models); allow-lists for URLs and actions; human confirmation for irreversible actions; PII redaction; rate limiting; logging and red-teaming. No single prompt-level defence stops injection reliably, so limit what a hijacked model could do.</p>
<p><b>Cost levers:</b> route easy requests to small, cheap models and hard ones to frontier models; prompt caching for stable prefixes; shorter prompts and outputs (ask for concise answers, cap max tokens); batch APIs for offline work (often ~50% cheaper); semantic caching of repeated questions; distil to a fine-tuned small model at volume; self-host open-weight models when traffic is steady and high.</p>`,
    code: { title: "A simple model router with a cost meter", py: R`
PRICES = {  # USD per 1M tokens (input, output): illustrative; check current pricing
    "small": (0.10, 0.40), "mid": (0.60, 2.40), "frontier": (3.00, 15.00)}
def route(task: str, prompt: str) -> str:
    if task in {"classify", "extract", "summarise_short"}: return "small"
    if task in {"code", "multi_step", "legal"} or len(prompt) > 20_000: return "frontier"
    return "mid"
def cost(model, tin, tout, cached_in=0, cache_discount=0.9):
    pi, po = PRICES[model]
    return ((tin - cached_in) * pi + cached_in * pi * (1 - cache_discount) + tout * po) / 1e6
jobs = [("classify", 800, 5)] * 9000 + [("code", 6000, 1500)] * 1000
naive = sum(cost("frontier", i, o) for _, i, o in jobs)
routed = sum(cost(route(t, "x" * i), i, o, cached_in=int(i * 0.6)) for t, i, o in jobs)
print(f"all-frontier USD {naive:,.2f}  vs routed + cached USD {routed:,.2f}")
` },
    recall: [["What is indirect prompt injection?", "Malicious instructions inside content the model reads (docs, web, email) rather than from the user."], ["Most reliable mitigation for injection?", "Limit the blast radius: least-privilege tools, confirmations for risky actions, isolation of untrusted content."], ["Three cost levers?", "Model routing, prompt caching, batch APIs (also shorter outputs, distillation, self-hosting)."]],
  },
  ],
  cheats: [
    ["Generative families", "autoregressive · VAE (ELBO) · GAN · diffusion/flow (predict noise/velocity)"],
    ["Prompt anatomy", "role · context · task + success criteria · constraints · format · examples"],
    ["Context engineering", "instructions + history + retrieval + tools + memory, sized deliberately"],
    ["Structured output", "pydantic → JSON Schema → strict mode / constrained decoding → validate"],
    ["Tool loop", "model → tool_call → execute+validate → tool message → model"],
    ["RAG", "parse → chunk → embed → hybrid (BM25+dense, RRF) → rerank → cite"],
    ["Fine-tune?", "facts→RAG · format/style/narrow task→SFT(LoRA) · checkable skill→RL"],
    ["LoRA defaults", "r 16, alpha 32, lr 2e-4, all linear layers, assistant-only loss"],
    ["Eval", "real cases · code checks + calibrated judge · CI · CIs · online feedback"],
    ["Security", "prompt injection · least privilege · confirm risky actions · moderation"],
    ["Cost", "routing · caching · batch API · max tokens · distil · self-host"],
  ],
  projects: [["Docs assistant", "RAG over a product's documentation with hybrid search, reranking, citations and a 100-question eval with Ragas; publish the numbers."], ["Invoice extractor", "Vision model + pydantic schema → validated JSON → spreadsheet; measure field-level accuracy."], ["Fine-tune vs prompt", "Fine-tune a 1–3B model with QLoRA on a narrow task and compare quality, latency and cost with a prompted frontier model."]],
  resources: [["Anthropic prompt engineering guide", "https://docs.claude.com/en/docs/build-with-claude/prompt-engineering/overview"], ["OpenAI cookbook", "https://cookbook.openai.com/"], ["Chip Huyen: AI Engineering (book)", "https://www.oreilly.com/library/view/ai-engineering/9781098166298/"], ["Hamel Husain: Your AI product needs evals", "https://hamel.dev/blog/posts/evals/"], ["Lilian Weng: What are diffusion models?", "https://lilianweng.github.io/posts/2021-07-11-diffusion-models/"], ["OWASP Top 10 for LLM applications", "https://genai.owasp.org/llm-top-10/"]],
});
})();
