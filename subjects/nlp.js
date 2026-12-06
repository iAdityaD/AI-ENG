/* Subject: NLP and large language models */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "nlp", title: "NLP & language models", icon: "Aa", group: "Core machine learning",
  blurb: "From text preprocessing and tokenisation to BERT and GPT: how language models are built, pretrained, scaled, aligned and served, and how to read their architecture cards.",
  whyLearn: "LLMs are the core component of most AI products in 2026. Knowing what happens inside (tokens, context, attention, KV cache, pretraining data, post-training) lets you predict their failures, estimate costs and choose the right model.",
  outcomes: ["Explain tokenisation (BPE, byte-level) and its effects on cost and behaviour", "Distinguish encoder (BERT), decoder (GPT) and encoder–decoder (T5) models", "Describe pretraining data pipelines, objectives and scaling laws", "Describe post-training: SFT, RLHF, DPO, RL with verifiable rewards", "Read a model card: parameters, active parameters, context, attention type, MoE", "Estimate memory and cost of running a model"],
  chapters: [
  {
    id: "text-basics", title: "Text processing and classic NLP",
    lead: "Before neural networks: how text was turned into features, and the tasks NLP is built around.",
    body: `<p><b>Classic tasks:</b> classification (sentiment, intent, spam), named-entity recognition, part-of-speech tagging, parsing, machine translation, summarisation, question answering, information extraction. LLMs now do most of them zero-shot, but the task definitions and metrics remain.</p>
<p><b>Classic pipeline:</b> normalise (lowercase, Unicode NFKC), tokenise into words, remove stop words, stem or lemmatise, then represent as <b>bag of words</b> or <b>TF-IDF</b> (term frequency × inverse document frequency: words frequent in this document but rare overall get high weight). <b>n-grams</b> capture short phrases. <b>BM25</b>, a refined TF-IDF ranking function, is still the backbone of keyword search and the 'sparse' half of hybrid retrieval in RAG.</p>
<p><b>Classic metrics:</b> BLEU (n-gram precision for translation), ROUGE (n-gram recall for summarisation), exact match and F1 for QA, perplexity for language modelling.</p>`,
    code: { title: "BM25 from scratch vs TF-IDF cosine", py: R`
import math, re
from collections import Counter
docs = ["the cat sat on the mat", "dogs and cats are pets", "the stock market fell sharply today",
        "my cat chased a mouse across the mat"]
tok = lambda s: re.findall(r"\w+", s.lower())
D = [tok(d) for d in docs]; N = len(D); avgdl = sum(map(len, D)) / N
df = Counter(w for d in D for w in set(d))
def bm25(query, k1=1.5, b=0.75):
    scores = []
    for d in D:
        tf = Counter(d); s = 0.0
        for w in tok(query):
            if w not in tf: continue
            idf = math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5))
            s += idf * tf[w] * (k1 + 1) / (tf[w] + k1 * (1 - b + b * len(d) / avgdl))
        scores.append(round(s, 3))
    return scores
print(bm25("cat on mat"))      # doc 0 and 3 rank highest
` },
    recall: [["TF-IDF idea?", "Weight words frequent in a document but rare across the corpus."], ["What is BM25 used for today?", "Keyword/sparse retrieval, often combined with embeddings (hybrid search)."], ["BLEU vs ROUGE?", "BLEU: n-gram precision (translation); ROUGE: n-gram recall (summaries)."]],
  },
  {
    id: "tokenization", title: "Tokenisation",
    lead: "Models do not see characters or words. They see token ids, and that explains many odd behaviours.",
    body: `<p><b>Byte-pair encoding (BPE):</b> start with bytes (256 symbols); repeatedly merge the most frequent adjacent pair into a new token; stop at the target vocabulary size (32k–260k). Common words become one token, rare words split into pieces, and any string is representable because bytes are the fallback. Variants: WordPiece (BERT), Unigram/SentencePiece (T5, Llama 1–2), tiktoken (OpenAI), and the Hugging Face <code>tokenizers</code> library (Rust).</p>
<p><b>Consequences:</b></p>
<ul><li>Cost and context limits are in tokens. English averages ~0.75 words per token; many other languages, code and numbers use more tokens per word. Larger vocabularies (Gemma, Qwen ~150k–260k) are fairer to multilingual text.</li>
<li>Counting letters ("how many r's in strawberry") is hard because the model sees 'straw' + 'berry', not letters.</li>
<li>Arithmetic depends on how digits are split; modern tokenisers split numbers into single digits or groups of three.</li>
<li>Leading spaces matter: " hello" and "hello" are different tokens.</li>
<li><b>Special tokens</b> mark roles and boundaries in chat templates (system, user, assistant, tool); getting the template wrong silently degrades a fine-tuned model.</li></ul>`,
    code: { title: "Train a tiny BPE and inspect a real tokenizer", py: R`
from collections import Counter
def train_bpe(text, n_merges=10):
    seq = list(text.encode("utf-8")); merges = {}; next_id = 256
    for _ in range(n_merges):
        pairs = Counter(zip(seq, seq[1:]))
        if not pairs: break
        (a, b), _ = pairs.most_common(1)[0]
        merges[(a, b)] = next_id
        out, i = [], 0
        while i < len(seq):
            if i < len(seq) - 1 and (seq[i], seq[i + 1]) == (a, b): out.append(next_id); i += 2
            else: out.append(seq[i]); i += 1
        seq, next_id = out, next_id + 1
    return seq, merges
ids, merges = train_bpe("low lower lowest low low newer newest " * 20, 12)
print("compressed length", len(ids), "merges learned", len(merges))

try:
    from transformers import AutoTokenizer
    t = AutoTokenizer.from_pretrained("gpt2")
    for s in ["strawberry", " strawberry", "12345678", "नमस्ते दुनिया"]:
        print(repr(s), "->", t.tokenize(s), len(t(s).input_ids), "tokens")
except Exception as e:
    print("install transformers to inspect a real tokenizer:", e)
` },
    recall: [["BPE in one sentence?", "Repeatedly merge the most frequent adjacent symbol pair into a new token, starting from bytes."], ["Why do LLMs struggle to count letters?", "They see multi-character tokens, not individual letters."], ["Why use the model's exact chat template?", "Fine-tuned models expect specific special tokens and role formatting."]],
    next: ["pretraining"],
  },
  {
    id: "architectures", title: "Encoder, decoder and encoder–decoder models",
    lead: "Three families from one 2017 paper, each suited to different jobs.",
    body: `<table class="mini-table"><thead><tr><th>Family</th><th>Attention</th><th>Pretraining objective</th><th>Examples</th><th>Best at</th></tr></thead><tbody>
<tr><td>Encoder-only</td><td>bidirectional</td><td>masked language modelling (predict hidden tokens)</td><td>BERT, RoBERTa, DeBERTa, ModernBERT</td><td>classification, NER, embeddings, rerankers</td></tr>
<tr><td>Decoder-only</td><td>causal (left-to-right)</td><td>next-token prediction</td><td>GPT series, Llama, Qwen, DeepSeek, Claude, Gemini</td><td>generation, chat, reasoning, agents; now everything</td></tr>
<tr><td>Encoder–decoder</td><td>bidirectional encoder + causal decoder with cross-attention</td><td>span corruption / denoising</td><td>T5, BART, Whisper</td><td>translation, summarisation, speech recognition</td></tr></tbody></table>
<p><b>Why decoder-only won:</b> the next-token objective uses every token as a training signal, scales simply, and turns every task into text continuation; with instruction tuning, one model handles all tasks. Encoders remain the efficient choice for embeddings and classification at scale.</p>
<p><b>Inside a 2026 decoder:</b> byte-level BPE, token embeddings, N pre-norm blocks with RMSNorm, attention with RoPE and GQA or MLA (sometimes sliding-window or sparse or linear-attention layers mixed in), SwiGLU FFNs or Mixture-of-Experts FFNs, a final norm and an output projection (often tied to the embeddings in small models).</p>`,
    code: { title: "Use an encoder for embeddings and a decoder for generation", py: R`
from transformers import AutoTokenizer, AutoModel, AutoModelForCausalLM
import torch
enc_name = "sentence-transformers/all-MiniLM-L6-v2"
tok, enc = AutoTokenizer.from_pretrained(enc_name), AutoModel.from_pretrained(enc_name)
batch = tok(["How do I reset my password?", "Forgot my login password", "Best pizza in town"], padding=True, return_tensors="pt")
with torch.no_grad():
    h = enc(**batch).last_hidden_state
emb = (h * batch.attention_mask[..., None]).sum(1) / batch.attention_mask.sum(1, keepdim=True)
emb = torch.nn.functional.normalize(emb, dim=-1)
print((emb @ emb.T).round(decimals=2))

dec_name = "Qwen/Qwen2.5-0.5B-Instruct"          # any small instruct model works
tok2, dec = AutoTokenizer.from_pretrained(dec_name), AutoModelForCausalLM.from_pretrained(dec_name)
msgs = [{"role": "user", "content": "Explain attention in one sentence."}]
ids = tok2.apply_chat_template(msgs, add_generation_prompt=True, return_tensors="pt")
out = dec.generate(ids, max_new_tokens=60, do_sample=False)
print(tok2.decode(out[0, ids.shape[1]:], skip_special_tokens=True))
` },
    recall: [["BERT's pretraining objective?", "Masked language modelling (plus NSP in the original)."], ["Why did decoder-only models win?", "Simple scalable next-token objective; every task becomes generation."], ["Where does cross-attention appear?", "In encoder–decoder models: decoder attends to encoder outputs."]],
    next: ["pretraining", "transformer"],
  },
  {
    id: "pretraining", title: "Pretraining: data, compute and scaling laws",
    lead: "Most of a model's knowledge and ability comes from predicting the next token on trillions of tokens.",
    body: `<p><b>Data pipeline:</b> crawl (Common Crawl), extract text from HTML, language identification, quality filtering (heuristics and classifier scores like FineWeb-Edu's 'educational value'), deduplication (exact and MinHash near-duplicate), PII and toxicity filtering, then mix sources (web, code, maths, books, papers, multilingual, synthetic data) with tuned proportions. Frontier pretraining sets are 15–40+ trillion tokens. Data quality and mixture are now the main differentiators between labs.</p>
<p><b>Scaling laws:</b> loss falls as a power law in parameters N, data D and compute C ≈ 6ND. Chinchilla (2022) showed compute-optimal training uses ~20 tokens per parameter; modern models deliberately <b>over-train</b> (hundreds or thousands of tokens per parameter) because a smaller model trained longer is cheaper to serve.</p>
<p><b>Training stages (2025–2026 typical):</b> main pretraining → <b>mid-training / annealing</b> on high-quality and long-context data with a decaying learning rate → context extension (RoPE scaling, long documents) → post-training.</p>
<p><b>Mixture of Experts (MoE):</b> replace each FFN with many experts and a router that sends each token to the top-k. Total parameters grow (knowledge capacity) while active parameters per token stay small (compute). DeepSeek-V3/V4, Qwen3, Kimi K2/K3, GLM-4.5+ and most frontier models are MoE.</p>`,
    code: { title: "Back-of-envelope: compute, tokens and cost", py: R`
def train_flops(params, tokens): return 6 * params * tokens
gpu_flops = 1.0e15 * 0.4          # ~1 PFLOP/s bf16 dense per H100-class GPU at 40% utilisation
for name, N, D in [("Chinchilla-optimal 7B", 7e9, 140e9), ("over-trained 8B", 8e9, 15e12),
                   ("MoE 37B active", 37e9, 15e12)]:
    C = train_flops(N, D)
    gpu_hours = C / gpu_flops / 3600
    print(f"{name:22s} C={C:.1e} FLOPs  ≈ {gpu_hours:,.0f} GPU-hours  (≈ USD {gpu_hours*2:,.0f} at $2/h)")
` },
    why: [["Why train far beyond Chinchilla-optimal?", "<p>Chinchilla minimises training compute for a given loss. But a deployed model is used for billions of requests, so total cost is dominated by inference. A smaller model trained on more tokens reaches similar quality and is far cheaper to serve.</p>"]],
    recall: [["Training FLOPs approximation?", "C ≈ 6·N·D."], ["Chinchilla ratio?", "≈20 tokens per parameter for compute-optimal training."], ["MoE: total vs active parameters?", "Total = all experts (capacity); active = parameters used per token (compute)."]],
    next: ["gpt3-scaling", "chinchilla-flash", "moe-longctx"],
  },
  {
    id: "posttraining", title: "Post-training: instruction tuning, preference tuning and RL",
    lead: "A pretrained model completes text. Post-training turns it into a helpful, honest assistant that can reason and use tools.",
    body: `<ol><li><b>Supervised fine-tuning (SFT):</b> train on curated (prompt, ideal response) conversations, including tool calls and reasoning traces. Teaches format and behaviour.</li>
<li><b>Preference optimisation:</b> collect pairs (chosen, rejected). <b>RLHF</b> trains a reward model on them and optimises the policy with PPO plus a KL penalty to the SFT model. <b>DPO</b> skips the reward model and optimises a closed-form loss directly on pairs; simpler and popular for open models. Constitutional AI / RLAIF uses AI feedback guided by written principles.</li>
<li><b>Reinforcement learning with verifiable rewards (RLVR):</b> for maths, code and other checkable tasks, reward = 1 if the answer or tests pass. Algorithms such as <b>GRPO</b> (DeepSeek) sample a group of answers per prompt and use the group's mean reward as the baseline. This is how reasoning models learn long chains of thought, self-verification and backtracking.</li>
<li><b>Agentic RL:</b> train in environments with tools (terminal, browser, codebase) and multi-step rewards; key for 2025–2026 coding and agent models.</li>
<li><b>Safety training</b> and <b>distillation</b> of large models into small ones.</li></ol>
<div class="eq">L_DPO = −log σ(β[log π(y_w|x)/π_ref(y_w|x) − log π(y_l|x)/π_ref(y_l|x)])</div>`,
    code: { title: "The DPO loss in a few lines", py: R`
import torch, torch.nn.functional as F
def dpo_loss(pol_chosen, pol_rejected, ref_chosen, ref_rejected, beta=0.1):
    """Each argument: summed log-prob of the response under a model, shape (B,)."""
    logits = beta * ((pol_chosen - ref_chosen) - (pol_rejected - ref_rejected))
    return -F.logsigmoid(logits).mean()

B = 4
ref_c, ref_r = torch.randn(B) - 20, torch.randn(B) - 20
pol_c = (ref_c + 0.5).requires_grad_(); pol_r = (ref_r - 0.5).requires_grad_()   # policy already prefers chosen
print("loss", dpo_loss(pol_c, pol_r, ref_c, ref_r).item())                       # < ln 2
print("neutral policy loss", dpo_loss(ref_c, ref_r, ref_c, ref_r).item(), "= ln 2")

def grpo_advantages(rewards):            # group-relative baseline, per prompt
    r = torch.tensor(rewards, dtype=torch.float)
    return (r - r.mean()) / (r.std() + 1e-6)
print(grpo_advantages([1, 0, 0, 1, 1, 0, 0, 0]))   # correct samples get positive advantage
` },
    recall: [["DPO vs RLHF?", "DPO optimises a closed-form loss on preference pairs without a separate reward model or PPO."], ["What is RLVR?", "RL with programmatically verifiable rewards (tests pass, answer matches)."], ["GRPO's baseline?", "The mean reward of a group of samples for the same prompt."]],
    next: ["rlhf-chatgpt", "reasoning"],
  },
  {
    id: "inference", title: "Inference: KV cache, memory and cost",
    lead: "Running a model is a memory-bandwidth problem. These numbers let you size hardware and predict costs.",
    body: `<p><b>Two phases:</b> <b>prefill</b> processes the whole prompt in parallel (compute-bound, sets time to first token); <b>decode</b> generates one token at a time, re-reading all weights per step (memory-bound, sets tokens per second).</p>
<div class="eq">weights = params × bytes/param    KV cache = 2 × layers × kv_heads × head_dim × tokens × bytes</div>
<p>A 70B model in BF16 needs 140 GB for weights; in 4-bit about 35–40 GB. Decode speed for a single user ≈ memory bandwidth ÷ bytes read per token (for MoE, only active experts are read). Batching many users shares each weight read, which is why servers are efficient and why <b>continuous batching</b> and <b>PagedAttention</b> (vLLM) matter.</p>
<p><b>Speed-ups:</b> quantisation (INT8/FP8/INT4, AWQ, GPTQ, GGUF), speculative decoding (draft model or multi-token prediction heads), prefix/prompt caching (reuse KV for shared system prompts; providers discount cached tokens heavily), FlashAttention, tensor parallelism across GPUs, and disaggregated prefill/decode.</p>
<p><b>API cost</b> = input tokens × input price + output tokens × output price (cached input cheaper). Reasoning models also bill their thinking tokens as output.</p>`,
    code: { title: "Will it fit, and how fast?", py: R`
def model_mem_gb(params_b, bits): return params_b * 1e9 * bits / 8 / 1e9
def kv_gb(layers, kv_heads, head_dim, tokens, bytes_=2): return 2 * layers * kv_heads * head_dim * tokens * bytes_ / 1e9
print("8B  bf16 weights:", model_mem_gb(8, 16), "GB;  4-bit:", model_mem_gb(8, 4), "GB")
print("70B bf16 weights:", model_mem_gb(70, 16), "GB;  4-bit:", model_mem_gb(70, 4), "GB")
# Llama-3-8B-like: 32 layers, 8 KV heads (GQA), head_dim 128
for ctx in (8_192, 128_000):
    print(f"KV cache for one {ctx:,}-token sequence: {kv_gb(32, 8, 128, ctx):.1f} GB")
bw = 3.35e12                                              # H100 HBM3 bytes/s
print("single-user decode upper bound, 8B bf16:", round(bw / (8e9 * 2)), "tokens/s")
` },
    recall: [["Prefill vs decode bottleneck?", "Prefill is compute-bound; decode is memory-bandwidth-bound."], ["KV cache formula?", "2 × layers × kv_heads × head_dim × tokens × bytes."], ["Name three inference speed-ups.", "Quantisation, speculative decoding, prefix caching (also continuous batching, FlashAttention)."]],
    next: ["serving"],
  },
  {
    id: "model-cards", title: "Reading a model card in 2026",
    lead: "Turn a spec sheet into an engineering decision.",
    body: `<p>When a new model drops, check:</p>
<ul><li><b>Total / active parameters</b> (e.g. '1T total, 32B active' = MoE): active sets speed, total sets memory.</li>
<li><b>Context window</b> and, more importantly, measured long-context quality (RULER, MRCR, needle tests).</li>
<li><b>Attention type:</b> GQA, MLA, sparse or hybrid linear layers: tells you KV-cache size and long-context cost.</li>
<li><b>Modalities</b> in and out; <b>reasoning modes</b> (thinking budget, hybrid on/off).</li>
<li><b>Licence</b> (Apache-2.0, MIT, custom community licences with usage limits) and whether weights are open.</li>
<li><b>Benchmarks</b> relevant to you (SWE-bench, Terminal-Bench, τ²-bench, GPQA, AIME, HLE, MMMU) and whether they are self-reported.</li>
<li><b>Price</b> per million input/output tokens, cached-input price, and rate limits.</li>
<li><b>Tool-calling format</b> and structured-output support; recommended sampling settings.</li></ul>
<p>Then run your own eval on 50–200 representative tasks before switching. Public benchmarks rank models; only your eval tells you which is best for your product.</p>
<p>See the <a href="#/frontier">Frontier 2026</a> and <a href="#/china">Chinese models</a> pages for current cards.</p>`,
    recall: [["MoE model memory vs speed?", "Memory scales with total parameters; per-token compute with active parameters."], ["Why not trust a long context number alone?", "Quality often degrades well before the advertised maximum; check long-context benchmarks."], ["What decides a model switch?", "Your own representative eval plus cost and latency."]],
    next: ["frontier-arch-2026"],
  },
  ],
  cheats: [
    ["Classic", "TF-IDF · BM25 · n-grams · BLEU/ROUGE"],
    ["Tokenisation", "byte-level BPE; ~0.75 words/token English; chat templates & special tokens"],
    ["Families", "encoder (BERT) · decoder (GPT) · enc-dec (T5)"],
    ["2026 decoder", "RMSNorm · RoPE · GQA/MLA · SwiGLU or MoE · sometimes hybrid linear/sparse attention"],
    ["Scaling", "C ≈ 6ND · Chinchilla 20 tok/param · over-train for cheap inference"],
    ["Post-training", "SFT → RLHF/DPO → RLVR (GRPO) → agentic RL"],
    ["DPO", "−log σ(β[(log π/π_ref)_w − (log π/π_ref)_l])"],
    ["Memory", "weights = params × bits/8 · KV = 2·L·kv_h·d_h·T·bytes"],
    ["Speed", "prefill compute-bound · decode bandwidth-bound · batching · quantisation · speculative · prefix cache"],
  ],
  projects: [["Tokenizer comparison", "Tokenise the same 1,000 sentences in English, Hindi, Chinese and Python code with three tokenizers; chart tokens per word and estimated API cost."], ["Fine-tune with DPO", "SFT a 0.5–1.5B model on a small instruction set, then DPO on preference pairs with trl; compare outputs."], ["Capacity planner", "Build a calculator that, given a model card and traffic, outputs GPUs needed, latency and monthly cost."]],
  resources: [["Speech and Language Processing (Jurafsky & Martin, free)", "https://web.stanford.edu/~jurafsky/slp3/"], ["Stanford CS336: Language Modeling from Scratch", "https://stanford-cs336.github.io/"], ["Karpathy: Let's build the GPT tokenizer", "https://www.youtube.com/watch?v=zduSFxRajkE"], ["The Smol Training Playbook (Hugging Face)", "https://huggingface.co/spaces/HuggingFaceTB/smol-training-playbook"], ["Sebastian Raschka: Build a Large Language Model (From Scratch)", "https://github.com/rasbt/LLMs-from-scratch"]],
});
})();
