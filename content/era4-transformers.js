/* Era 4: 2017 – 2021 */
(function () {
const R = String.raw;

ATLAS.add({
  id: "transformer", era: "transformers", year: 2017, major: true,
  title: "Attention Is All You Need: the Transformer",
  short: "Eight Google researchers drop recurrence entirely; self-attention + feed-forward layers train in parallel and set a new translation record. Every modern LLM descends from it.",
  tags: ["Transformer", "self-attention", "architecture"],
  summary: "The most important architecture paper of the century so far. Vaswani, Shazeer, Parmar, Uszkoreit, Jones, Gomez, Kaiser and Polosukhin replaced RNNs with <b>self-attention</b>: every token directly attends to every other token in one parallel step. With multi-head attention, positional encodings, residual connections and LayerNorm, the Transformer trained faster and translated better than anything before. GPT, BERT, T5, ViT, Whisper, AlphaFold 2, Stable Diffusion 3, Claude, Gemini, GPT-6, DeepSeek, Qwen and Kimi are all Transformers or close relatives.",
  learn: R`
<h2>Self-attention, step by step</h2>
<p>Input: a sequence of n token vectors X (n × d). Three learned projections create <b>queries</b> Q = XW_Q, <b>keys</b> K = XW_K and <b>values</b> V = XW_V.</p>
<div class="callout"><span class="label">Scaled dot-product attention</span><code>Attention(Q, K, V) = softmax(QKᵀ / √d_k) V</code><br>QKᵀ is an n × n matrix of "how relevant is token j to token i". Softmax turns each row into weights. Multiplying by V mixes information from relevant tokens into each position.</div>
<p>In the sentence "The animal didn't cross the street because <b>it</b> was too tired", the query for "it" matches the key of "animal" strongly, so "it"'s new representation absorbs information about the animal. Try the interactive demo below.</p>
<h2>Multi-head attention</h2>
<p>Instead of one attention with d = 512, use h = 8 heads of d = 64 each, in parallel, with separate projections, then concatenate and project. Different heads learn different relations: syntax (subject→verb), coreference, position (previous token), etc. Cost is the same as one big head.</p>
<h2>The full block</h2>
<ol><li>Token embedding + <b>positional encoding</b> (sinusoids of different frequencies, because attention itself has no notion of order).</li>
<li><b>Multi-head self-attention</b> → add residual → LayerNorm.</li>
<li><b>Position-wise feed-forward network</b> (two linear layers with ReLU, d_ff = 4d) → add residual → LayerNorm.</li>
<li>Repeat N = 6 times in the encoder. The decoder adds <b>masked</b> self-attention (a token cannot see the future) and <b>cross-attention</b> to the encoder output.</li></ol>
<h2>Why it beat RNNs</h2>
<table><thead><tr><th></th><th>RNN</th><th>Self-attention</th></tr></thead><tbody>
<tr><td>Sequential operations per layer</td><td>O(n)</td><td><mark>O(1)</mark>: fully parallel during training</td></tr>
<tr><td>Path length between distant tokens</td><td>O(n)</td><td>O(1)</td></tr>
<tr><td>Compute per layer</td><td>O(n·d²)</td><td>O(n²·d): the quadratic cost later fought by FlashAttention, sparse and linear attention</td></tr>
</tbody></table>
<p>Result: 28.4 BLEU on WMT'14 English–German (+2 over previous best including ensembles), trained in 3.5 days on 8 P100 GPUs, a fraction of earlier costs.</p>
<h2>How the 2017 block became the 2026 block</h2>
<table><thead><tr><th>Component</th><th>2017 original</th><th>Typical 2026 LLM (Llama/Qwen/DeepSeek/Kimi style)</th></tr></thead><tbody>
<tr><td>Overall</td><td>Encoder–decoder</td><td>Decoder-only</td></tr>
<tr><td>Norm</td><td>Post-LayerNorm</td><td>Pre-RMSNorm (+ QK-norm in many)</td></tr>
<tr><td>Positions</td><td>Fixed sinusoidal, added</td><td>RoPE (rotary, applied to Q and K) with long-context scaling (YaRN etc.), sometimes NoPE layers</td></tr>
<tr><td>Attention</td><td>Full multi-head</td><td>GQA, MLA (DeepSeek/Kimi), sparse (DSA), or hybrid with linear attention (Qwen3-Next, MiniMax, Kimi Linear)</td></tr>
<tr><td>FFN</td><td>ReLU MLP</td><td>SwiGLU; often Mixture-of-Experts with 64–384 experts</td></tr>
<tr><td>Context</td><td>~512 tokens</td><td>128K – 1M+ tokens</td></tr>
<tr><td>Size</td><td>65M / 213M params</td><td>7B dense to 1–3T total (MoE)</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Self-attention replaces recurrence.</b> Parallel training over sequence positions unlocked GPU-scale training on enormous corpora.",
    "<b>A universal architecture.</b> The same block works for text, images (ViT), audio (Whisper), proteins (AlphaFold 2), video and actions, letting one model family absorb every modality.",
  ],
  papers: [
    { title: "Attention Is All You Need", authors: "A. Vaswani, N. Shazeer, N. Parmar, J. Uszkoreit, L. Jones, A. Gomez, Ł. Kaiser, I. Polosukhin", venue: "NeurIPS", year: 2017, url: "https://arxiv.org/abs/1706.03762",
      core: ["Scaled dot-product attention and the √d_k scaling", "Multi-head attention", "Sinusoidal positional encoding", "Encoder–decoder stacks with residuals and LayerNorm", "Complexity comparison vs recurrent and convolutional layers", "Label smoothing, warm-up learning-rate schedule"],
      helped: "Created the architecture behind essentially all modern foundation models. All eight authors went on to found or lead major AI efforts (e.g. Cohere, Character.AI, Essential AI, Sakana AI, NEAR)." },
    { title: "The Annotated Transformer", authors: "A. Rush (Harvard NLP), updated 2022", venue: "Blog / notebook", year: 2018, url: "https://nlp.seas.harvard.edu/annotated-transformer/",
      core: ["Line-by-line PyTorch implementation of the paper"],
      helped: "The best companion for reading the paper with code." },
    { title: "Self-Attention with Relative Position Representations", authors: "P. Shaw, J. Uszkoreit, A. Vaswani", venue: "NAACL", year: 2018, url: "https://arxiv.org/abs/1803.02155",
      core: ["Relative instead of absolute positions inside attention"],
      helped: "Led to relative schemes like T5 bias, ALiBi and RoPE." },
  ],
  diagrams: [
    { svg: D.stack([{ t: "Input tokens" }, { t: "Embedding + positional encoding", c: "vio" }, { t: "Multi-head self-attention", s: "Q, K, V from the same sequence", c: "acc" }, { t: "Add & Norm", c: "" }, { t: "Feed-forward (MLP)", s: "applied to each position", c: "alt" }, { t: "Add & Norm" }, { t: "Linear + softmax → next-token probabilities", c: "hi" }], { repeat: [2, 5, "× N"], residual: [[1, 3], [3, 5]], label: "transformer block" }), caption: "A Transformer layer stack (encoder or decoder-only). Dashed curves are residual connections. Repeat the bracketed block N times (6 in 2017; 60–100+ in 2026 LLMs)." },
    { svg: D.flow([{ t: "X (n × d)" }, [{ t: "Q = XW_Q", c: "acc" }, { t: "K = XW_K", c: "acc" }, { t: "V = XW_V", c: "vio" }], { t: "QKᵀ / √d", s: "n × n scores" }, { t: "softmax (+ causal mask)", c: "hi" }, { t: "× V → output", c: "alt" }], { bw: 130 }), caption: "Scaled dot-product attention. Multi-head attention runs h copies with smaller d and concatenates them." },
  ],
  demo: {
    title: "self-attention weights for one sentence",
    html: R`<p class="small">Toy attention using hand-crafted 4-D 'meaning' vectors (not a trained model). Click a word to make it the query; bars show softmax(q·k/√d / T). Raise the temperature T to flatten attention, lower it to sharpen.</p>
<div class="controls"><label>Temperature T <input id="atT" type="range" min="0.1" max="3" step="0.1" value="1"> <span id="atTv">1.0</span></label><label><input type="checkbox" id="atMask"> causal mask (GPT-style: no looking ahead)</label></div>
<div id="atWords" style="display:flex;gap:6px;flex-wrap:wrap;margin:8px 0"></div><div id="atBars"></div>`,
    mount(root) {
      const words = ["The", "animal", "didn't", "cross", "the", "street", "because", "it", "was", "tired"];
      const vec = { The: [0.1, 0, 0, 0.2], animal: [1, 0.2, 0.9, 0], "didn't": [0, 0.6, 0, 0.3], cross: [0.2, 0.9, 0.1, 0], the: [0.1, 0, 0, 0.2], street: [0.6, 0.3, -0.5, 0], because: [0, 0.2, 0, 0.9], it: [0.9, 0.1, 0.8, 0.2], was: [0, 0.4, 0.2, 0.3], tired: [0.5, 0.2, 1, 0] };
      let q = 7;
      const wEl = root.querySelector("#atWords"), bEl = root.querySelector("#atBars");
      function render() {
        const T = +root.querySelector("#atT").value, mask = root.querySelector("#atMask").checked;
        wEl.innerHTML = words.map((w, i) => `<button class="${i === q ? "" : "ghost"}" data-i="${i}">${w}</button>`).join("");
        const qv = vec[words[q]];
        const sc = words.map((w, j) => (mask && j > q ? -Infinity : qv.reduce((s, x, k) => s + x * vec[w][k], 0) / 2 / T));
        const m = Math.max(...sc), ex = sc.map((s) => (s === -Infinity ? 0 : Math.exp(s - m))), Z = ex.reduce((a, b) => a + b, 0);
        bEl.innerHTML = words.map((w, j) => { const p = ex[j] / Z; return `<div style="display:flex;align-items:center;gap:8px;margin:3px 0"><span class="mono" style="width:70px;text-align:right">${w}</span><span style="height:14px;width:${Math.max(2, p * 420)}px;background:var(--series-1);border-radius:0 4px 4px 0"></span><span class="mono small">${p.toFixed(3)}</span></div>`; }).join("");
        wEl.querySelectorAll("button").forEach((b) => (b.onclick = () => { q = +b.dataset.i; render(); }));
        root.querySelector("#atTv").textContent = T.toFixed(1);
      }
      root.querySelector("#atT").oninput = render; root.querySelector("#atMask").onchange = render; render();
    },
  },
  code: [
    { title: "Multi-head causal self-attention from scratch (NumPy)", intro: "Implement it once by hand. Shapes are the whole game: (batch, heads, seq, head_dim).",
      py: R`
import numpy as np

def softmax(x, axis=-1):
    x = x - x.max(axis=axis, keepdims=True)
    e = np.exp(x); return e / e.sum(axis=axis, keepdims=True)

def multi_head_attention(X, Wq, Wk, Wv, Wo, n_heads, causal=True):
    n, d = X.shape
    hd = d // n_heads
    def split(M):  # (n, d) -> (heads, n, hd)
        return M.reshape(n, n_heads, hd).transpose(1, 0, 2)
    Q, K, V = split(X @ Wq), split(X @ Wk), split(X @ Wv)
    scores = Q @ K.transpose(0, 2, 1) / np.sqrt(hd)          # (heads, n, n)
    if causal:
        mask = np.triu(np.ones((n, n), dtype=bool), k=1)      # True above diagonal = future
        scores = np.where(mask, -1e9, scores)
    weights = softmax(scores)                                  # each row sums to 1
    out = weights @ V                                          # (heads, n, hd)
    out = out.transpose(1, 0, 2).reshape(n, d)                 # concat heads
    return out @ Wo, weights

rng = np.random.default_rng(0)
n, d, h = 5, 16, 4
X = rng.normal(size=(n, d))
W = [rng.normal(size=(d, d)) / np.sqrt(d) for _ in range(4)]
out, w = multi_head_attention(X, *W, n_heads=h)
print(out.shape, np.round(w[0], 2))      # head 0: lower-triangular attention matrix
`,
      rs: R`
// Single-head causal attention with plain Vec<f32> matrices (row-major).
fn matmul(a: &[f32], b: &[f32], n: usize, k: usize, m: usize) -> Vec<f32> {
    let mut c = vec![0.0; n * m];
    for i in 0..n { for p in 0..k { let aip = a[i * k + p]; for j in 0..m { c[i * m + j] += aip * b[p * m + j]; } } }
    c
}

fn causal_attention(q: &[f32], k: &[f32], v: &[f32], n: usize, d: usize) -> Vec<f32> {
    let scale = 1.0 / (d as f32).sqrt();
    let mut out = vec![0.0; n * d];
    for i in 0..n {
        // scores for row i against keys 0..=i (causal)
        let scores: Vec<f32> = (0..=i).map(|j| (0..d).map(|t| q[i * d + t] * k[j * d + t]).sum::<f32>() * scale).collect();
        let m = scores.iter().cloned().fold(f32::NEG_INFINITY, f32::max);
        let e: Vec<f32> = scores.iter().map(|s| (s - m).exp()).collect();
        let z: f32 = e.iter().sum();
        for (j, ej) in e.iter().enumerate() {
            let w = ej / z;
            for t in 0..d { out[i * d + t] += w * v[j * d + t]; }
        }
    }
    out
}

fn main() {
    let (n, d) = (4, 8);
    let x: Vec<f32> = (0..n * d).map(|i| ((i * 37 % 17) as f32 - 8.0) / 8.0).collect();
    let w: Vec<f32> = (0..d * d).map(|i| ((i * 13 % 11) as f32 - 5.0) / 10.0).collect();
    let (q, k, v) = (matmul(&x, &w, n, d, d), matmul(&x, &w, n, d, d), x.clone());
    println!("{:?}", &causal_attention(&q, &k, &v, n, d)[..d]);
}
` },
    { title: "A full GPT-style Transformer block in PyTorch (modern variant)", intro: "Pre-RMSNorm, causal attention via PyTorch's fused <code>scaled_dot_product_attention</code> (uses FlashAttention kernels when available), SwiGLU MLP. This is structurally the block inside Llama, Qwen and DeepSeek (minus MoE and MLA).",
      py: R`
import torch, torch.nn as nn, torch.nn.functional as F

class Block(nn.Module):
    def __init__(self, d=512, n_heads=8, ff_mult=8/3):
        super().__init__()
        self.n_heads = n_heads
        self.norm1, self.norm2 = nn.RMSNorm(d), nn.RMSNorm(d)
        self.qkv = nn.Linear(d, 3 * d, bias=False)
        self.proj = nn.Linear(d, d, bias=False)
        hidden = int(d * ff_mult)
        self.w_gate, self.w_up = nn.Linear(d, hidden, bias=False), nn.Linear(d, hidden, bias=False)
        self.w_down = nn.Linear(hidden, d, bias=False)

    def forward(self, x):
        B, T, D = x.shape
        q, k, v = self.qkv(self.norm1(x)).split(D, dim=-1)
        q, k, v = (t.view(B, T, self.n_heads, -1).transpose(1, 2) for t in (q, k, v))
        a = F.scaled_dot_product_attention(q, k, v, is_causal=True)      # fused kernel
        x = x + self.proj(a.transpose(1, 2).reshape(B, T, D))            # residual 1
        h = self.norm2(x)
        x = x + self.w_down(F.silu(self.w_gate(h)) * self.w_up(h))       # SwiGLU, residual 2
        return x

x = torch.randn(2, 16, 512)
print(Block()(x).shape)        # torch.Size([2, 16, 512])
`,
      rs: R`
// The same block exists in Candle's model zoo (candle-transformers): see
// candle_transformers::models::llama for RMSNorm, RoPE, causal attention and SwiGLU in Rust.
// Running a real Llama/Qwen checkpoint in Rust:
//   cargo run --release --example qwen -- --prompt "Explain attention"
// (from the huggingface/candle repository examples)
` },
  ],
  syntax: [
    ["Reshape/transpose", "M.reshape(n, h, hd).transpose(1, 0, 2)", "ndarray: m.into_shape((n,h,hd))?.permuted_axes([1,0,2])", "Candle: <code>t.reshape((b,t,h,hd))?.transpose(1,2)?</code>"],
    ["Upper-triangular mask", "np.triu(np.ones((n,n)), k=1)", "loop j > i", "Candle has <code>Tensor::tril2</code>."],
    ["Generator expression", "(f(t) for t in xs)", "xs.iter().map(f)", "Both are lazy."],
  ],
  scenario: R`<div class="who">Scenario · explaining a model's answer to a compliance team</div>
<p>A bank's LLM summarised a contract and claimed a penalty clause exists. Compliance asks "where did it get that?" Attention weights alone are not a faithful explanation, but you can (1) use retrieval with citations so the model quotes the source span, (2) inspect attention from the generated tokens to the input as a rough heuristic, and (3) use attribution methods (e.g. integrated gradients) or newer interpretability tools (sparse autoencoders, circuit tracing). Understanding Q·K as "which tokens is this token reading from" makes these tools intuitive.</p>`,
  why: [
    ["Why does attention need positional information added?", "<p>Self-attention is permutation-equivariant: shuffle the input tokens and the outputs are shuffled the same way. Without positions, 'dog bites man' equals 'man bites dog'. Positional encodings (or RoPE) inject order.</p>"],
    ["Why multiple heads instead of one big head?", "<p>A single softmax produces one weighted average per position, so it can focus on one kind of relation at a time. Several heads attend to different tokens for different reasons simultaneously, at no extra cost.</p>"],
    ["Why is attention O(n²), and why does that matter?", "<p>Every token scores every other token: n² scores per head per layer. Doubling context quadruples attention compute and (naively) memory. This drives FlashAttention, KV-cache tricks, sparse attention (DeepSeek DSA) and linear-attention hybrids.</p>"],
    ["Why did the decoder-only variant (GPT) win over encoder–decoder for general models?", "<p>One stack with causal attention can do any text-to-text task by framing it as continuation; it is simpler to scale and to cache at inference (KV cache). Encoder–decoders remain strong for translation and speech.</p>"],
    ["Why is the feed-forward block often described as the model's 'memory'?", "<p>Attention moves information between positions; the FFN transforms each position independently and contains about two-thirds of the parameters. Research (Geva et al. 2021) shows FFN layers act like key–value memories storing factual associations, which is why MoE (scaling the FFN) adds knowledge cheaply.</p>"],
  ],
  side: [
    { t: "Linear algebra for attention", d: "Matrix multiplication shapes, softmax Jacobian, why QKᵀ is a similarity matrix. Draw the shapes for each step." },
    { t: "Vision Transformer (ViT, 2020)", d: "Split an image into 16×16 patches, treat them as tokens. With enough data it beats CNNs. <a href='https://arxiv.org/abs/2010.11929' target='_blank'>Paper</a>." },
    { t: "Interpretability", d: "Induction heads (Anthropic, 2022), sparse autoencoders and attribution graphs: understanding what circuits inside Transformers compute." },
  ],
});

ATLAS.add({
  id: "pretraining", era: "transformers", year: 2018, major: true,
  title: "Pre-training revolution: GPT-1, BERT, GPT-2 and tokenizers",
  short: "Train a Transformer on huge unlabeled text first, fine-tune second. OpenAI's GPT predicts the next token; Google's BERT fills in masked words. GPT-2 (2019) writes coherent paragraphs.",
  tags: ["pre-training", "BERT", "GPT", "BPE", "tokenization"],
  summary: "2018 was NLP's 'ImageNet moment'. ELMo, ULMFiT, GPT-1 and BERT all showed the same thing: <mark>pre-train a big language model on raw text, then fine-tune it on your small labelled task</mark>, and you beat task-specific architectures everywhere. BERT topped 11 benchmarks at once. GPT-2 (1.5B parameters, 2019) generated text so fluent that OpenAI staged its release over safety concerns, and showed language models can do tasks zero-shot.",
  learn: R`
<h2>Two pre-training objectives</h2>
<table><thead><tr><th></th><th>GPT (causal LM, decoder-only)</th><th>BERT (masked LM, encoder-only)</th></tr></thead><tbody>
<tr><td>Task</td><td>Predict next token: P(xₜ | x₁…xₜ₋₁)</td><td>Mask 15% of tokens, predict them from both sides</td></tr>
<tr><td>Attention</td><td>Causal (left-to-right)</td><td>Bidirectional</td></tr>
<tr><td>Good at</td><td>Generation; later everything via prompting</td><td>Understanding: classification, NER, retrieval embeddings</td></tr>
<tr><td>Descendants</td><td>GPT-2/3/4/5/6, Llama, Qwen, DeepSeek, Claude, Gemini</td><td>RoBERTa, DeBERTa, ModernBERT (2024), most embedding & reranker models</td></tr>
</tbody></table>
<p>The loss for GPT is plain cross-entropy summed over positions: <code>L = −Σₜ log P(xₜ | x&lt;ₜ)</code>. That single objective, scaled up, is the foundation of every chat model.</p>
<h2>Tokenization: Byte-Pair Encoding</h2>
<p>Models see integers, not text. Word-level vocabularies cannot handle new words; characters make sequences too long. <b>BPE</b> (Sennrich et al. 2016, from a 1994 compression algorithm) starts from characters (or bytes) and repeatedly merges the most frequent adjacent pair into a new token. After ~50K–200K merges, common words are single tokens and rare words split into pieces ("tokenization" → "token" + "ization"). GPT-2 introduced <b>byte-level BPE</b> so any Unicode string is representable. Modern vocabularies: GPT-4o ~200K (o200k_base), Llama 3 128K, Qwen ~152K, DeepSeek-V3 ~129K.</p>
<div class="callout"><span class="label">Why tokenization matters to you</span>Pricing is per token; context limits are in tokens; Chinese, Hindi or code may take 1.5–3× more tokens than English in some tokenizers; many "LLMs can't count letters in strawberry" failures are tokenization artefacts; and the Hugging Face <code>tokenizers</code> library is written in <b>Rust</b> for speed.</div>
<h2>Fine-tuning</h2>
<p>Add a small task head (e.g. a linear classifier on BERT's [CLS] token) and train the whole model for a few epochs with a small learning rate (2e-5). With 1–10K labelled examples, BERT-base beat years of feature engineering.</p>
<h2>GPT-2 and zero-shot behaviour</h2>
<p>Trained on WebText (40 GB of Reddit-linked pages), GPT-2 could summarise when you appended "TL;DR:", translate given "English: … French:", and answer questions, without fine-tuning. The paper's title says it: <i>Language Models are Unsupervised Multitask Learners</i>. This pointed directly to GPT-3's in-context learning.</p>
<h2>T5 (2019): everything is text-to-text</h2>
<p>Google's T5 cast every task (translation, classification, QA) as "input text → output text", and published a huge ablation study of pre-training choices plus the C4 dataset. The 'unified text-to-text' framing is how we use LLMs today.</p>`,
  breakthroughs: [
    "<b>Transfer learning for language.</b> One pre-trained model fine-tunes to many tasks, collapsing NLP's fragmented landscape into one recipe.",
    "<b>Self-supervision at scale.</b> The internet became training data because no labels were needed; this is what let models scale by 1000× in five years.",
  ],
  papers: [
    { title: "Improving Language Understanding by Generative Pre-Training (GPT-1)", authors: "A. Radford, K. Narasimhan, T. Salimans, I. Sutskever", venue: "OpenAI", year: 2018, url: "https://cdn.openai.com/research-covers/language-unsupervised/language_understanding_paper.pdf",
      core: ["12-layer decoder-only Transformer, 117M params", "Pre-training on BooksCorpus", "Task-specific input transformations for fine-tuning"],
      helped: "Established the generative pre-training paradigm that OpenAI scaled into GPT-2/3/4." },
    { title: "BERT: Pre-training of Deep Bidirectional Transformers for Language Understanding", authors: "J. Devlin, M.-W. Chang, K. Lee, K. Toutanova", venue: "NAACL", year: 2018, url: "https://arxiv.org/abs/1810.04805",
      core: ["Masked language modelling", "Next sentence prediction (later shown unnecessary)", "[CLS]/[SEP] tokens and fine-tuning recipes", "SOTA on GLUE, SQuAD and others"],
      helped: "Became the backbone of Google Search (2019) and of most production NLP for years." },
    { title: "Language Models are Unsupervised Multitask Learners (GPT-2)", authors: "A. Radford, J. Wu, R. Child, D. Luan, D. Amodei, I. Sutskever", venue: "OpenAI", year: 2019, url: "https://cdn.openai.com/better-language-models/language_models_are_unsupervised_multitask_learners.pdf",
      core: ["1.5B parameters, WebText dataset", "Byte-level BPE", "Zero-shot task performance via prompting", "Staged release and misuse discussion"],
      helped: "Showed scale brings general abilities; started public debates on release norms." },
    { title: "Neural Machine Translation of Rare Words with Subword Units (BPE)", authors: "R. Sennrich, B. Haddow, A. Birch", venue: "ACL", year: 2016, url: "https://arxiv.org/abs/1508.07909",
      core: ["Byte-pair encoding for open vocabularies", "Subword segmentation for rare words"],
      helped: "The tokenization method of nearly every LLM." },
    { title: "Exploring the Limits of Transfer Learning with a Unified Text-to-Text Transformer (T5)", authors: "C. Raffel, N. Shazeer, A. Roberts, et al.", venue: "JMLR", year: 2019, url: "https://arxiv.org/abs/1910.10683",
      core: ["Text-to-text framing", "C4 corpus", "Systematic study of objectives, architectures, data and scale"],
      helped: "A reference for pre-training design decisions." },
    { title: "Deep contextualized word representations (ELMo)", authors: "M. Peters, M. Neumann, M. Iyyer, et al.", venue: "NAACL", year: 2018, url: "https://arxiv.org/abs/1802.05365",
      core: ["Contextual embeddings from bi-LSTM language models"],
      helped: "Showed contextual pre-trained representations boost every task." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Raw web text", s: "billions of tokens" }, { t: "Tokenizer (BPE)", c: "vio" }, { t: "Pre-train", s: "next-token / masked LM", c: "acc" }, { t: "Base model", c: "hi" }, [{ t: "Fine-tune: classifier" }, { t: "Fine-tune: QA" }, { t: "Prompt: zero-shot", c: "alt" }]]), caption: "The pre-train → fine-tune paradigm. From GPT-2 on, prompting started to replace fine-tuning for many tasks." },
    { svg: D.flow([{ t: "[CLS] the cat [MASK] on the mat", s: "BERT: see both sides" }, { t: "predict 'sat'", c: "acc" }]) + "", caption: "BERT's masked LM." },
  ],
  code: [
    { title: "Byte-pair encoding from scratch", intro: "Train BPE on a tiny corpus, then encode new text. This is exactly how GPT tokenizers are built (plus byte-level handling and regex pre-splitting). The Rust version mirrors what Hugging Face's Rust <code>tokenizers</code> crate does internally.",
      py: R`
from collections import Counter

def train_bpe(text, num_merges):
    tokens = list(text.encode("utf-8"))           # start from raw bytes (0..255)
    merges = {}                                   # (a, b) -> new_id
    for i in range(num_merges):
        pairs = Counter(zip(tokens, tokens[1:]))
        if not pairs: break
        best = max(pairs, key=pairs.get)          # most frequent adjacent pair
        new_id = 256 + i
        merges[best] = new_id
        out, j = [], 0
        while j < len(tokens):                    # replace every occurrence
            if j < len(tokens) - 1 and (tokens[j], tokens[j + 1]) == best:
                out.append(new_id); j += 2
            else:
                out.append(tokens[j]); j += 1
        tokens = out
    return merges

def encode(text, merges):
    tokens = list(text.encode("utf-8"))
    while True:
        pairs = [(merges.get(p, 1e9), k) for k, p in enumerate(zip(tokens, tokens[1:]))]
        if not pairs: break
        rank, k = min(pairs)
        if rank == 1e9: break                     # no more learned merges apply
        tokens = tokens[:k] + [rank] + tokens[k + 2:]
    return tokens

corpus = "low lower lowest newer newest wider widest " * 50
merges = train_bpe(corpus, 30)
print(len(corpus.encode()), "bytes ->", len(encode(corpus, merges)), "tokens")
print(encode("lowest newest", merges))

# Real tokenizers:
import tiktoken
enc = tiktoken.get_encoding("o200k_base")
print(enc.encode("Tokenization is not words!"), len(enc.encode("नमस्ते दुनिया")))
`,
      rs: R`
use std::collections::HashMap;

fn train_bpe(text: &str, num_merges: usize) -> Vec<((u32, u32), u32)> {
    let mut tokens: Vec<u32> = text.bytes().map(|b| b as u32).collect();
    let mut merges = Vec::new();
    for i in 0..num_merges {
        let mut counts: HashMap<(u32, u32), usize> = HashMap::new();
        for w in tokens.windows(2) { *counts.entry((w[0], w[1])).or_insert(0) += 1; }
        let Some((&best, _)) = counts.iter().max_by_key(|(_, &c)| c) else { break };
        let new_id = 256 + i as u32;
        merges.push((best, new_id));
        let mut out = Vec::with_capacity(tokens.len());
        let mut j = 0;
        while j < tokens.len() {
            if j + 1 < tokens.len() && (tokens[j], tokens[j + 1]) == best { out.push(new_id); j += 2; }
            else { out.push(tokens[j]); j += 1; }
        }
        tokens = out;
    }
    merges
}

fn main() {
    let corpus = "low lower lowest newer newest wider widest ".repeat(50);
    let merges = train_bpe(&corpus, 30);
    println!("first merges: {:?}", &merges[..5]);
    // Production: the 'tokenizers' crate (Hugging Face) or 'tiktoken-rs':
    // let tok = tokenizers::Tokenizer::from_pretrained("Qwen/Qwen3-8B", None).unwrap();
}
` },
    { title: "Fine-tune BERT-style model for classification (Hugging Face)", intro: "The 2019 workflow, still the cheapest strong solution for many classification problems.",
      py: R`
from datasets import load_dataset
from transformers import AutoTokenizer, AutoModelForSequenceClassification, TrainingArguments, Trainer

ds = load_dataset("imdb")
name = "answerdotai/ModernBERT-base"            # 2024 modern BERT; or "bert-base-uncased"
tok = AutoTokenizer.from_pretrained(name)
ds = ds.map(lambda b: tok(b["text"], truncation=True, max_length=512), batched=True)
model = AutoModelForSequenceClassification.from_pretrained(name, num_labels=2)
args = TrainingArguments("out", per_device_train_batch_size=16, learning_rate=2e-5, num_train_epochs=1, bf16=True)
Trainer(model=model, args=args, train_dataset=ds["train"].shuffle(seed=0).select(range(5000)),
        eval_dataset=ds["test"].select(range(2000)), tokenizer=tok).train()
`,
      rs: R`
// Run a BERT-family embedding model in Rust with Candle:
//   cargo run --release --example bert -- --prompt "Rust is fast" --model-id sentence-transformers/all-MiniLM-L6-v2
// For production embedding servers, Hugging Face's 'text-embeddings-inference' (TEI) is written in Rust.
` },
  ],
  syntax: [
    ["Counter.most_common", "max(pairs, key=pairs.get)", "counts.iter().max_by_key(|(_, &c)| c)", ""],
    ["Sliding window", "zip(xs, xs[1:])", "xs.windows(2)", "Slices have <code>windows</code> and <code>chunks</code> built in."],
    ["let-else", "if not x: break", "let Some(v) = opt else { break };", "Rust 1.65+: destructure or diverge."],
    ["Bytes of a string", "s.encode('utf-8')", "s.bytes()", "Rust strings are always UTF-8."],
  ],
  scenario: R`<div class="who">Scenario · cost estimate for a multilingual chatbot</div>
<p>Your product serves English and Telugu users. You measure: the same 200-word message is ~260 tokens in English but ~700+ tokens in Telugu with some tokenizers, so Telugu users cost 2–3× more and hit context limits sooner. You compare tokenizers (Qwen, Gemma, GPT-4o/o200k, Llama) on a sample of real messages before choosing a model. Tokenizer efficiency for Indic languages is now a selection criterion, and a reason India-focused models (e.g. Sarvam) train their own tokenizers.</p>`,
  why: [
    ["Why does next-token prediction teach a model so much?", "<p>To predict the next word of arbitrary text well, a model must model grammar, facts, reasoning patterns, style and the intentions of writers. The objective is simple but the optimal solution requires broad knowledge, which is why it scales.</p>"],
    ["Why is BERT better than GPT-1 for classification but GPT won in the long run?", "<p>Bidirectional context gives better representations for understanding a fixed input. But only causal models generate naturally, and generation turned out to subsume understanding: with scale and prompting, a generative model can classify, extract, reason and act.</p>"],
    ["Why use subword tokens instead of characters or whole words?", "<p>Words: huge vocabulary and unknown words. Characters: very long sequences (attention is O(n²)) and less meaning per token. Subwords balance vocabulary size, sequence length and the ability to represent any string.</p>"],
    ["Why do LLMs struggle with tasks like counting letters or reversing words?", "<p>They see tokens like 'straw' + 'berry', not letters. Character-level information is only indirectly learned. Reasoning models compensate by spelling things out in their chain of thought.</p>"],
  ],
  side: [
    { t: "Datasets", d: "BooksCorpus, WebText, C4, The Pile (2020), RefinedWeb, FineWeb (2024), DCLM. Data quality filtering is now as important as architecture." },
    { t: "SentencePiece and Unigram LM tokenizers", d: "Language-agnostic tokenizers (Kudo 2018) used by T5, Llama 1/2, Gemma." },
    { t: "Embedding models and rerankers", d: "Encoder (BERT-like) models remain best for retrieval embeddings and cross-encoder reranking in RAG." },
  ],
});

ATLAS.add({
  id: "gpt3-scaling", era: "transformers", year: 2020, major: true,
  title: "Scaling laws and GPT-3: in-context learning",
  short: "Kaplan et al. find loss falls as a smooth power law in parameters, data and compute; GPT-3 (175B) learns new tasks from a few examples in the prompt.",
  tags: ["scaling laws", "GPT-3", "few-shot", "emergence"],
  summary: "Two OpenAI papers in 2020 changed strategy across the industry. <b>Scaling laws</b> showed language-model loss improves predictably as a power law with model size, data and compute, so you can forecast the payoff of a 10× bigger run before you spend the money. <b>GPT-3</b> then spent the money: 175 billion parameters, 300 billion tokens, ~3×10²³ FLOPs. It could do translation, arithmetic, code and Q&amp;A from a few examples written in the prompt, with no gradient updates: <mark>in-context learning</mark>.",
  learn: R`
<h2>The scaling laws (Kaplan et al., Jan 2020)</h2>
<p>For Transformer language models, test loss L follows <code>L(N) ≈ (N_c / N)^α_N</code> with α_N ≈ 0.076 for non-embedding parameters N, and similar power laws for dataset size D and compute C, over more than six orders of magnitude. Key claims:</p>
<ul><li>Performance depends mainly on scale (N, D, C), only weakly on shape (depth vs width).</li>
<li>Larger models are more <b>sample-efficient</b>: they reach the same loss with fewer tokens.</li>
<li>For a fixed compute budget, Kaplan recommended making models much bigger and training on relatively less data. (Chinchilla corrected this in 2022, see the next era.)</li></ul>
<h2>GPT-3 (May 2020)</h2>
<p>96 layers, d_model 12,288, 96 heads, context 2,048, trained on a filtered mix of Common Crawl, WebText2, Books and Wikipedia. The paper evaluated three settings:</p>
<ul><li><b>Zero-shot</b>: task description only.</li><li><b>One-shot</b>: one example.</li><li><b>Few-shot</b>: 10–100 examples in the prompt.</li></ul>
<p>Few-shot performance grew much faster with model size than zero-shot: bigger models are better <i>in-context learners</i>. GPT-3 could also write news articles humans struggled to distinguish from real ones (~52% accuracy).</p>
<h2>Prompting becomes programming</h2>
<p>GPT-3's API (June 2020) created a new job: prompt engineering. Instead of training a model per task, you write instructions and examples. The model's "program" is the prompt. Products like Copilot (2021, using Codex, a GPT-3 fine-tuned on code) followed.</p>
<h2>Emergent abilities and their debate</h2>
<p>Wei et al. (2022) documented abilities that appear suddenly beyond a scale threshold (multi-step arithmetic, chain-of-thought helpfulness). Schaeffer et al. (2023) argued much 'emergence' is an artefact of all-or-nothing metrics; with smooth metrics, improvement is gradual. Either way, capabilities are hard to predict from small models, which matters for safety evaluations.</p>
<h2>Weaknesses that shaped the next era</h2>
<ul><li>Not instruction-following: it continues text, so you must trick it with formats. → InstructGPT/RLHF (2022).</li>
<li>Hallucinations and no access to fresh knowledge. → RAG.</li>
<li>Expensive to fine-tune. → LoRA (2021).</li>
<li>Undertrained relative to its size. → Chinchilla (2022).</li></ul>`,
  breakthroughs: [
    "<b>Predictable scaling.</b> Smooth power laws turned AI progress into an engineering and investment problem: 'spend 10× compute, get this much better'.",
    "<b>In-context learning.</b> Large models learn tasks from the prompt at inference time, making the prompt a new programming interface.",
  ],
  charts: [
    C.line({ title: "Scaling-law shape: loss vs parameters", sub: "Illustrative curve L(N) = (N_c/N)^0.076 with N_c = 8.8×10¹³ (Kaplan et al. 2020 fit). The x-axis is the parameter count as a power of ten; each step is 10× more parameters.", fmtY: (v) => v.toFixed(2), yLabel: "Test loss (nats/token)", ymin: 1.5,
      series: [{ name: "Predicted loss", points: [6, 7, 8, 9, 10, 11, 12].map((e) => ({ x: e, y: Math.pow(8.8e13 / Math.pow(10, e), 0.076), label: "10^" + e + " params", tag: e === 11 ? "GPT-3 scale" : undefined })) }],
      xstep: 1, fmtX: (e) => "10^" + e }),
  ],
  papers: [
    { title: "Scaling Laws for Neural Language Models", authors: "J. Kaplan, S. McCandlish, T. Henighan, T. Brown, et al.", venue: "arXiv", year: 2020, url: "https://arxiv.org/abs/2001.08361",
      core: ["Power laws in N, D, C", "Weak dependence on architecture shape", "Overfitting relation L(N, D)", "Compute-efficient frontier (later revised)"],
      helped: "Justified billion-dollar training runs and gave labs a planning tool." },
    { title: "Language Models are Few-Shot Learners (GPT-3)", authors: "T. Brown, B. Mann, N. Ryder, M. Subbiah, et al.", venue: "NeurIPS", year: 2020, url: "https://arxiv.org/abs/2005.14165",
      core: ["175B-parameter decoder-only Transformer", "Zero/one/few-shot evaluation on 40+ tasks", "Data contamination analysis", "Societal impact, bias and misuse sections"],
      helped: "Created the LLM API industry and prompt engineering." },
    { title: "Emergent Abilities of Large Language Models", authors: "J. Wei, Y. Tay, R. Bommasani, et al.", venue: "TMLR", year: 2022, url: "https://arxiv.org/abs/2206.07682",
      core: ["Abilities absent in small models, present in large", "Few-shot prompting and augmented prompting thresholds"],
      helped: "Framed the debate about unpredictable capabilities." },
    { title: "Are Emergent Abilities of Large Language Models a Mirage?", authors: "R. Schaeffer, B. Miranda, S. Koyejo", venue: "NeurIPS", year: 2023, url: "https://arxiv.org/abs/2304.15004",
      core: ["Metric choice can create apparent discontinuities", "Smooth metrics show gradual improvement"],
      helped: "Taught the field to be careful about evaluation metrics." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Instruction", s: "'Translate English to French:'" }, { t: "Example 1", s: "sea otter → loutre de mer" }, { t: "Example 2", s: "cheese → fromage" }, { t: "Query", s: "peppermint →", c: "hi" }, { t: "Model completes", s: "menthe poivrée", c: "alt" }], { bw: 140 }), caption: "Few-shot in-context learning: the 'training data' lives in the prompt; no weights change." },
  ],
  code: [
    { title: "Fit your own scaling law", intro: "Train tiny models of several sizes (or use published numbers), fit a power law in log space, and extrapolate. This is how labs plan runs.",
      py: R`
import numpy as np
# (params, final loss) from your small runs
N = np.array([1e6, 3e6, 1e7, 3e7, 1e8])
L = np.array([4.95, 4.55, 4.19, 3.90, 3.62])
# L = a * N^(-alpha)  ->  log L = log a - alpha log N
slope, intercept = np.polyfit(np.log(N), np.log(L), 1)
alpha, a = -slope, np.exp(intercept)
print(f"alpha = {alpha:.3f}")
for n in [1e9, 1e10]:
    print(f"predicted loss at {n:.0e} params: {a * n ** -alpha:.2f}")
`,
      rs: R`
// Least-squares fit of log L = c + m log N in Rust.
fn fit(x: &[f64], y: &[f64]) -> (f64, f64) {
    let n = x.len() as f64;
    let (sx, sy) = (x.iter().sum::<f64>(), y.iter().sum::<f64>());
    let sxy: f64 = x.iter().zip(y).map(|(a, b)| a * b).sum();
    let sxx: f64 = x.iter().map(|a| a * a).sum();
    let m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
    (m, (sy - m * sx) / n)
}

fn main() {
    let n = [1e6, 3e6, 1e7, 3e7, 1e8f64];
    let l = [4.95, 4.55, 4.19, 3.90, 3.62f64];
    let lx: Vec<f64> = n.iter().map(|v| v.ln()).collect();
    let ly: Vec<f64> = l.iter().map(|v| v.ln()).collect();
    let (m, c) = fit(&lx, &ly);
    println!("alpha = {:.3}", -m);
    println!("loss @1e10 = {:.2}", (c + m * 1e10f64.ln()).exp());
}
` },
    { title: "Few-shot prompting via an API", intro: "The same few-shot pattern works with any chat API (OpenAI, Anthropic, Google, DeepSeek, Qwen, Kimi, GLM, MiniMax). Many providers, including Chinese labs, offer OpenAI-compatible endpoints, so the client code is the same and only the base URL and model name change.",
      py: R`
from openai import OpenAI
client = OpenAI()   # or OpenAI(base_url="https://api.deepseek.com", api_key=...)
prompt = """Classify the sentiment as positive, negative or mixed.
Review: The battery lasts forever but the screen scratches easily. -> mixed
Review: Absolutely love it, best purchase this year. -> positive
Review: Stopped working after two days. -> negative
Review: Fast shipping, but the colour is not what was shown. ->"""
r = client.chat.completions.create(model="gpt-4.1-mini", messages=[{"role": "user", "content": prompt}], max_tokens=3)
print(r.choices[0].message.content)
`,
      rs: R`
// Cargo.toml: reqwest = { version = "0.12", features = ["json", "blocking"] }, serde_json = "1"
use serde_json::json;

fn main() -> Result<(), Box<dyn std::error::Error>> {
    let key = std::env::var("OPENAI_API_KEY")?;
    let body = json!({
        "model": "gpt-4.1-mini",
        "messages": [{"role": "user", "content": "Review: Stopped working after two days. Sentiment (one word):"}],
        "max_tokens": 3
    });
    let resp: serde_json::Value = reqwest::blocking::Client::new()
        .post("https://api.openai.com/v1/chat/completions")   // any OpenAI-compatible base URL works
        .bearer_auth(key)
        .json(&body)
        .send()?
        .json()?;
    println!("{}", resp["choices"][0]["message"]["content"]);
    Ok(())
}
` },
  ],
  syntax: [
    ["Env var", "os.environ['KEY']", "std::env::var(\"KEY\")?", ""],
    ["JSON literal", "{\"a\": 1}", "serde_json::json!({\"a\": 1})", ""],
    ["Boxed error", "raise / except Exception", "Result<(), Box<dyn std::error::Error>>", "Lets <code>?</code> propagate any error type."],
  ],
  scenario: R`<div class="who">Scenario · deciding model size for a domain model</div>
<p>Your company has 50B tokens of proprietary legal text and a compute budget. Should you train a 7B model from scratch, continue pre-training an open 8B model, or just use RAG with a frontier API? Use scaling-law thinking: fit loss curves from small pilot runs (100M, 300M, 1B) to predict the gain at 7B; compare against the open model's loss on your held-out legal text. In practice in 2026 the answer is usually "continue pre-training or fine-tune an open model, plus retrieval", because from-scratch training rarely beats open frontier-quality bases.</p>`,
  why: [
    ["Why are power laws useful even if they eventually break?", "<p>Within the measured range they let you predict returns on investment, choose model size for a budget, and detect bugs (a run off the curve is suspicious). They also tell you when you are limited by data rather than parameters.</p>"],
    ["Why can a model learn a task 'in context' without changing weights?", "<p>Pre-training on diverse text includes countless implicit tasks with examples. The model learns a general skill: infer the pattern from preceding text and continue it. Research shows attention layers can implement simple learning algorithms (like gradient descent on a linear model) in their forward pass.</p>"],
    ["Why did larger models get better at few-shot faster than at zero-shot?", "<p>Using examples requires recognising and applying patterns from the prompt, a meta-skill that needs capacity. Bigger models have more capacity to represent the general 'learn from context' algorithm.</p>"],
    ["Why must benchmarks be checked for contamination?", "<p>Web-scale training data may contain the test questions. Then high scores measure memorisation. GPT-3's paper pioneered contamination analysis; it remains a big problem, motivating fresh, private or dynamic benchmarks.</p>"],
  ],
  side: [
    { t: "Codex and GitHub Copilot (2021)", d: "GPT-3 fine-tuned on code (HumanEval benchmark introduced). The start of AI coding tools that by 2026 became autonomous coding agents." },
    { t: "Compute accounting", d: "Training FLOPs ≈ 6 × parameters × tokens. Inference ≈ 2 × parameters per token. Memorise these; you will use them constantly." },
    { t: "Foundation models (Stanford, 2021)", d: "The term coined for large pre-trained models adapted to many tasks; also a survey of their risks." },
  ],
});

ATLAS.add({
  id: "rag", era: "transformers", year: 2020, order: 2, major: true,
  title: "Retrieval-augmented generation (RAG) and vector search",
  short: "Facebook AI combines a dense retriever with a generator so a model looks up documents before answering; it becomes the default architecture for enterprise AI.",
  tags: ["RAG", "retrieval", "vector DB", "embeddings"],
  summary: "A model's knowledge is frozen at training time, hard to update, impossible to cite and prone to hallucination. Lewis et al. (2020) let a sequence-to-sequence model retrieve relevant Wikipedia passages with a dense retriever (DPR) and condition generation on them. Today 'RAG' means any system that <b>retrieves context and puts it in the prompt</b>: the most common pattern in enterprise AI and the foundation of AI search products, and often the first system an AI engineer builds.",
  learn: R`
<h2>The pipeline</h2>
<ol><li><b>Ingest</b>: parse documents (PDF, HTML, tables), clean, and <b>chunk</b> into passages (e.g. 300–800 tokens with overlap, or by headings).</li>
<li><b>Embed</b> each chunk with an embedding model; store vectors + text + metadata in a <b>vector index</b>.</li>
<li><b>Retrieve</b>: embed the user query; find the top-k nearest chunks (cosine/dot product). Combine with keyword <b>BM25</b> (hybrid search).</li>
<li><b>Rerank</b>: a cross-encoder scores (query, chunk) pairs more accurately; keep the best few.</li>
<li><b>Generate</b>: prompt the LLM with instructions + retrieved chunks + question; require citations.</li>
<li><b>Evaluate</b>: retrieval recall@k, answer faithfulness (grounded in context?), answer relevance.</li></ol>
<h2>Dense retrieval (DPR)</h2>
<p>Dense Passage Retrieval (Karpukhin et al. 2020) trained two BERT encoders, one for questions and one for passages, with a contrastive loss using in-batch negatives: the correct passage should have the highest dot product with its question among all passages in the batch. It beat BM25 on open-domain QA by 9–19 points of top-20 accuracy.</p>
<h2>Approximate nearest neighbour (ANN) search</h2>
<p>Exact search over 100M vectors is slow. ANN indexes trade a little recall for huge speed: <b>HNSW</b> (a navigable small-world graph, 2016), <b>IVF</b> (cluster then search a few clusters), and <b>product quantisation</b> (compress vectors). FAISS (Meta, 2017) implements these on CPU/GPU. Vector databases add storage, filtering and updates: pgvector, Qdrant (written in <b>Rust</b>), Milvus, Weaviate, Pinecone, LanceDB (Rust), Elasticsearch/OpenSearch, Chroma.</p>
<h2>Evolution of RAG</h2>
<table><thead><tr><th>Year</th><th>Pattern</th><th>Idea</th></tr></thead><tbody>
<tr><td>2020</td><td>RAG, REALM, FiD</td><td>Retriever + generator, trained jointly or separately</td></tr>
<tr><td>2023</td><td>Naive RAG with LLM APIs</td><td>LangChain/LlamaIndex chunk-embed-retrieve-prompt</td></tr>
<tr><td>2023–24</td><td>Advanced RAG</td><td>Hybrid search, reranking, query rewriting, HyDE, parent-child chunks, contextual retrieval</td></tr>
<tr><td>2024</td><td>GraphRAG</td><td>Build a knowledge graph with an LLM; answer global questions via community summaries</td></tr>
<tr><td>2024–26</td><td>Agentic RAG / deep research</td><td>An agent decides what to search, iterates, reads, and synthesises with citations</td></tr>
<tr><td>2025–26</td><td>Long context + RAG</td><td>1M-token windows let you put whole document sets in context; RAG still wins on cost, freshness and scale</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Separating knowledge from reasoning.</b> Facts live in an updatable index; the model reasons over retrieved text and can cite sources, reducing hallucinations.",
    "<b>Dense, learned retrieval.</b> Contrastively trained embeddings made semantic search practical at scale.",
  ],
  papers: [
    { title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks", authors: "P. Lewis, E. Perez, A. Piktus, et al.", venue: "NeurIPS", year: 2020, url: "https://arxiv.org/abs/2005.11401",
      core: ["DPR retriever + BART generator", "RAG-Sequence vs RAG-Token marginalisation", "Non-parametric memory that can be swapped/updated", "SOTA on open-domain QA"],
      helped: "Named and defined the most widely deployed LLM architecture pattern." },
    { title: "Dense Passage Retrieval for Open-Domain Question Answering", authors: "V. Karpukhin, B. Oğuz, S. Min, et al.", venue: "EMNLP", year: 2020, url: "https://arxiv.org/abs/2004.04906",
      core: ["Dual-encoder retrieval", "In-batch negatives + hard negatives from BM25", "Beats BM25 on several QA datasets"],
      helped: "Made learned dense retrieval the default." },
    { title: "Efficient and robust approximate nearest neighbor search using HNSW graphs", authors: "Y. Malkov, D. Yashunin", venue: "IEEE TPAMI", year: 2016, url: "https://arxiv.org/abs/1603.09320",
      core: ["Hierarchical layers of proximity graphs", "Greedy search from coarse to fine", "Logarithmic scaling"],
      helped: "The index type inside most vector databases." },
    { title: "Billion-scale similarity search with GPUs (FAISS)", authors: "J. Johnson, M. Douze, H. Jégou", venue: "IEEE Trans. Big Data", year: 2017, url: "https://arxiv.org/abs/1702.08734",
      core: ["GPU k-selection", "IVF + product quantisation at billion scale"],
      helped: "The reference library for vector search." },
    { title: "From Local to Global: A Graph RAG Approach to Query-Focused Summarization", authors: "D. Edge, H. Trinh, N. Cheng, et al. (Microsoft)", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2404.16130",
      core: ["LLM-extracted entity graph", "Community detection + hierarchical summaries", "Global sensemaking questions"],
      helped: "Popularised knowledge-graph-enhanced RAG." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Documents" }, { t: "Chunk + embed", c: "vio" }, { t: "Vector index", s: "HNSW / IVF", c: "acc" }, { t: "Top-k + rerank", c: "hi" }, { t: "LLM prompt", s: "context + question" }, { t: "Answer + citations", c: "alt" }], { bw: 118, gap: 22 }), caption: "The RAG pipeline. The query is embedded with the same model and matched against the index at question time." },
  ],
  code: [
    { title: "A complete minimal RAG system", intro: "Embeddings + cosine search + grounded prompt with citations. Swap the in-memory index for Qdrant/pgvector in production.",
      py: R`
import numpy as np
from sentence_transformers import SentenceTransformer
from openai import OpenAI

docs = {
    "policy-12": "Employees may work remotely up to 3 days per week with manager approval.",
    "policy-18": "Laptop replacements are provided every 3 years or on hardware failure.",
    "policy-27": "Travel expenses above $500 require VP approval before booking.",
}
embedder = SentenceTransformer("BAAI/bge-small-en-v1.5")
ids = list(docs)
E = embedder.encode([docs[i] for i in ids], normalize_embeddings=True)   # (N, d)

def retrieve(q, k=2):
    qv = embedder.encode([q], normalize_embeddings=True)[0]
    scores = E @ qv                                    # cosine (vectors are normalised)
    top = np.argsort(-scores)[:k]
    return [(ids[i], docs[ids[i]], float(scores[i])) for i in top]

def answer(q):
    ctx = "\n".join(f"[{i}] {t}" for i, t, _ in retrieve(q))
    prompt = f"""Answer using ONLY the context. Cite sources like [policy-12].
If the answer is not in the context, say you don't know.

Context:
{ctx}

Question: {q}"""
    r = OpenAI().chat.completions.create(model="gpt-4.1-mini", messages=[{"role": "user", "content": prompt}])
    return r.choices[0].message.content

print(answer("Can I book a $900 flight without asking anyone?"))
`,
      rs: R`
// Brute-force top-k vector search with a binary heap: what a vector DB does
// before adding an ANN index. Qdrant and LanceDB are production Rust engines.
use std::collections::BinaryHeap;
use std::cmp::Ordering;

#[derive(PartialEq)]
struct Hit { score: f32, id: usize }
impl Eq for Hit {}
impl PartialOrd for Hit { fn partial_cmp(&self, o: &Self) -> Option<Ordering> { Some(self.cmp(o)) } }
impl Ord for Hit { fn cmp(&self, o: &Self) -> Ordering { o.score.partial_cmp(&self.score).unwrap() } } // min-heap

fn top_k(query: &[f32], vectors: &[Vec<f32>], k: usize) -> Vec<(usize, f32)> {
    let mut heap = BinaryHeap::with_capacity(k + 1);
    for (id, v) in vectors.iter().enumerate() {
        let score: f32 = v.iter().zip(query).map(|(a, b)| a * b).sum();   // vectors pre-normalised
        heap.push(Hit { score, id });
        if heap.len() > k { heap.pop(); }                                 // drop the worst
    }
    let mut out: Vec<(usize, f32)> = heap.into_iter().map(|h| (h.id, h.score)).collect();
    out.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
    out
}

fn main() {
    let vecs = vec![vec![0.6, 0.8], vec![1.0, 0.0], vec![0.0, 1.0], vec![0.8, 0.6]];
    println!("{:?}", top_k(&[0.7071, 0.7071], &vecs, 2));
}
` },
    { title: "Hybrid search: BM25 + vectors with reciprocal rank fusion", intro: "Combining keyword and semantic results is one of the highest-value improvements to a RAG system.",
      py: R`
from rank_bm25 import BM25Okapi
bm25 = BM25Okapi([docs[i].lower().split() for i in ids])

def hybrid(q, k=3, c=60):
    kw = np.argsort(-bm25.get_scores(q.lower().split()))
    qv = embedder.encode([q], normalize_embeddings=True)[0]
    sem = np.argsort(-(E @ qv))
    fused = {}
    for ranking in (kw, sem):
        for rank, idx in enumerate(ranking):
            fused[idx] = fused.get(idx, 0) + 1 / (c + rank + 1)   # reciprocal rank fusion
    return [ids[i] for i in sorted(fused, key=fused.get, reverse=True)[:k]]
`,
      rs: R`
fn rrf(rankings: &[Vec<usize>], c: f64) -> Vec<usize> {
    let mut score = std::collections::HashMap::new();
    for r in rankings {
        for (rank, &id) in r.iter().enumerate() {
            *score.entry(id).or_insert(0.0) += 1.0 / (c + rank as f64 + 1.0);
        }
    }
    let mut ids: Vec<usize> = score.keys().copied().collect();
    ids.sort_by(|a, b| score[b].partial_cmp(&score[a]).unwrap());
    ids
}
fn main() { println!("{:?}", rrf(&[vec![2, 0, 1], vec![0, 1, 2]], 60.0)); }
` },
  ],
  syntax: [
    ["Custom ordering", "sorted(key=…)", "impl Ord for Hit { … }", "To use a struct in BinaryHeap you implement ordering traits."],
    ["Multiline f-string", "f\"\"\"…{x}…\"\"\"", "format!(r#\"…{x}…\"#)", "Raw strings avoid escaping quotes."],
  ],
  scenario: R`<div class="who">Scenario · HR policy assistant that must never invent rules</div>
<p>You ship the minimal system above; users report it misses answers. Debugging RAG is mostly debugging retrieval: (1) build a test set of 100 real questions with the correct source chunk; (2) measure recall@5: it is 62%; (3) fix chunking (policies were split mid-sentence), add BM25 hybrid for exact terms like "$500", add a reranker: recall@5 rises to 93%; (4) only then tune the prompt for faithfulness and "I don't know". Logging every query, retrieved chunk and answer is what lets you improve it continuously.</p>`,
  why: [
    ["Why not simply fine-tune the model on your documents instead of RAG?", "<p>Fine-tuning teaches style and patterns well but is unreliable for injecting specific facts, cannot cite sources, needs retraining for every update and cannot enforce per-user access control. RAG updates instantly, cites, and filters by permissions. Many systems combine both.</p>"],
    ["Why do RAG systems still hallucinate?", "<p>Retrieval may return irrelevant or partial context; the model may blend in prior knowledge; or the question needs synthesis across chunks. Mitigations: better retrieval, instructions to abstain, citation checking, and evaluation of faithfulness.</p>"],
    ["Why use hybrid (keyword + vector) search?", "<p>Embeddings capture meaning but blur exact tokens (IDs, error codes, names, numbers). BM25 nails exact terms but misses paraphrases. Fusion gets both.</p>"],
    ["Why does chunk size matter so much?", "<p>Too small: chunks lack context and the answer spans several. Too big: embeddings average many topics and match poorly, and you waste context. Structure-aware chunking and adding document context to each chunk ('contextual retrieval') help.</p>"],
    ["Why does RAG still matter when models have 1M-token context windows?", "<p>Putting everything in context costs tokens and latency every request, attention quality degrades on very long inputs, corporate corpora are far bigger than 1M tokens, and permissions require filtering. Retrieval picks what matters; long context lets you include more of it.</p>"],
  ],
  side: [
    { t: "Information retrieval classics", d: "TF-IDF, BM25 (1994), inverted indexes, precision/recall/nDCG/MRR. Lucene/Elasticsearch, and Tantivy (Lucene-like, in Rust)." },
    { t: "Document parsing", d: "PDF tables and layouts are the hidden hard part. Tools: unstructured, Docling, Marker; vision-language models that read page images directly (ColPali, 2024)." },
    { t: "RAG evaluation", d: "RAGAS, TruLens, LLM-as-judge for faithfulness; always keep a human-labelled golden set." },
  ],
});

ATLAS.add({
  id: "clip-diffusion", era: "transformers", year: 2021, date: "2020 – 2022", major: true,
  title: "CLIP and diffusion models: images meet language",
  short: "DDPM shows denoising generates stunning images; CLIP learns a shared image–text space from 400M pairs; together they power DALL·E 2, Stable Diffusion and Midjourney.",
  tags: ["diffusion", "CLIP", "multimodal", "image generation"],
  summary: "Two ideas made 2022 the year of AI art. <b>Diffusion models</b> (Ho et al. 2020) learn to reverse a gradual noising process: start from pure noise and denoise step by step into an image. <b>CLIP</b> (Radford et al. 2021) trained image and text encoders so matching captions and images land close together. Text-conditioned latent diffusion (Stable Diffusion, open-sourced August 2022) put high-quality image generation on consumer GPUs, and the same machinery now generates video (Sora, Veo, Kling, Hailuo), audio and 3-D.",
  learn: R`
<h2>Diffusion: generation as denoising</h2>
<p><b>Forward process</b> (fixed): add a little Gaussian noise over T steps until the image is pure noise. In closed form: <code>xₜ = √ᾱₜ · x₀ + √(1−ᾱₜ) · ε</code>, ε ~ N(0, I).</p>
<p><b>Reverse process</b> (learned): a network ε_θ(xₜ, t) predicts the noise in xₜ. Training is a simple regression: pick random t, noise an image, and minimise <code>‖ε − ε_θ(xₜ, t)‖²</code>. Sampling starts from noise and repeatedly removes the predicted noise.</p>
<p>Why it works so well: the loss is stable (no adversarial game), the model covers the whole distribution (no mode collapse), and each step only needs a small correction. The original DDPM needed ~1000 steps; DDIM (2020), DPM-Solver, consistency models (2023), flow matching (2022–23, used by Stable Diffusion 3 and Flux) and distillation reduced that to 1–30 steps.</p>
<h2>Classifier-free guidance</h2>
<p>Train the model both with and without the text condition (drop the caption 10% of the time). At sampling, push away from the unconditional prediction: <code>ε̂ = ε(x, ∅) + w · (ε(x, text) − ε(x, ∅))</code> with w ≈ 3–8. Higher w = closer adherence to the prompt, less diversity.</p>
<h2>Latent diffusion (Stable Diffusion)</h2>
<p>Running diffusion on 512×512×3 pixels is expensive. Rombach et al. first compress images with a VAE to a 64×64×4 latent, run diffusion there, and decode at the end: ~50× cheaper. Text conditions via <b>cross-attention</b> from a text encoder (CLIP or T5) into a U-Net; newer models (SD3, Flux, video models) use Diffusion Transformers (DiT, 2022).</p>
<h2>CLIP: contrastive language–image pre-training</h2>
<p>400M (image, caption) pairs from the web. An image encoder (ViT/ResNet) and text encoder (Transformer) map into a shared space. For a batch of N pairs, the N×N similarity matrix should be high on the diagonal: a symmetric cross-entropy (InfoNCE) loss. Results: <mark>zero-shot classification</mark> ("a photo of a {label}") matching a supervised ResNet-50 on ImageNet without seeing ImageNet labels, and a text–image embedding used for search, filtering datasets, and guiding generation.</p>
<h2>From CLIP to vision-language models</h2>
<p>Flamingo (2022), BLIP-2 (2023) and LLaVA (2023) connected vision encoders to LLMs; GPT-4V (2023), Gemini (2023, natively multimodal) and later Qwen-VL, Kimi-VL, GLM-4.5V and others made image understanding standard. In 2025–26 most frontier models are natively multimodal (Qwen3.5, Kimi K2.5, Qwen4-Max, MiniMax M4).</p>`,
  breakthroughs: [
    "<b>Denoising as generation.</b> A simple regression loss produces state-of-the-art images, video and audio; the same principle is being explored for text (diffusion LLMs like LLaDA, Mercury, Gemini Diffusion).",
    "<b>Contrastive multimodal alignment.</b> CLIP's shared embedding space made 'search images with words' and zero-shot vision possible.",
  ],
  papers: [
    { title: "Denoising Diffusion Probabilistic Models", authors: "J. Ho, A. Jain, P. Abbeel", venue: "NeurIPS", year: 2020, url: "https://arxiv.org/abs/2006.11239",
      core: ["Forward noising Markov chain", "Simplified noise-prediction objective", "Connection to score matching / Langevin dynamics", "High-quality CIFAR-10 and LSUN samples"],
      helped: "Started the diffusion era that overtook GANs." },
    { title: "Learning Transferable Visual Models From Natural Language Supervision (CLIP)", authors: "A. Radford, J. W. Kim, C. Hallacy, et al.", venue: "ICML", year: 2021, url: "https://arxiv.org/abs/2103.00020",
      core: ["Contrastive image–text pre-training on 400M pairs", "Zero-shot transfer via prompts", "Robustness to distribution shift"],
      helped: "Foundation of text-to-image systems, multimodal search and VLM vision encoders." },
    { title: "High-Resolution Image Synthesis with Latent Diffusion Models (Stable Diffusion)", authors: "R. Rombach, A. Blattmann, D. Lorenz, P. Esser, B. Ommer", venue: "CVPR", year: 2022, url: "https://arxiv.org/abs/2112.10752",
      core: ["Diffusion in a VAE latent space", "Cross-attention conditioning", "Large compute savings vs pixel diffusion"],
      helped: "Enabled open-source image generation on consumer hardware." },
    { title: "Classifier-Free Diffusion Guidance", authors: "J. Ho, T. Salimans", venue: "NeurIPS workshop", year: 2022, url: "https://arxiv.org/abs/2207.12598",
      core: ["Joint conditional/unconditional training", "Guidance weight trades fidelity for diversity"],
      helped: "Standard sampling technique in all text-to-image models." },
    { title: "Scalable Diffusion Models with Transformers (DiT)", authors: "W. Peebles, S. Xie", venue: "ICCV", year: 2023, url: "https://arxiv.org/abs/2212.09748",
      core: ["Transformer backbone on latent patches", "Scaling behaviour with Gflops"],
      helped: "Architecture behind Sora-style video models and SD3/Flux." },
    { title: "An Image is Worth 16x16 Words (ViT)", authors: "A. Dosovitskiy, L. Beyer, et al.", venue: "ICLR", year: 2021, url: "https://arxiv.org/abs/2010.11929",
      core: ["Image patches as tokens", "Pure Transformer for vision"],
      helped: "Unified vision and language architectures." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "x₀ image" }, { t: "x₁" }, { t: "…" }, { t: "x_T noise", c: "hi" }], { loop: "learned reverse: denoise step by step with ε_θ(xₜ, t, text)" }), caption: "Diffusion: the forward process adds noise (left to right); the network learns the reverse (dashed arrow)." },
    { svg: D.flow([[{ t: "Image encoder", s: "ViT", c: "acc" }, { t: "Text encoder", s: "Transformer", c: "vio" }], [{ t: "image embeddings Iᵢ" }, { t: "text embeddings Tⱼ" }], { t: "N×N similarities Iᵢ·Tⱼ", c: "hi" }, { t: "maximise diagonal", s: "symmetric InfoNCE", c: "alt" }]), caption: "CLIP's contrastive training: matching (image, caption) pairs on the diagonal should score highest." },
  ],
  code: [
    { title: "DDPM training step and sampler (core logic)", intro: "The entire algorithm, minus the U-Net. Plug in any network that takes (x_t, t).",
      py: R`
import torch, torch.nn.functional as F
T = 1000
betas = torch.linspace(1e-4, 0.02, T)
alphas = 1 - betas
abar = torch.cumprod(alphas, 0)

def train_step(model, x0, opt):
    t = torch.randint(0, T, (x0.shape[0],))
    eps = torch.randn_like(x0)
    a = abar[t].view(-1, 1, 1, 1)
    xt = a.sqrt() * x0 + (1 - a).sqrt() * eps        # jump straight to step t
    loss = F.mse_loss(model(xt, t), eps)             # predict the noise
    opt.zero_grad(); loss.backward(); opt.step()
    return loss.item()

@torch.no_grad()
def sample(model, shape):
    x = torch.randn(shape)
    for t in reversed(range(T)):
        tt = torch.full((shape[0],), t)
        eps = model(x, tt)
        mean = (x - betas[t] / (1 - abar[t]).sqrt() * eps) / alphas[t].sqrt()
        x = mean + (betas[t].sqrt() * torch.randn_like(x) if t > 0 else 0)
    return x

# Using a real pipeline:
# from diffusers import DiffusionPipeline
# pipe = DiffusionPipeline.from_pretrained("black-forest-labs/FLUX.1-schnell").to("cuda")
# pipe("a watercolor of Hyderabad's Charminar at dawn", num_inference_steps=4).images[0].save("out.png")
`,
      rs: R`
// CLIP-style zero-shot classification: pick the label whose text embedding is
// closest to the image embedding. Embeddings would come from a CLIP model
// (Candle has candle_transformers::models::clip).
fn zero_shot(image_emb: &[f32], label_embs: &[(&str, Vec<f32>)], temperature: f32) -> Vec<(String, f32)> {
    let logits: Vec<f32> = label_embs.iter().map(|(_, t)| t.iter().zip(image_emb).map(|(a, b)| a * b).sum::<f32>() / temperature).collect();
    let m = logits.iter().cloned().fold(f32::MIN, f32::max);
    let e: Vec<f32> = logits.iter().map(|l| (l - m).exp()).collect();
    let z: f32 = e.iter().sum();
    label_embs.iter().zip(e).map(|((n, _), p)| (n.to_string(), p / z)).collect()
}

fn main() {
    let img = [0.8, 0.6];
    let labels = vec![("a photo of a cat", vec![0.78, 0.62]), ("a photo of a car", vec![-0.2, 0.98])];
    println!("{:?}", zero_shot(&img, &labels, 0.01));
}
` },
  ],
  syntax: [
    ["No-grad context", "with torch.no_grad():", "(inference code has no autograd by default in Candle)", "Burn: use a backend without <code>Autodiff</code>."],
    ["Cumulative product", "torch.cumprod(a, 0)", "a.iter().scan(1.0, |acc, x| { *acc *= x; Some(*acc) })", ""],
  ],
  scenario: R`<div class="who">Scenario · product-image pipeline for an online store</div>
<p>A retailer wants lifestyle photos for 10,000 products. You fine-tune an open diffusion model with LoRA on the brand's style, use the product photo as a conditioning image (ControlNet/IP-Adapter or an image-editing model) so the product itself is not hallucinated, generate several candidates, filter them with a CLIP/VLM-based scorer for brand safety and fidelity, and send the top ones for human approval. Diffusion for generation, CLIP for judging, humans for the final call.</p>`,
  why: [
    ["Why predict the noise instead of the clean image directly?", "<p>Predicting ε gives a well-scaled target at every noise level and corresponds to learning the score (gradient of log density). Empirically it trains better; other parametrisations (v-prediction, flow velocity) are also used.</p>"],
    ["Why run diffusion in a latent space?", "<p>Most pixel detail is perceptually redundant. A VAE compresses images ~48× while keeping perceptual quality, so the expensive iterative denoising runs on far smaller tensors.</p>"],
    ["Why did CLIP generalise better than ImageNet-trained models under distribution shift?", "<p>It learned from 400M diverse web images with natural-language supervision covering many concepts and styles, instead of 1.2M curated photos with 1,000 fixed labels.</p>"],
    ["Why does classifier-free guidance improve prompt adherence?", "<p>The difference between conditional and unconditional predictions isolates the direction that makes the image match the text. Amplifying it (w > 1) exaggerates text-relevant features at the cost of diversity.</p>"],
  ],
  side: [
    { t: "Video generation", d: "Sora (2024), Veo 2/3 (Google), Kling (Kuaishou), Hailuo (MiniMax), Wan (Alibaba, open), Seedance (ByteDance): diffusion transformers over spacetime patches." },
    { t: "Contrastive learning theory", d: "InfoNCE, temperature, hard negatives, batch size effects. The same maths trains sentence embedders." },
  ],
});

ATLAS.add({
  id: "lora", era: "transformers", year: 2021, order: 2,
  title: "LoRA and parameter-efficient fine-tuning",
  short: "Microsoft's low-rank adaptation fine-tunes huge models by training tiny matrices: 10,000× fewer trainable parameters, same quality.",
  tags: ["LoRA", "PEFT", "fine-tuning"],
  summary: "Full fine-tuning of GPT-3 means storing a separate 175B-parameter copy per task. Hu et al. hypothesised the weight <i>change</i> needed for a task has low intrinsic rank. LoRA freezes W and learns <code>ΔW = B·A</code> where B is d×r and A is r×k with r as small as 4–64. <mark>LoRA (and QLoRA in 2023) democratised fine-tuning</mark>: you can adapt a 70B model on one GPU, swap adapters per customer, and serve many adapters on one base model.",
  learn: R`
<h2>The maths</h2>
<p>For a frozen weight W₀ ∈ ℝ^{d×k}, LoRA computes <code>h = W₀x + (α/r)·B A x</code>. A is initialised randomly, B to zero, so training starts exactly at the pre-trained model. Only A and B are trained: <code>r(d + k)</code> parameters instead of <code>d·k</code>. For d = k = 4096 and r = 16: 131K vs 16.8M parameters per matrix (128× fewer).</p>
<p>After training you can <b>merge</b>: W = W₀ + (α/r)BA, so inference has zero extra latency. Or keep adapters separate and hot-swap them.</p>
<h2>Where to apply it</h2>
<p>The paper adapted only attention Q and V projections; modern practice applies LoRA to all linear layers (Q, K, V, O, gate, up, down) for best quality. Typical settings: r = 16–64, α = 2r, learning rate 1e-4 to 2e-4.</p>
<h2>The PEFT family</h2>
<table><thead><tr><th>Method</th><th>Year</th><th>Idea</th></tr></thead><tbody>
<tr><td>Adapters</td><td>2019</td><td>Small bottleneck MLPs inserted between layers</td></tr>
<tr><td>Prefix / prompt tuning</td><td>2021</td><td>Learn virtual tokens prepended to the input</td></tr>
<tr><td><b>LoRA</b></td><td>2021</td><td>Low-rank weight updates, mergeable</td></tr>
<tr><td>QLoRA</td><td>2023</td><td>LoRA on a 4-bit (NF4) quantised frozen base; fine-tune 65B on one 48 GB GPU</td></tr>
<tr><td>DoRA</td><td>2024</td><td>Decompose into magnitude and direction; LoRA on direction</td></tr>
<tr><td>LoRA for RL</td><td>2025</td><td>Studies (e.g. Thinking Machines 'LoRA Without Regret') show LoRA matches full fine-tuning for RL and many post-training settings</td></tr>
</tbody></table>
<h2>When to fine-tune at all (2026 view)</h2>
<p>Try in this order: better prompting → few-shot examples → RAG → fine-tuning. Fine-tune when you need a consistent format/style, a narrow skill at lower cost (distil a big model into a small one), lower latency, on-premise deployment, or behaviour that prompts cannot reliably produce. Fine-tuning is poor at adding fresh facts.</p>`,
  breakthroughs: [
    "<b>Low-rank updates suffice.</b> Task adaptation lives in a tiny subspace, so adapting giant models became cheap, storable and swappable.",
    "<b>Democratised customisation.</b> LoRA + open weights created the community fine-tuning ecosystem (Hugging Face, Unsloth, Axolotl, LLaMA-Factory).",
  ],
  papers: [
    { title: "LoRA: Low-Rank Adaptation of Large Language Models", authors: "E. Hu, Y. Shen, P. Wallis, Z. Allen-Zhu, Y. Li, S. Wang, L. Wang, W. Chen", venue: "ICLR 2022", year: 2021, url: "https://arxiv.org/abs/2106.09685",
      core: ["Low intrinsic rank hypothesis for weight updates", "BA factorisation with B initialised to zero", "No inference latency after merging", "Matches full fine-tuning on GPT-3 175B with 10,000× fewer trainable params"],
      helped: "The default fine-tuning method for LLMs and diffusion models." },
    { title: "QLoRA: Efficient Finetuning of Quantized LLMs", authors: "T. Dettmers, A. Pagnoni, A. Holtzman, L. Zettlemoyer", venue: "NeurIPS", year: 2023, url: "https://arxiv.org/abs/2305.14314",
      core: ["4-bit NormalFloat (NF4) data type", "Double quantisation", "Paged optimizers to avoid OOM", "Guanaco models"],
      helped: "Made fine-tuning 30–70B models possible on a single GPU." },
    { title: "Parameter-Efficient Transfer Learning for NLP (Adapters)", authors: "N. Houlsby, A. Giurgiu, S. Jastrzebski, et al.", venue: "ICML", year: 2019, url: "https://arxiv.org/abs/1902.00751",
      core: ["Bottleneck adapter layers", "Near full-fine-tuning quality with ~3% parameters"],
      helped: "Started PEFT research." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "x" }, [{ t: "W₀ (frozen)", s: "d × k", c: "" }, { t: "A (trainable)", s: "r × k", c: "acc" }], [{ t: "W₀x" }, { t: "B (trainable)", s: "d × r, init 0", c: "acc" }], { t: "h = W₀x + (α/r)BAx", c: "hi" }]), caption: "LoRA: a frozen weight plus a trainable low-rank bypass. Merge after training for zero overhead." },
  ],
  code: [
    { title: "A LoRA linear layer from scratch + the PEFT library", intro: "Write the layer to understand it, then use Hugging Face PEFT/TRL or Unsloth in practice.",
      py: R`
import torch, torch.nn as nn, math

class LoRALinear(nn.Module):
    def __init__(self, base: nn.Linear, r=16, alpha=32):
        super().__init__()
        self.base = base
        for p in self.base.parameters():
            p.requires_grad = False                         # freeze original weights
        self.A = nn.Parameter(torch.empty(r, base.in_features))
        self.B = nn.Parameter(torch.zeros(base.out_features, r))   # zero init -> starts as base model
        nn.init.kaiming_uniform_(self.A, a=math.sqrt(5))
        self.scale = alpha / r
    def forward(self, x):
        return self.base(x) + (x @ self.A.T @ self.B.T) * self.scale
    def merge(self):
        self.base.weight.data += self.scale * (self.B @ self.A)

layer = LoRALinear(nn.Linear(4096, 4096))
print(sum(p.numel() for p in layer.parameters() if p.requires_grad), "trainable vs", 4096 * 4096)

# Real-world: LoRA SFT of an open model with TRL
from peft import LoraConfig
from trl import SFTTrainer, SFTConfig
from datasets import load_dataset
cfg = LoraConfig(r=16, lora_alpha=32, target_modules="all-linear", task_type="CAUSAL_LM")
trainer = SFTTrainer(model="Qwen/Qwen3-4B", train_dataset=load_dataset("trl-lib/Capybara", split="train"),
                     peft_config=cfg, args=SFTConfig(output_dir="qwen-lora", per_device_train_batch_size=2, learning_rate=2e-4))
# trainer.train()
`,
      rs: R`
/// Merge a LoRA adapter into a base weight matrix (row-major d x k): W += scale * B(d x r) * A(r x k).
/// This is what tools do before exporting a merged model (e.g. to GGUF for llama.cpp).
fn merge_lora(w: &mut [f32], a: &[f32], b: &[f32], d: usize, k: usize, r: usize, scale: f32) {
    for i in 0..d {
        for j in 0..k {
            let mut acc = 0.0;
            for t in 0..r { acc += b[i * r + t] * a[t * k + j]; }
            w[i * k + j] += scale * acc;
        }
    }
}

fn main() {
    let (d, k, r) = (4, 4, 1);
    let mut w = vec![0.0f32; d * k];
    let a = vec![1.0, 0.0, 0.0, 1.0];       // r x k
    let b = vec![0.5, 0.0, 0.0, -0.5];      // d x r
    merge_lora(&mut w, &a, &b, d, k, r, 2.0);
    println!("{:?}", w);
}
` },
  ],
  syntax: [
    ["Freeze params", "p.requires_grad = False", "Burn: module.no_grad() / Candle: don't include in VarMap", ""],
    ["Matrix transpose", "A.T", "a.t()? (Candle)", ""],
  ],
  scenario: R`<div class="who">Scenario · one base model, 40 customers</div>
<p>A SaaS company serves 40 enterprise customers, each wanting a model tuned to their tone and ticket categories. Instead of 40 full models (40 × 16 GB), you train 40 LoRA adapters (~50 MB each) on an 8B open model and serve them with vLLM's multi-LoRA support, loading the right adapter per request. Cost drops by an order of magnitude, and adding customer #41 is a one-hour training job.</p>`,
  why: [
    ["Why initialise B to zero?", "<p>So BA = 0 at the start and the model behaves exactly like the pre-trained one. Training then moves smoothly away from a known-good point instead of starting with random perturbations that could damage it.</p>"],
    ["Why does a low-rank update work at all?", "<p>Pre-trained models already contain most needed features; a task mostly needs to re-weight or combine them along a few directions. Empirically the useful update has a low 'intrinsic dimension'.</p>"],
    ["Why is fine-tuning a poor way to add new factual knowledge?", "<p>Models learn new facts slowly and unreliably from a few examples, may hallucinate more after being trained on unfamiliar facts (Gekhman et al. 2024), and cannot cite or update them easily. Retrieval is better for facts; fine-tuning for behaviour.</p>"],
  ],
  side: [
    { t: "Model merging", d: "Combine fine-tuned models by weight averaging (model soups, TIES, DARE); popular in open-model communities." },
    { t: "Distillation", d: "Train a small model on a big model's outputs (Hinton 2015). DeepSeek-R1 distilled reasoning into Qwen and Llama models (2025)." },
  ],
});
})();
