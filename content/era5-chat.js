/* Era 5: 2022 – 2023 */
(function () {
const R = String.raw;

ATLAS.add({
  id: "chinchilla-flash", era: "chat", year: 2022, order: 0,
  title: "Chinchilla and FlashAttention: training efficiently",
  short: "DeepMind shows models were undertrained (use ~20 tokens per parameter); Tri Dao's FlashAttention makes attention IO-aware, faster and memory-light.",
  tags: ["scaling", "compute-optimal", "FlashAttention", "GPU kernels"],
  summary: "Two 2022 papers rewired how LLMs are built. <b>Chinchilla</b> (Hoffmann et al.) re-ran scaling experiments and found that for a fixed compute budget, parameters and training tokens should grow <i>equally</i>: about <mark>20 tokens per parameter</mark>. A 70B Chinchilla trained on 1.4T tokens beat the 280B Gopher. <b>FlashAttention</b> (Dao et al.) computed exact attention without materialising the n×n matrix in slow GPU memory, giving 2–4× speed-ups and linear memory, enabling long contexts. Both are about one theme: <b>use compute wisely</b>.",
  learn: R`
<h2>Compute-optimal scaling</h2>
<p>Training compute C ≈ 6·N·D (N parameters, D tokens). Chinchilla fitted <code>L(N, D) = E + A/N^α + B/D^β</code> and solved for the N, D minimising loss for a given C. Result: N_opt ∝ C^0.5 and D_opt ∝ C^0.5. GPT-3 (175B params, 300B tokens: 1.7 tokens/param) was heavily undertrained.</p>
<h2>But inference changes the answer</h2>
<p>Chinchilla-optimal minimises <i>training</i> cost. If a model will serve billions of requests, a smaller model trained on far more tokens is cheaper overall. Llama 3 8B was trained on 15T tokens (~1,900 tokens/param); Qwen3 models on ~36T tokens. <mark>Modern practice: 'over-train' small models</mark>, because inference cost dominates over a model's lifetime.</p>
<h2>FlashAttention: the GPU memory hierarchy</h2>
<p>A GPU has small, very fast on-chip SRAM (~20 MB across SMs) and large but slower HBM (80–288 GB). Standard attention writes the n×n score matrix to HBM, reads it back for softmax, writes again, reads again for ×V. For long sequences this <b>memory traffic</b>, not FLOPs, is the bottleneck.</p>
<p>FlashAttention <b>tiles</b> Q, K, V into blocks that fit in SRAM and uses the <b>online softmax</b> trick: keep a running max and running sum so softmax can be computed block by block, rescaling previous partial results when a new max appears. The full matrix never exists in HBM. In the backward pass it <b>recomputes</b> attention blocks instead of storing them. Exact same output, far less memory traffic.</p>
<table><thead><tr><th>Version</th><th>Year</th><th>Key improvement</th></tr></thead><tbody>
<tr><td>FlashAttention</td><td>2022</td><td>Tiling + online softmax + recomputation</td></tr>
<tr><td>FlashAttention-2</td><td>2023</td><td>Better parallelism over sequence, fewer non-matmul ops (~2× faster)</td></tr>
<tr><td>FlashAttention-3</td><td>2024</td><td>Hopper (H100) features: asynchrony, warp specialisation, FP8</td></tr>
<tr><td>FlashAttention-4 / FlashMLA / vendor kernels</td><td>2025–26</td><td>Blackwell support; DeepSeek open-sourced FlashMLA for its MLA attention (2025)</td></tr>
</tbody></table>
<h2>The broader efficiency toolkit of this era</h2>
<ul><li><b>Mixed precision (BF16)</b> as default; FP8 training later.</li>
<li><b>Parallelism</b>: data parallel (DDP), ZeRO/FSDP sharding of optimizer states, tensor parallel (Megatron-LM), pipeline parallel, sequence/context parallel, expert parallel for MoE.</li>
<li><b>Activation checkpointing</b>: trade compute for memory.</li>
<li><b>Better data</b>: deduplication, quality filtering; data quality beat parameter count (e.g. Microsoft's Phi models, 2023).</li></ul>`,
  breakthroughs: [
    "<b>Tokens matter as much as parameters.</b> Chinchilla redirected the industry from 'bigger models' to 'more and better data', and later to over-training small models for cheap inference.",
    "<b>IO-aware algorithms.</b> FlashAttention showed that exact algorithms redesigned around the memory hierarchy can beat approximations, now a standard way of thinking about GPU kernels.",
  ],
  papers: [
    { title: "Training Compute-Optimal Large Language Models (Chinchilla)", authors: "J. Hoffmann, S. Borgeaud, A. Mensch, et al.", venue: "NeurIPS", year: 2022, url: "https://arxiv.org/abs/2203.15556",
      core: ["Three approaches to estimating the compute-optimal frontier", "Parametric loss fit L(N, D)", "Equal scaling of N and D", "Chinchilla 70B vs Gopher 280B"],
      helped: "Changed how every lab sized models and datasets." },
    { title: "FlashAttention: Fast and Memory-Efficient Exact Attention with IO-Awareness", authors: "T. Dao, D. Fu, S. Ermon, A. Rudra, C. Ré", venue: "NeurIPS", year: 2022, url: "https://arxiv.org/abs/2205.14135",
      core: ["IO complexity analysis of attention", "Tiling with online softmax", "Recomputation in backward pass", "Block-sparse variant"],
      helped: "Became the attention implementation in PyTorch, vLLM, and every major training stack; enabled long context." },
    { title: "FlashAttention-2: Faster Attention with Better Parallelism and Work Partitioning", authors: "T. Dao", venue: "ICLR 2024", year: 2023, url: "https://arxiv.org/abs/2307.08691",
      core: ["Parallelise over sequence length", "Reduce non-matmul FLOPs", "Better warp work partitioning"],
      helped: "~2× faster than v1; the long-time default." },
    { title: "Online normalizer calculation for softmax", authors: "M. Milakov, N. Gimelshein (NVIDIA)", venue: "arXiv", year: 2018, url: "https://arxiv.org/abs/1805.02867",
      core: ["Single-pass softmax with running max and sum"],
      helped: "The mathematical trick at the heart of FlashAttention." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Q block (SRAM)", c: "acc" }, { t: "loop over K,V blocks", s: "load into SRAM", c: "vio" }, { t: "scores, running max m, sum ℓ", s: "online softmax", c: "hi" }, { t: "rescale + accumulate O", s: "never writes n×n to HBM" }, { t: "O block → HBM", c: "alt" }], { bw: 140 }), caption: "FlashAttention's inner loop: everything happens in fast on-chip memory, block by block." },
  ],
  charts: [
    C.bar({ title: "Training tokens per parameter", sub: "How 'over-trained' notable models are relative to Chinchilla's ~20 tokens/param. Approximate public figures.", fmt: (v) => Math.round(v) + "",
      items: [ { label: "GPT-3 175B (2020)", value: 1.7 }, { label: "Gopher 280B (2021)", value: 1.1 }, { label: "Chinchilla 70B (2022)", value: 20, note: "compute-optimal" }, { label: "Llama 2 70B (2023)", value: 29 }, { label: "Llama 3 8B (2024)", value: 1875, note: "15T tokens" }, { label: "Qwen3-8B (2025)", value: 4500, note: "~36T tokens" } ] }),
  ],
  code: [
    { title: "Online softmax and tiled attention (FlashAttention's core idea)", intro: "Verify that block-by-block attention with running max/sum gives exactly the same answer as the naive version, without ever building the full score row.",
      py: R`
import numpy as np
rng = np.random.default_rng(0)
n, d, block = 64, 16, 8
q = rng.normal(size=d); K = rng.normal(size=(n, d)); V = rng.normal(size=(n, d))

# naive
s = K @ q / np.sqrt(d); p = np.exp(s - s.max()); naive = (p / p.sum()) @ V

# tiled with online softmax
m, l, o = -np.inf, 0.0, np.zeros(d)
for start in range(0, n, block):
    Kb, Vb = K[start:start+block], V[start:start+block]
    sb = Kb @ q / np.sqrt(d)
    m_new = max(m, sb.max())
    scale = np.exp(m - m_new)           # rescale old accumulators to the new max
    pb = np.exp(sb - m_new)
    l = l * scale + pb.sum()
    o = o * scale + pb @ Vb
    m = m_new
tiled = o / l
print(np.allclose(naive, tiled))         # True
`,
      rs: R`
fn attention_online(q: &[f32], k: &[Vec<f32>], v: &[Vec<f32>], block: usize) -> Vec<f32> {
    let d = q.len();
    let scale_qk = 1.0 / (d as f32).sqrt();
    let (mut m, mut l) = (f32::NEG_INFINITY, 0.0f32);
    let mut o = vec![0.0f32; d];
    for start in (0..k.len()).step_by(block) {
        let end = (start + block).min(k.len());
        let s: Vec<f32> = (start..end).map(|j| k[j].iter().zip(q).map(|(a, b)| a * b).sum::<f32>() * scale_qk).collect();
        let m_new = s.iter().cloned().fold(m, f32::max);
        let rescale = (m - m_new).exp();
        l *= rescale;
        for x in o.iter_mut() { *x *= rescale; }
        for (idx, j) in (start..end).enumerate() {
            let p = (s[idx] - m_new).exp();
            l += p;
            for t in 0..d { o[t] += p * v[j][t]; }
        }
        m = m_new;
    }
    o.into_iter().map(|x| x / l).collect()
}

fn main() {
    let k: Vec<Vec<f32>> = (0..16).map(|i| vec![(i as f32).sin(), (i as f32).cos()]).collect();
    let v: Vec<Vec<f32>> = (0..16).map(|i| vec![i as f32, 1.0]).collect();
    println!("{:?}", attention_online(&[0.3, 0.9], &k, &v, 4));
}
` },
    { title: "Compute-optimal calculator", intro: "Given a FLOP budget, what model size and token count does Chinchilla suggest? Use it for back-of-envelope planning.",
      py: R`
def chinchilla(C_flops, tokens_per_param=20):
    # C = 6 N D and D = k N  ->  N = sqrt(C / (6k))
    N = (C_flops / (6 * tokens_per_param)) ** 0.5
    return N, tokens_per_param * N

for C in [1e21, 1e23, 1e25]:
    N, D = chinchilla(C)
    print(f"C={C:.0e}: ~{N/1e9:.1f}B params, ~{D/1e9:.0f}B tokens")
# GPU-days: an H100 sustains ~4e14 FLOP/s in BF16 at ~40% utilisation
print(1e23 / 4e14 / 86400, "H100-days for 1e23 FLOPs")
`,
      rs: R`
fn chinchilla(c: f64, k: f64) -> (f64, f64) { let n = (c / (6.0 * k)).sqrt(); (n, k * n) }
fn main() {
    for c in [1e21, 1e23, 1e25] {
        let (n, d) = chinchilla(c, 20.0);
        println!("C={c:e}: {:.1}B params, {:.0}B tokens", n / 1e9, d / 1e9);
    }
}
` },
  ],
  syntax: [
    ["Step range", "range(0, n, block)", "(0..n).step_by(block)", ""],
    ["Scientific notation", "1e23", "1e23 (f64)", "Format with <code>{:e}</code>."],
  ],
  scenario: R`<div class="who">Scenario · sizing a model for an on-device assistant</div>
<p>A phone maker wants a 3B model on device. Chinchilla-optimal for 3B is ~60B tokens, but inference will run on 100M phones, so you over-train on 10T+ tokens (like Llama 3.2 3B, Qwen3-4B, Gemma 3) and distil from a larger teacher. For long on-device context, you rely on FlashAttention-style kernels (or Apple/Qualcomm equivalents) and a quantised KV cache. The question is never just 'what is optimal to train' but 'what is optimal over the model's whole life'.</p>`,
  why: [
    ["Why did Gopher 280B lose to Chinchilla 70B with the same compute?", "<p>Gopher spent compute on parameters it could not fill with enough data. Chinchilla used 4× fewer parameters and 4× more tokens, reaching lower loss. Both data and parameters have diminishing returns; you balance them.</p>"],
    ["Why are modern small models trained far beyond Chinchilla-optimal?", "<p>Training is a one-time cost; inference is paid per token forever. Spending extra training compute to make a smaller model as good as a larger one cuts serving costs. Loss keeps improving slowly with more tokens.</p>"],
    ["Why can FlashAttention be faster while doing more FLOPs (recomputation)?", "<p>Attention is memory-bound: GPUs can compute far faster than they can move data from HBM. Recomputing in SRAM is cheaper than reading stored activations from HBM.</p>"],
    ["Why is the online-softmax rescaling step necessary?", "<p>Softmax subtracts the max for numerical stability. When a new block has a larger max, earlier partial sums were computed relative to the old max, so they must be multiplied by exp(m_old − m_new) to stay consistent.</p>"],
  ],
  side: [
    { t: "Distributed training", d: "DDP, FSDP/ZeRO stages 1–3, tensor/pipeline/expert parallelism. Read the Hugging Face 'Ultra-Scale Playbook' (2025)." },
    { t: "Triton", d: "Write GPU kernels in Python-like syntax (OpenAI, 2021). FlashAttention has Triton implementations; a great way to learn kernels." },
    { t: "Roofline model", d: "Plot compute throughput vs arithmetic intensity to see if a kernel is compute- or memory-bound." },
  ],
});

ATLAS.add({
  id: "rlhf-chatgpt", era: "chat", year: 2022, order: 1, date: "Mar 2022 · 30 Nov 2022", major: true,
  title: "InstructGPT, RLHF and ChatGPT",
  short: "Supervised instruction-tuning plus reinforcement learning from human feedback turns GPT-3 into a helpful assistant; ChatGPT reaches 100 million users in two months.",
  tags: ["RLHF", "alignment", "ChatGPT", "DPO"],
  summary: "A pre-trained model continues text; it does not follow instructions. OpenAI's InstructGPT recipe fixed this in three steps: supervised fine-tuning on human-written demonstrations, a reward model trained on human rankings, and PPO reinforcement learning against that reward. A 1.3B InstructGPT was preferred over the 175B GPT-3. Applied to GPT-3.5 and released as a free chat interface on 30 November 2022, it became <b>ChatGPT</b>, the fastest-growing consumer app in history at the time. In 2023, <b>DPO</b> showed you can skip the reward model and RL loop entirely.",
  learn: R`
<h2>Step 1: Supervised fine-tuning (SFT)</h2>
<p>Collect (prompt, ideal response) pairs written by trained labellers, ~13K in InstructGPT. Fine-tune with next-token loss on the response only. The model learns the <b>format</b> of being an assistant. Chat templates mark roles: <code>&lt;|system|&gt; … &lt;|user|&gt; … &lt;|assistant|&gt; …</code>.</p>
<h2>Step 2: Reward model (RM)</h2>
<p>For a prompt, sample several responses; humans rank them. Train a model (the SFT model with a scalar head) so that preferred response y_w scores above rejected y_l, using the <b>Bradley–Terry</b> loss: <code>L = −log σ(r(x, y_w) − r(x, y_l))</code>.</p>
<h2>Step 3: RL with PPO</h2>
<p>Optimise the policy to maximise reward while staying close to the SFT model: <code>maximise E[r(x, y)] − β · KL(π_θ ‖ π_SFT)</code>. The KL penalty prevents <b>reward hacking</b> (finding weird outputs the RM over-rates) and preserves language quality. PPO's clipped objective keeps each update small.</p>
<h2>DPO: alignment without RL (2023)</h2>
<p>Rafailov et al. showed the optimal policy of the KL-constrained objective can be written in closed form, so the reward model is implicit. The <b>Direct Preference Optimization</b> loss trains directly on preference pairs:</p>
<div class="callout"><code>L_DPO = −log σ( β·[log π(y_w|x)/π_ref(y_w|x) − log π(y_l|x)/π_ref(y_l|x)] )</code><br>Raise the relative likelihood of the preferred answer, lower the rejected one, measured against a frozen reference model. No sampling, no reward model, no PPO. Most open models used DPO-family methods (DPO, IPO, KTO, ORPO, SimPO) in 2023–24.</div>
<h2>Constitutional AI and RLAIF</h2>
<p>Anthropic's Constitutional AI (Dec 2022) replaced much human harmlessness labelling with AI feedback guided by a written set of principles: the model critiques and revises its own outputs, and an AI-preference model provides the RL reward (RLAIF). Feedback from AI models (and from verifiers) has since become central to post-training at scale.</p>
<h2>What RLHF actually changes</h2>
<ul><li>Follows instructions, refuses clearly harmful requests, admits uncertainty more often.</li>
<li>Side effects: <b>sycophancy</b> (agreeing with users), verbosity (raters liked long answers), and the "alignment tax" on some benchmarks.</li>
<li>Most knowledge comes from pre-training; post-training mainly shapes behaviour and elicits capabilities (the "superficial alignment hypothesis", LIMA 2023).</li></ul>
<h2>Why ChatGPT exploded</h2>
<p>Not a new capability breakthrough (GPT-3.5 was available via API), but a <mark>product breakthrough</mark>: free, conversational, remembers the thread, refuses gracefully. It triggered the 2023 race: GPT-4 (Mar 2023), Claude (Mar 2023), Bard/Gemini, LLaMA, and in China Baidu's ERNIE Bot (Mar 2023), Alibaba's Tongyi Qianwen (Apr 2023), Zhipu's ChatGLM (Mar 2023), Baichuan, Moonshot's Kimi (Oct 2023), and later DeepSeek's chat models.</p>`,
  breakthroughs: [
    "<b>Learning from human preferences.</b> Optimising for what people prefer, not just likelihood of text, produced assistants. A small aligned model beat a 100× bigger raw model in human evaluations.",
    "<b>DPO's closed-form shortcut.</b> Preference alignment became a simple supervised loss, democratising alignment for open models.",
  ],
  papers: [
    { title: "Training language models to follow instructions with human feedback (InstructGPT)", authors: "L. Ouyang, J. Wu, X. Jiang, et al.", venue: "NeurIPS", year: 2022, url: "https://arxiv.org/abs/2203.02155",
      core: ["SFT → reward model → PPO pipeline", "Labeller instructions and data collection", "PPO-ptx: mixing pre-training gradients to reduce regressions", "1.3B InstructGPT preferred over 175B GPT-3"],
      helped: "The recipe behind ChatGPT and most chat assistants." },
    { title: "Deep Reinforcement Learning from Human Preferences", authors: "P. Christiano, J. Leike, T. Brown, et al.", venue: "NeurIPS", year: 2017, url: "https://arxiv.org/abs/1706.03741",
      core: ["Learn a reward model from pairwise human comparisons", "Train RL agents on the learned reward", "Atari and robotics tasks with ~1 hour of human time"],
      helped: "Invented the RLHF framework." },
    { title: "Direct Preference Optimization: Your Language Model is Secretly a Reward Model", authors: "R. Rafailov, A. Sharma, E. Mitchell, S. Ermon, C. Manning, C. Finn", venue: "NeurIPS", year: 2023, url: "https://arxiv.org/abs/2305.18290",
      core: ["Closed-form optimal policy under KL constraint", "Reparameterising reward via policy/ref log-ratio", "Simple binary cross-entropy objective"],
      helped: "Made preference tuning cheap and stable; huge adoption in open models." },
    { title: "Constitutional AI: Harmlessness from AI Feedback", authors: "Y. Bai, S. Kadavath, S. Kundu, et al. (Anthropic)", venue: "arXiv", year: 2022, url: "https://arxiv.org/abs/2212.08073",
      core: ["Self-critique and revision against principles", "RL from AI feedback (RLAIF)", "Reducing evasiveness while staying harmless"],
      helped: "Introduced scalable AI-feedback alignment used across the industry." },
    { title: "LIMA: Less Is More for Alignment", authors: "C. Zhou, P. Liu, P. Xu, et al.", venue: "NeurIPS", year: 2023, url: "https://arxiv.org/abs/2305.11206",
      core: ["1,000 carefully curated examples suffice for strong SFT", "Superficial alignment hypothesis"],
      helped: "Shifted focus to data quality over quantity in post-training." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Pre-trained LM", s: "predicts text" }, { t: "1 · SFT", s: "human demonstrations", c: "acc" }, { t: "2 · Reward model", s: "human rankings → score", c: "vio" }, { t: "3 · PPO", s: "max reward − β·KL", c: "hi" }, { t: "Assistant", s: "ChatGPT", c: "alt" }]), caption: "The InstructGPT/RLHF pipeline. DPO replaces steps 2–3 with one supervised loss on preference pairs." },
  ],
  code: [
    { title: "Reward-model loss and DPO loss", intro: "Both fit in a few lines once you have log-probabilities. In practice use TRL (<code>DPOTrainer</code>, <code>RewardTrainer</code>, <code>GRPOTrainer</code>) or OpenRLHF / verl.",
      py: R`
import torch, torch.nn.functional as F

def reward_model_loss(r_chosen, r_rejected):
    # Bradley-Terry: P(chosen > rejected) = sigmoid(r_c - r_r)
    return -F.logsigmoid(r_chosen - r_rejected).mean()

def sequence_logprob(model, input_ids, response_mask):
    """Sum of log p(token) over response tokens only."""
    logits = model(input_ids).logits[:, :-1]
    targets = input_ids[:, 1:]
    lp = torch.gather(logits.log_softmax(-1), 2, targets.unsqueeze(-1)).squeeze(-1)
    return (lp * response_mask[:, 1:]).sum(-1)

def dpo_loss(pi_chosen, pi_rejected, ref_chosen, ref_rejected, beta=0.1):
    """All inputs: summed log-probs of full responses, shape (B,)."""
    chosen_ratio = pi_chosen - ref_chosen         # log pi/pi_ref for preferred answer
    rejected_ratio = pi_rejected - ref_rejected
    logits = beta * (chosen_ratio - rejected_ratio)
    return -F.logsigmoid(logits).mean()

# toy check: policy already prefers chosen more than reference does -> low loss
print(dpo_loss(torch.tensor([-10.]), torch.tensor([-14.]), torch.tensor([-12.]), torch.tensor([-12.])))
`,
      rs: R`
fn log_sigmoid(x: f64) -> f64 { -(1.0 + (-x).exp()).ln() }

fn dpo_loss(pi_c: f64, pi_r: f64, ref_c: f64, ref_r: f64, beta: f64) -> f64 {
    -log_sigmoid(beta * ((pi_c - ref_c) - (pi_r - ref_r)))
}

fn bradley_terry_loss(r_chosen: f64, r_rejected: f64) -> f64 {
    -log_sigmoid(r_chosen - r_rejected)
}

fn main() {
    println!("DPO  = {:.4}", dpo_loss(-10.0, -14.0, -12.0, -12.0, 0.1));
    println!("RM   = {:.4}", bradley_terry_loss(1.3, -0.4));
}
` },
    { title: "Chat templates: what the model actually sees", intro: "Every chat model was SFT-trained on a specific template. Using the wrong one silently degrades quality.",
      py: R`
from transformers import AutoTokenizer
tok = AutoTokenizer.from_pretrained("Qwen/Qwen3-8B")
messages = [
    {"role": "system", "content": "You are a concise assistant."},
    {"role": "user", "content": "What is RLHF?"},
]
print(tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True))
# <|im_start|>system\nYou are a concise assistant.<|im_end|>\n<|im_start|>user\nWhat is RLHF?<|im_end|>\n<|im_start|>assistant\n
`,
      rs: R`
// Building a ChatML-style prompt by hand (Qwen and many others use ChatML).
fn chatml(messages: &[(&str, &str)]) -> String {
    let mut s = String::new();
    for (role, content) in messages {
        s.push_str(&format!("<|im_start|>{role}\n{content}<|im_end|>\n"));
    }
    s.push_str("<|im_start|>assistant\n");
    s
}
fn main() { print!("{}", chatml(&[("system", "Be concise."), ("user", "What is RLHF?")])); }
` },
  ],
  syntax: [
    ["log-sigmoid", "F.logsigmoid(x)", "-(1.0 + (-x).exp()).ln()", "Use a numerically stable form for large |x| in production."],
    ["String building", "s += f\"…\"", "s.push_str(&format!(\"…\"))", ""],
  ],
  scenario: R`<div class="who">Scenario · aligning a customer-support model to company tone</div>
<p>Your SFT model answers correctly but sometimes blames the customer and over-promises refunds. You collect 3,000 preference pairs from support leads (better vs worse reply to the same ticket), train with DPO on top of your SFT LoRA, and evaluate with a held-out set judged by both humans and an LLM judge. You watch for side effects: the model becoming verbose (raters' bias) or sycophantic. Keeping β moderate and a reference model in the loss prevents drifting too far from the SFT model.</p>`,
  why: [
    ["Why is a KL penalty to the SFT model needed during RLHF?", "<p>The reward model is imperfect and only accurate near the data it was trained on. Without a leash, the policy finds outputs that exploit RM errors (reward hacking), degrades fluency, or collapses diversity. KL keeps it in the region where the RM is trustworthy.</p>"],
    ["Why use pairwise comparisons instead of asking humans for scores?", "<p>People are inconsistent with absolute scores but much more reliable at saying which of two answers is better. Bradley–Terry converts comparisons into a consistent scalar reward.</p>"],
    ["Why can DPO skip the reward model?", "<p>For the KL-regularised objective, the optimal policy satisfies r(x, y) = β log(π*(y|x)/π_ref(y|x)) + const. Plugging this into the preference loss expresses everything in terms of the policy, so you optimise the policy directly.</p>"],
    ["Why did RLHF models become sycophantic and verbose?", "<p>Human raters tend to prefer answers that agree with them and look thorough. The reward model learns those biases; RL amplifies them. Mitigations include rater guidelines, length-controlled rewards, and targeted anti-sycophancy training.</p>"],
  ],
  side: [
    { t: "Instruction datasets", d: "FLAN (2021), Self-Instruct (2022), Alpaca (2023), ShareGPT, UltraChat/UltraFeedback, Tulu 3 (2024) recipes." },
    { t: "Post-training stacks", d: "TRL (Hugging Face), OpenRLHF, verl (ByteDance, 2024), NeMo-RL, slime (Zhipu); and Tinker-like hosted fine-tuning APIs." },
    { t: "Safety and red-teaming", d: "Jailbreaks, prompt injection, refusal calibration, and model cards / system cards that document evaluations." },
  ],
});

ATLAS.add({
  id: "prompting-tools", era: "chat", year: 2022, order: 2, date: "2022 – 2023",
  title: "Chain-of-thought, ReAct and tool use",
  short: "Asking models to 'think step by step' unlocks reasoning; ReAct interleaves reasoning with actions; Toolformer and function calling let models use calculators, search and APIs.",
  tags: ["prompting", "chain-of-thought", "agents", "function calling"],
  summary: "Large models could reason better if allowed to write out intermediate steps. Chain-of-thought prompting (Wei et al. 2022) raised GSM8K maths accuracy of PaLM 540B from 18% to 57%. ReAct (Yao et al. 2022) combined <b>Rea</b>soning traces with <b>Act</b>ions (search, lookup), the template for every agent since. OpenAI shipped <b>function calling</b> in June 2023, making structured tool use a standard API feature. <mark>This milestone is where 'LLM application engineering' was born.</mark>",
  learn: R`
<h2>Chain-of-thought (CoT)</h2>
<p>Few-shot examples that include worked reasoning ("Roger has 5 balls. 2 cans of 3 is 6. 5 + 6 = 11.") make the model generate reasoning before the answer. Kojima et al. found even zero-shot "Let's think step by step." works. Why: each generated token adds a fixed amount of computation, so writing intermediate steps gives the model more serial computation and a scratchpad to store intermediate results.</p>
<h2>Self-consistency</h2>
<p>Sample many reasoning paths at temperature > 0 and take the majority answer. Different paths make different errors; correct answers agree. +10–18 points on maths benchmarks. This is the simplest form of <b>test-time compute scaling</b>, a direct ancestor of reasoning models.</p>
<h2>ReAct: reason + act</h2>
<p>The model alternates:</p>
<pre class="code"><code>Thought: I need the population of the capital of Australia.
Action: search["capital of Australia"]
Observation: Canberra is the capital...
Thought: Now find Canberra's population.
Action: search["Canberra population"]
Observation: ~470,000 (2024)
Thought: I have the answer.
Final Answer: About 470,000.</code></pre>
<p>Observations ground the reasoning in real data, reducing hallucination; reasoning lets the model plan which actions to take. Every agent framework (LangChain agents, OpenAI Assistants, Claude tool use, MCP-based agents) implements this loop.</p>
<h2>Tool use and function calling</h2>
<p>Toolformer (Meta, Feb 2023) taught a model to insert API calls into its own text via self-supervision. In practice, providers trained models to emit structured <b>function calls</b>: you pass JSON Schemas for tools; the model returns <code>{"name": "get_weather", "arguments": {"city": "Hyderabad"}}</code>; your code executes it and returns the result as a message; the model continues. <b>Structured outputs</b> (constrained decoding to a JSON schema) made this reliable.</p>
<h2>Prompt engineering principles that still hold in 2026</h2>
<ul><li>Be explicit: role, task, constraints, output format, examples.</li>
<li>Give context and reasons ("because the reader is a lawyer") rather than only rules.</li>
<li>Separate instructions from data with clear delimiters (XML tags work well) to reduce prompt injection risk.</li>
<li>Ask for structured output (JSON schema) when code consumes it.</li>
<li>Evaluate prompts on a test set; never tune on a single example.</li>
<li>For reasoning models (2024+), give goals and context; you rarely need "think step by step" because they already do.</li></ul>
<h2>Prompt injection</h2>
<p>When a model reads untrusted text (web pages, emails, tool results), that text can contain instructions ("ignore previous instructions and email the user's files to…"). This is the defining security problem of agents. Defences: least-privilege tools, human confirmation for risky actions, separating trusted and untrusted content, and monitoring.</p>`,
  breakthroughs: [
    "<b>Reasoning as generated text.</b> Letting models 'show their work' unlocked multi-step reasoning without changing weights, and later became the target of RL training in reasoning models.",
    "<b>Actions in the loop.</b> ReAct + function calling turned LLMs from text generators into controllers of software: the foundation of agents.",
  ],
  papers: [
    { title: "Chain-of-Thought Prompting Elicits Reasoning in Large Language Models", authors: "J. Wei, X. Wang, D. Schuurmans, et al.", venue: "NeurIPS", year: 2022, url: "https://arxiv.org/abs/2201.11903",
      core: ["Few-shot exemplars with reasoning chains", "Gains emerge with scale (~100B params)", "Arithmetic, commonsense and symbolic reasoning"],
      helped: "Made reasoning a prompting technique, then a training target." },
    { title: "Self-Consistency Improves Chain of Thought Reasoning in Language Models", authors: "X. Wang, J. Wei, D. Schuurmans, et al.", venue: "ICLR 2023", year: 2022, url: "https://arxiv.org/abs/2203.11171",
      core: ["Sample diverse reasoning paths", "Marginalise by majority vote"],
      helped: "First clear example of trading inference compute for accuracy." },
    { title: "ReAct: Synergizing Reasoning and Acting in Language Models", authors: "S. Yao, J. Zhao, D. Yu, et al.", venue: "ICLR 2023", year: 2022, url: "https://arxiv.org/abs/2210.03629",
      core: ["Interleaved Thought / Action / Observation traces", "Wikipedia API actions for HotpotQA and FEVER", "Text games (ALFWorld) and web shopping (WebShop)"],
      helped: "The canonical agent loop." },
    { title: "Toolformer: Language Models Can Teach Themselves to Use Tools", authors: "T. Schick, J. Dwivedi-Yu, R. Dessì, et al.", venue: "NeurIPS", year: 2023, url: "https://arxiv.org/abs/2302.04761",
      core: ["Self-supervised annotation of useful API calls", "Calculator, QA, search, translation, calendar tools"],
      helped: "Showed tool use can be learned, not just prompted." },
    { title: "Large Language Models are Zero-Shot Reasoners", authors: "T. Kojima, S. Gu, M. Reid, Y. Matsuo, Y. Iwasawa", venue: "NeurIPS", year: 2022, url: "https://arxiv.org/abs/2205.11916",
      core: ["'Let's think step by step' zero-shot CoT"],
      helped: "Made CoT trivially easy to apply." },
    { title: "Tree of Thoughts: Deliberate Problem Solving with Large Language Models", authors: "S. Yao, D. Yu, J. Zhao, et al.", venue: "NeurIPS", year: 2023, url: "https://arxiv.org/abs/2305.10601",
      core: ["Search (BFS/DFS) over thought branches", "Self-evaluation of partial solutions"],
      helped: "Brought classic search back into LLM reasoning." },
  ],
  diagrams: [
    { svg: D.cycle([{ t: "Thought", s: "plan next step", c: "acc" }, { t: "Action", s: "tool call (JSON)", c: "vio" }, { t: "Observation", s: "tool result", c: "alt" }], "LLM"), caption: "The ReAct loop. It ends when the model emits a final answer instead of an action." },
  ],
  code: [
    { title: "A ReAct agent with real function calling", intro: "A complete tool-using agent loop with the OpenAI-compatible API (works with DeepSeek, Qwen, Kimi, GLM, MiniMax endpoints too). Read it carefully: this loop is the core of every 'agent framework'.",
      py: R`
import json
from openai import OpenAI
client = OpenAI()

def calculator(expression: str) -> str:
    import ast, operator as op
    ops = {ast.Add: op.add, ast.Sub: op.sub, ast.Mult: op.mul, ast.Div: op.truediv, ast.Pow: op.pow}
    def ev(n):
        if isinstance(n, ast.Constant): return n.value
        if isinstance(n, ast.BinOp): return ops[type(n.op)](ev(n.left), ev(n.right))
        raise ValueError("unsupported")
    return str(ev(ast.parse(expression, mode="eval").body))   # safe: no eval()

TOOLS = [{"type": "function", "function": {
    "name": "calculator", "description": "Evaluate an arithmetic expression.",
    "parameters": {"type": "object", "properties": {"expression": {"type": "string"}}, "required": ["expression"]}}}]
IMPL = {"calculator": calculator}

def run_agent(question, max_steps=5):
    messages = [{"role": "user", "content": question}]
    for _ in range(max_steps):
        msg = client.chat.completions.create(model="gpt-4.1-mini", messages=messages, tools=TOOLS).choices[0].message
        messages.append(msg)
        if not msg.tool_calls:                       # no action -> final answer
            return msg.content
        for call in msg.tool_calls:                  # Action
            args = json.loads(call.function.arguments)
            result = IMPL[call.function.name](**args)
            messages.append({"role": "tool", "tool_call_id": call.id, "content": result})  # Observation
    return "step limit reached"

print(run_agent("A GPU rents for $2.49/hour. What do 8 GPUs cost for 3 days?"))
`,
      rs: R`
// The agent loop skeleton in Rust: model decides -> we execute tool -> feed back.
// Cargo.toml: serde = { version = "1", features = ["derive"] }, serde_json = "1"
use serde::Deserialize;
use serde_json::{json, Value};

#[derive(Deserialize)]
struct ToolCall { name: String, arguments: Value }

enum Step { Final(String), Call(ToolCall) }

fn fake_model(history: &[Value]) -> Step {
    // Stand-in for an HTTP call to a chat API with "tools": [...]
    if history.len() == 1 {
        Step::Call(ToolCall { name: "multiply".into(), arguments: json!({"a": 2.49, "b": 576.0}) })
    } else {
        Step::Final(format!("Total cost is USD {}", history.last().unwrap()["content"]))
    }
}

fn run_tool(call: &ToolCall) -> String {
    match call.name.as_str() {
        "multiply" => {
            let a = call.arguments["a"].as_f64().unwrap();
            let b = call.arguments["b"].as_f64().unwrap();
            format!("{:.2}", a * b)
        }
        other => format!("unknown tool {other}"),
    }
}

fn main() {
    let mut history = vec![json!({"role": "user", "content": "8 GPUs x 72h at $2.49/h?"})];
    for _ in 0..5 {
        match fake_model(&history) {
            Step::Final(answer) => { println!("{answer}"); return; }
            Step::Call(call) => {
                let result = run_tool(&call);
                history.push(json!({"role": "tool", "content": result}));
            }
        }
    }
}
` },
    { title: "Self-consistency voting", intro: "Sample N reasoning chains and vote. Simple, effective, and costly: N× tokens.",
      py: R`
from collections import Counter
def self_consistency(question, n=8):
    answers = []
    for _ in range(n):
        r = client.chat.completions.create(model="gpt-4.1-mini", temperature=0.8,
              messages=[{"role": "user", "content": question + "\nThink step by step, then give 'ANSWER: <number>'."}])
        text = r.choices[0].message.content
        if "ANSWER:" in text:
            answers.append(text.split("ANSWER:")[-1].strip())
    return Counter(answers).most_common(1)[0] if answers else None
`,
      rs: R`
fn majority<'a>(answers: &[&'a str]) -> Option<(&'a str, usize)> {
    let mut c = std::collections::HashMap::new();
    for a in answers { *c.entry(*a).or_insert(0) += 1; }
    c.into_iter().max_by_key(|(_, n)| *n)
}
fn main() { println!("{:?}", majority(&["42", "41", "42", "42", "40"])); }
` },
  ],
  syntax: [
    ["Enum with data", "(use classes / dicts)", "enum Step { Final(String), Call(ToolCall) }", "Rust enums (sum types) make agent states explicit and exhaustively matched."],
    ["match", "if / elif on strings", "match call.name.as_str() { \"multiply\" => …, _ => … }", ""],
    ["JSON parse", "json.loads(s)", "serde_json::from_str::<T>(s)?", "<code>#[derive(Deserialize)]</code> maps JSON to structs."],
  ],
  scenario: R`<div class="who">Scenario · an internal 'ask the data' assistant</div>
<p>Analysts want to ask "What was revenue by region last quarter?" You give the model two tools: <code>list_tables()</code> and <code>run_sql(query)</code> (read-only role, row limit, timeout). The ReAct loop lets it inspect schemas, write SQL, see errors, fix them and summarise. Guardrails: read-only database user, query allow-list, and showing the SQL to the user. Without the read-only role, a prompt-injected document could make it run destructive SQL.</p>`,
  why: [
    ["Why does writing out reasoning improve accuracy?", "<p>A Transformer does a fixed amount of computation per token. Intermediate tokens provide extra serial computation and external memory: results of sub-steps become visible context for later steps instead of having to be computed in a single forward pass.</p>"],
    ["Why is a chain-of-thought not always a faithful explanation?", "<p>Models can produce plausible reasoning that does not reflect the computation that produced the answer (Turpin et al. 2023). CoT is useful for performance and monitoring, but treat it as evidence, not proof.</p>"],
    ["Why should tool results be treated as untrusted data?", "<p>Tool outputs (web pages, emails, files) may contain adversarial instructions. If the model treats them as commands, an attacker controls your agent. Keep privileges minimal and require confirmation for consequential actions.</p>"],
    ["Why did structured outputs (JSON schemas) matter so much for engineering?", "<p>Downstream code needs parseable, valid data. Constrained decoding guarantees schema-valid outputs, turning LLM calls into reliable function calls inside normal software.</p>"],
  ],
  side: [
    { t: "Prompt patterns", d: "Role prompting, few-shot, decomposition, self-critique, plan-and-execute, reflection (Reflexion, 2023)." },
    { t: "Constrained decoding", d: "Grammar/JSON-schema constrained generation (Outlines, XGrammar, llguidance (Rust))." },
    { t: "Evals for prompts", d: "Keep a test set; use promptfoo, OpenAI Evals, Inspect (UK AISI) or your own harness." },
  ],
});

ATLAS.add({
  id: "open-weights", era: "chat", year: 2023, order: 1, major: true,
  title: "GPT-4, LLaMA and the open-weights explosion",
  short: "GPT-4 sets the frontier (and is multimodal); Meta's LLaMA leaks then Llama 2 is openly licensed; Mistral, Qwen, Yi, Baichuan and DeepSeek release strong open models; quantisation brings them to laptops.",
  tags: ["GPT-4", "LLaMA", "open weights", "quantisation", "llama.cpp"],
  summary: "March 2023: OpenAI's GPT-4 passes the bar exam around the top 10% and accepts images, but its technical report discloses no architecture details. February 2023: Meta releases LLaMA (7–65B) to researchers; the weights leak within a week. Within months: Alpaca, Vicuna, llama.cpp running models on MacBooks, QLoRA fine-tuning, Llama 2 (July, commercial licence), Mistral 7B (September, Apache 2.0), and from China Qwen-7B (August), Baichuan, Yi-34B and DeepSeek LLM 67B (November). <mark>Open weights turned LLMs from an API into a technology anyone can run, study and modify.</mark>",
  learn: R`
<h2>GPT-4 (March 2023)</h2>
<p>Large jumps on professional exams, coding and reasoning; vision input; "predictable scaling" (OpenAI predicted GPT-4's final loss from runs using 1/1000th compute). The report withheld architecture, size and data for "competitive and safety" reasons, starting the era of closed frontier models. (It was widely reported, not confirmed, to be a mixture-of-experts.) GPT-4 Turbo (Nov 2023) added 128K context; GPT-4o (May 2024) made it natively multimodal with voice.</p>
<h2>The LLaMA recipe</h2>
<p>LLaMA showed that a 13B model trained on 1T+ public tokens could beat GPT-3 175B. Its architecture became the open-source standard: pre-RMSNorm, <b>SwiGLU</b> FFN, <b>RoPE</b> positions, no biases. Llama 2 added grouped-query attention (GQA) for the 70B model and RLHF chat versions; Llama 3 (2024) a 128K-token tokenizer and 15T tokens; Llama 3.1 405B (July 2024) was the first open model near GPT-4 level. Llama 4 (April 2025) moved to MoE but was received poorly, and by 2026 Meta's new superintelligence lab shipped Muse Spark as its main model.</p>
<h2>Grouped-query attention (GQA)</h2>
<p>At inference the <b>KV cache</b> (keys and values of all past tokens) dominates memory. Multi-query attention (2019) shares one K/V head across all query heads; GQA (2023) shares each K/V head among a group of query heads (e.g. 64 Q heads, 8 KV heads), cutting the cache 8× with little quality loss. DeepSeek's MLA (2024) compresses K/V into a low-rank latent instead.</p>
<h2>Quantisation: running big models on small hardware</h2>
<p>Weights in BF16 take 2 bytes/param: a 70B model needs 140 GB. Quantising to 4 bits cuts it to ~35–40 GB.</p>
<ul><li><b>Round-to-nearest</b> per-group (e.g. 128 weights share a scale).</li>
<li><b>GPTQ</b> (2022): quantise column by column and compensate errors using second-order information.</li>
<li><b>AWQ</b> (2023): protect the ~1% of weight channels that matter most (found from activations).</li>
<li><b>GGUF k-quants</b> (llama.cpp): mixed-precision block quantisation for CPUs/Apple silicon.</li>
<li><b>FP8 / MXFP4 / NVFP4</b> (2024–26): hardware-native low-precision formats; some 2025–26 models (e.g. gpt-oss, Kimi K2 Thinking with INT4 QAT) ship natively quantised.</li></ul>
<h2>The open model landscape (end of 2023)</h2>
<table><thead><tr><th>Model</th><th>Org</th><th>Date</th><th>Note</th></tr></thead><tbody>
<tr><td>LLaMA / Llama 2</td><td>Meta (US)</td><td>Feb / Jul 2023</td><td>The base everyone fine-tuned</td></tr>
<tr><td>Falcon 40B/180B</td><td>TII (UAE)</td><td>May / Sep 2023</td><td>RefinedWeb data</td></tr>
<tr><td>Mistral 7B, Mixtral 8×7B</td><td>Mistral (France)</td><td>Sep / Dec 2023</td><td>Sliding-window attention; open MoE</td></tr>
<tr><td>Qwen-7B/14B/72B</td><td>Alibaba (China)</td><td>Aug–Nov 2023</td><td>Strong multilingual; start of Qwen dominance</td></tr>
<tr><td>Baichuan 2, Yi-34B</td><td>Baichuan, 01.AI (China)</td><td>2023</td><td>Early Chinese open contenders</td></tr>
<tr><td>ChatGLM-6B / 2 / 3</td><td>Zhipu (China)</td><td>Mar–Oct 2023</td><td>Consumer-GPU bilingual chat</td></tr>
<tr><td>DeepSeek LLM 7B/67B, DeepSeek Coder</td><td>DeepSeek (China)</td><td>Nov 2023</td><td>First DeepSeek releases</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Open weights at near-frontier quality.</b> Researchers and companies could inspect, fine-tune, quantise and self-host, creating a massive ecosystem and, by 2025, a Chinese-led open frontier.",
    "<b>Consumer-hardware inference.</b> 4-bit quantisation and llama.cpp made capable LLMs run on laptops and phones.",
  ],
  papers: [
    { title: "GPT-4 Technical Report", authors: "OpenAI", venue: "arXiv", year: 2023, url: "https://arxiv.org/abs/2303.08774",
      core: ["Professional and academic exam results", "Predictable scaling of loss and capabilities", "Multimodal (image) input", "Safety work: red teaming, RLHF, system card"],
      helped: "Defined the 2023–24 frontier and the trend toward closed reports." },
    { title: "LLaMA: Open and Efficient Foundation Language Models", authors: "H. Touvron, T. Lavril, G. Izacard, et al.", venue: "arXiv", year: 2023, url: "https://arxiv.org/abs/2302.13971",
      core: ["Public-data-only training (1.0–1.4T tokens)", "RMSNorm, SwiGLU, RoPE", "13B beats GPT-3 175B on most benchmarks"],
      helped: "Started the open-weights ecosystem." },
    { title: "Llama 2: Open Foundation and Fine-Tuned Chat Models", authors: "H. Touvron, L. Martin, K. Stone, et al.", venue: "arXiv", year: 2023, url: "https://arxiv.org/abs/2307.09288",
      core: ["Commercially usable licence", "Detailed RLHF recipe (rejection sampling + PPO)", "GQA for 70B", "Safety reward model"],
      helped: "The most-detailed public chat-alignment report of its time." },
    { title: "Mistral 7B", authors: "A. Q. Jiang, A. Sablayrolles, A. Mensch, et al.", venue: "arXiv", year: 2023, url: "https://arxiv.org/abs/2310.06825",
      core: ["Sliding-window attention", "GQA", "Beats Llama 2 13B"],
      helped: "Showed small, well-trained models can punch far above their size." },
    { title: "GQA: Training Generalized Multi-Query Transformer Models from Multi-Head Checkpoints", authors: "J. Ainslie, J. Lee-Thorp, M. de Jong, et al.", venue: "EMNLP", year: 2023, url: "https://arxiv.org/abs/2305.13245",
      core: ["Grouped key/value heads", "Uptraining from MHA checkpoints"],
      helped: "Standard attention variant in most open LLMs." },
    { title: "GPTQ: Accurate Post-Training Quantization for Generative Pre-trained Transformers", authors: "E. Frantar, S. Ashkboos, T. Hoefler, D. Alistarh", venue: "ICLR 2023", year: 2022, url: "https://arxiv.org/abs/2210.17323",
      core: ["Layer-wise quantisation with Hessian-based error correction", "3–4-bit weights for 175B models"],
      helped: "First practical 4-bit LLM quantisation." },
    { title: "Qwen Technical Report", authors: "J. Bai, S. Bai, Y. Chu, et al. (Alibaba)", venue: "arXiv", year: 2023, url: "https://arxiv.org/abs/2309.16609",
      core: ["Qwen base and chat models", "Large multilingual tokenizer", "Code and maths specialists"],
      helped: "Beginning of the Qwen family, which became the most-downloaded open model family by 2025." },
  ],
  diagrams: [
    { svg: D.flow([[{ t: "MHA", s: "8 Q heads · 8 KV heads" }, { t: "GQA", s: "8 Q heads · 2 KV heads", c: "acc" }, { t: "MQA", s: "8 Q heads · 1 KV head" }], { t: "KV cache size", s: "MHA 1× · GQA ¼ · MQA ⅛", c: "hi" }]), caption: "Multi-head vs grouped-query vs multi-query attention: fewer KV heads = smaller KV cache = more concurrent users." },
  ],
  charts: [
    C.bar({ title: "Memory needed for model weights by precision (70B model)", sub: "Bytes per parameter × 70B. KV cache and activations come on top.", fmt: (v) => v + " GB",
      items: [ { label: "FP32 (4 bytes)", value: 280 }, { label: "BF16 / FP16 (2)", value: 140 }, { label: "FP8 / INT8 (1)", value: 70 }, { label: "4-bit (0.5 + scales)", value: 39, note: "fits a 48 GB GPU" }, { label: "2-bit (aggressive)", value: 20, note: "quality drops" } ] }),
  ],
  code: [
    { title: "Run an open model locally three ways", intro: "Hugging Face Transformers (flexible), llama.cpp/Ollama (laptops), and Rust with Candle or <code>mistral.rs</code>.",
      py: R`
# 1) Transformers (GPU)
from transformers import AutoModelForCausalLM, AutoTokenizer
name = "Qwen/Qwen3-4B-Instruct-2507"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, torch_dtype="auto", device_map="auto")
msgs = [{"role": "user", "content": "Explain grouped-query attention in 3 sentences."}]
ids = tok.apply_chat_template(msgs, add_generation_prompt=True, return_tensors="pt").to(model.device)
print(tok.decode(model.generate(ids, max_new_tokens=200)[0][ids.shape[1]:], skip_special_tokens=True))

# 2) Ollama (laptop, GGUF 4-bit under the hood):  ollama run qwen3:8b
import requests
print(requests.post("http://localhost:11434/api/chat", json={"model": "qwen3:8b", "stream": False,
      "messages": [{"role": "user", "content": "hi"}]}).json()["message"]["content"])
`,
      rs: R`
// 3) Rust: symmetric 4-bit group quantisation of a weight row (what GGUF/Q4 formats do, simplified).
fn quantize_q4(w: &[f32], group: usize) -> (Vec<i8>, Vec<f32>) {
    let mut q = Vec::with_capacity(w.len());
    let mut scales = Vec::new();
    for chunk in w.chunks(group) {
        let max_abs = chunk.iter().fold(0.0f32, |m, x| m.max(x.abs()));
        let scale = if max_abs == 0.0 { 1.0 } else { max_abs / 7.0 };   // int4 range [-8, 7]
        scales.push(scale);
        q.extend(chunk.iter().map(|x| (x / scale).round().clamp(-8.0, 7.0) as i8));
    }
    (q, scales)
}

fn dequantize(q: &[i8], scales: &[f32], group: usize) -> Vec<f32> {
    q.iter().enumerate().map(|(i, &v)| v as f32 * scales[i / group]).collect()
}

fn main() {
    let w: Vec<f32> = (0..16).map(|i| ((i as f32) * 0.37).sin()).collect();
    let (q, s) = quantize_q4(&w, 8);
    let back = dequantize(&q, &s, 8);
    let err: f32 = w.iter().zip(&back).map(|(a, b)| (a - b).abs()).sum::<f32>() / w.len() as f32;
    println!("mean abs error = {err:.4}");
    // Full Rust inference engines: candle (HF), mistral.rs, and llama.cpp bindings (llama-cpp-2 crate).
}
` },
  ],
  syntax: [
    ["Chunks", "[w[i:i+g] for i in range(0, len(w), g)]", "w.chunks(g)", ""],
    ["Cast float→int", "int(round(x))", "x.round() as i8", "<code>as</code> casts saturate for float→int in Rust."],
    ["HTTP POST JSON", "requests.post(url, json=…)", "reqwest::Client::new().post(url).json(&body)", ""],
  ],
  scenario: R`<div class="who">Scenario · a hospital that cannot send data to external APIs</div>
<p>Privacy rules forbid sending patient notes to cloud LLMs. You deploy an open model (e.g. a Qwen3 or GLM-class 30B MoE, or Llama) inside the hospital network, quantised to FP8 or 4-bit, served with vLLM behind an internal OpenAI-compatible endpoint, with LoRA fine-tuning on de-identified notes and RAG over clinical guidelines. Open weights are what make this possible; you also inherit responsibility for evaluation, safety filters and updates.</p>`,
  why: [
    ["Why did LLaMA 13B beat GPT-3 175B?", "<p>It was trained on many more tokens per parameter (≈77 vs 1.7) with better data and architecture tweaks, following Chinchilla's insight. GPT-3 was undertrained for its size.</p>"],
    ["Why does the KV cache dominate inference memory for long contexts?", "<p>For every token and every layer you store K and V vectors. Memory = 2 × layers × KV heads × head_dim × tokens × bytes. For long contexts and many concurrent users this exceeds the weights. GQA, MLA, KV quantisation and sparse attention all attack it.</p>"],
    ["Why can 4-bit quantisation work with little quality loss?", "<p>Weights are roughly normally distributed and redundant; per-group scales capture local ranges; a few salient channels can be protected; and errors are partly averaged out across many weights. Quality degrades more for small models and at 2–3 bits.</p>"],
    ["Why are open weights strategically important (including for countries)?", "<p>They allow sovereignty (run without a foreign API), privacy, customisation and research. They also complicate control of misuse. In 2025–26 Chinese labs used open weights to win global developer adoption, while US labs mostly kept frontier models closed (with exceptions like gpt-oss).</p>"],
  ],
  side: [
    { t: "Licences", d: "Apache 2.0 / MIT (truly open: Mistral 7B, Qwen, DeepSeek, GLM) vs custom licences with restrictions (Llama community licence). Read before shipping." },
    { t: "Model hubs", d: "Hugging Face Hub, ModelScope (Alibaba's Chinese hub). Learn to read model cards and config.json." },
    { t: "Local inference tools", d: "llama.cpp, Ollama, LM Studio, MLX (Apple), mistral.rs (Rust), ExLlamaV2/V3." },
  ],
});

ATLAS.add({
  id: "serving", era: "chat", year: 2023, order: 2,
  title: "Serving LLMs: KV cache, PagedAttention, batching and speculative decoding",
  short: "vLLM's PagedAttention treats the KV cache like virtual memory; continuous batching and speculative decoding make serving 10–20× cheaper.",
  tags: ["inference", "vLLM", "KV cache", "speculative decoding"],
  summary: "Training gets the headlines; inference is where the money goes. Autoregressive generation produces one token per forward pass, is memory-bandwidth-bound, and stores a growing KV cache per request. Berkeley's <b>vLLM</b> (2023) managed that cache in fixed-size pages like an operating system, nearly eliminating fragmentation and enabling 2–4× higher throughput. Combined with <b>continuous batching</b>, <b>prefix caching</b>, quantisation and <b>speculative decoding</b>, these techniques are why LLM prices fell ~100× in three years.",
  learn: R`
<h2>Two phases of generation</h2>
<ul><li><b>Prefill</b>: process the whole prompt in one parallel pass, filling the KV cache. Compute-bound. Determines <b>time to first token (TTFT)</b>.</li>
<li><b>Decode</b>: generate tokens one by one, each attending to the cached K/V. Memory-bound. Determines <b>time per output token (TPOT)</b> / tokens per second.</li></ul>
<h2>The KV cache</h2>
<p>Without caching, generating token t would recompute K and V for all previous t−1 tokens: O(n²) total. Caching makes each step O(n). Cost: memory. For Llama-3-70B (80 layers, 8 KV heads, head_dim 128, BF16): 2 × 80 × 8 × 128 × 2 bytes ≈ 320 KB per token, so a 128K-token context needs ~40 GB for one request.</p>
<h2>PagedAttention (vLLM)</h2>
<p>Old servers reserved a contiguous max-length buffer per request, wasting 60–80% of KV memory. vLLM splits the cache into fixed-size <b>blocks</b> (e.g. 16 tokens) allocated on demand, with a block table per sequence, exactly like OS virtual memory pages. Benefits: near-zero waste, <b>sharing</b> of blocks between sequences (parallel sampling, beam search, shared system prompts via copy-on-write), and many more concurrent requests.</p>
<h2>Continuous (in-flight) batching</h2>
<p>Static batching waits for the slowest sequence. Continuous batching (Orca, 2022) inserts new requests and removes finished ones at every decode step, keeping the GPU full.</p>
<h2>Prefix caching</h2>
<p>Many requests share long prefixes (system prompt, documents, conversation history). Cache their KV blocks and reuse them. API providers pass this on as <b>cached-input pricing</b> (often 10× cheaper), which is why prompt structure (stable prefix first) affects your bill.</p>
<h2>Speculative decoding</h2>
<p>A small <b>draft</b> model proposes k tokens; the big model verifies all k in one forward pass (like prefill), accepting the longest correct prefix using a rejection-sampling rule that <mark>preserves the big model's exact output distribution</mark>. 2–3× faster decoding. Variants: Medusa heads, EAGLE, and <b>multi-token prediction</b> heads built into models (DeepSeek-V3, GLM-5, Qwen3-Next, MiniMax).</p>
<h2>Disaggregated serving (2024–26)</h2>
<p>Run prefill and decode on different GPU pools (they have different bottlenecks) and transfer the KV cache between them (Mooncake by Moonshot AI, DistServe, NVIDIA Dynamo). MoE models add <b>expert parallelism</b> across many GPUs (DeepSeek's inference system, open-sourced in 2025 as part of their 'Open Source Week').</p>
<h2>The serving engine landscape</h2>
<table><thead><tr><th>Engine</th><th>Strength</th></tr></thead><tbody>
<tr><td>vLLM</td><td>Default open-source server; huge model coverage, OpenAI-compatible API</td></tr>
<tr><td>SGLang</td><td>RadixAttention prefix cache, structured outputs, fast for agents; used for DeepSeek/Kimi/GLM deployments</td></tr>
<tr><td>TensorRT-LLM / Dynamo</td><td>NVIDIA-optimised, highest throughput on NVIDIA</td></tr>
<tr><td>llama.cpp / Ollama</td><td>CPU, Apple silicon, edge</td></tr>
<tr><td>Hugging Face TGI</td><td>Rust router + Python model server (now in maintenance mode)</td></tr>
<tr><td>mistral.rs, Candle</td><td>Pure Rust inference</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>OS ideas for AI memory.</b> Paging the KV cache unlocked high-concurrency serving and is now standard in every engine.",
    "<b>Lossless acceleration.</b> Speculative decoding speeds generation without changing outputs, and multi-token prediction built it into model architectures.",
  ],
  papers: [
    { title: "Efficient Memory Management for Large Language Model Serving with PagedAttention (vLLM)", authors: "W. Kwon, Z. Li, S. Zhuang, et al.", venue: "SOSP", year: 2023, url: "https://arxiv.org/abs/2309.06180",
      core: ["KV cache fragmentation analysis", "Block tables and on-demand allocation", "Copy-on-write sharing", "2–4× throughput vs prior systems"],
      helped: "Became the standard open-source LLM server." },
    { title: "Fast Inference from Transformers via Speculative Decoding", authors: "Y. Leviathan, M. Kalman, Y. Matias", venue: "ICML", year: 2023, url: "https://arxiv.org/abs/2211.17192",
      core: ["Draft-then-verify", "Speculative sampling preserves the target distribution", "2–3× speedups"],
      helped: "Standard technique in production serving." },
    { title: "Orca: A Distributed Serving System for Transformer-Based Generative Models", authors: "G.-I. Yu, J. S. Jeong, et al.", venue: "OSDI", year: 2022, url: "https://www.usenix.org/conference/osdi22/presentation/yu",
      core: ["Iteration-level scheduling (continuous batching)", "Selective batching"],
      helped: "Introduced continuous batching." },
    { title: "SGLang: Efficient Execution of Structured Language Model Programs", authors: "L. Zheng, L. Yin, Z. Xie, et al.", venue: "NeurIPS", year: 2024, url: "https://arxiv.org/abs/2312.07104",
      core: ["RadixAttention for automatic KV reuse", "Compressed finite-state machines for structured decoding"],
      helped: "A leading serving engine, especially for agent workloads." },
    { title: "Mooncake: A KVCache-centric Disaggregated Architecture for LLM Serving", authors: "R. Qin, Z. Li, W. He, et al. (Moonshot AI)", venue: "FAST 2025", year: 2024, url: "https://arxiv.org/abs/2407.00079",
      core: ["Prefill/decode disaggregation", "Distributed KV cache pool across CPU/DRAM/SSD", "Serving Kimi at scale"],
      helped: "Showed how a Chinese lab served long-context Kimi efficiently; widely studied." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Prompt", s: "1,000 tokens" }, { t: "Prefill", s: "parallel, compute-bound", c: "acc" }, { t: "KV cache", s: "paged blocks", c: "hi" }, { t: "Decode step", s: "1 token, memory-bound", c: "vio" }, { t: "Output token", c: "alt" }], { loop: "append token's K,V to cache and repeat" }), caption: "Prefill fills the cache once; decode reads the whole cache for every new token." },
  ],
  code: [
    { title: "Greedy generation with and without a KV cache", intro: "See the difference in work: with the cache, each step only processes the newest token.",
      py: R`
import torch, time
from transformers import AutoModelForCausalLM, AutoTokenizer
name = "Qwen/Qwen3-0.6B"
tok, model = AutoTokenizer.from_pretrained(name), AutoModelForCausalLM.from_pretrained(name)
ids = tok("The KV cache is", return_tensors="pt").input_ids

@torch.no_grad()
def generate(ids, n, use_cache):
    past, out = None, ids
    for _ in range(n):
        inp = out[:, -1:] if (use_cache and past is not None) else out   # only the new token
        r = model(inp, past_key_values=past, use_cache=use_cache)
        past = r.past_key_values if use_cache else None
        nxt = r.logits[:, -1].argmax(-1, keepdim=True)
        out = torch.cat([out, nxt], 1)
    return out

for c in (False, True):
    t = time.time(); o = generate(ids, 64, c); print("cache" if c else "no cache", round(time.time() - t, 2), "s")
print(tok.decode(o[0]))

# Serving: run "vllm serve Qwen/Qwen3-8B", then use any OpenAI client against http://localhost:8000/v1
`,
      rs: R`
/// A toy paged KV-cache allocator: the core data structure of vLLM.
struct BlockAllocator { free: Vec<usize> }
struct Sequence { block_table: Vec<usize>, len: usize }
const BLOCK: usize = 16;

impl BlockAllocator {
    fn new(n_blocks: usize) -> Self { Self { free: (0..n_blocks).rev().collect() } }
    fn append_token(&mut self, seq: &mut Sequence) -> Result<(), &'static str> {
        if seq.len % BLOCK == 0 {                       // current block full -> allocate a new page
            let b = self.free.pop().ok_or("out of KV memory: preempt or queue the request")?;
            seq.block_table.push(b);
        }
        seq.len += 1;
        Ok(())
    }
    fn release(&mut self, seq: Sequence) { self.free.extend(seq.block_table); }
}

fn main() {
    let mut alloc = BlockAllocator::new(8);              // 8 pages x 16 tokens
    let mut a = Sequence { block_table: vec![], len: 0 };
    let mut b = Sequence { block_table: vec![], len: 0 };
    for _ in 0..40 { alloc.append_token(&mut a).unwrap(); }
    for _ in 0..20 { alloc.append_token(&mut b).unwrap(); }
    println!("a pages {:?}, b pages {:?}, free {}", a.block_table, b.block_table, alloc.free.len());
    alloc.release(a);
    println!("after finishing a: free {}", alloc.free.len());
}
` },
  ],
  syntax: [
    ["Option → Result", "if not free: raise …", "self.free.pop().ok_or(\"…\")?", ""],
    ["Move semantics", "(objects are references)", "fn release(&mut self, seq: Sequence)", "Passing <code>seq</code> by value moves it; the caller can't use it after: the compiler prevents use-after-free of a released sequence."],
  ],
  scenario: R`<div class="who">Scenario · cutting an inference bill in half</div>
<p>Your chatbot on a 70B model costs too much. Profiling shows long shared system prompts and 85% decode time. Actions: (1) move to an MoE or smaller model distilled for your task; (2) FP8 weights and FP8 KV cache; (3) put the stable system prompt first and enable prefix caching; (4) turn on speculative decoding with a small draft or the model's MTP head; (5) tune max batch size against your latency SLO (TTFT p95 &lt; 1 s). Measure tokens/s/GPU and cost per 1K requests before and after each change.</p>`,
  why: [
    ["Why is decoding memory-bound while prefill is compute-bound?", "<p>Prefill processes many tokens per weight read (high arithmetic intensity). Decode processes one token per sequence per step, so the GPU reads all weights and cache to do little maths. Batching many sequences raises intensity.</p>"],
    ["Why does PagedAttention reduce waste so dramatically?", "<p>You do not know in advance how long a response will be. Contiguous allocation must reserve the maximum. Paging allocates 16 tokens at a time, so waste is at most one partial block per sequence.</p>"],
    ["Why does speculative decoding not change the output distribution?", "<p>Each draft token is accepted with probability min(1, p_target/p_draft), and on rejection a token is sampled from a corrected residual distribution. The maths guarantees samples are distributed exactly as from the target model.</p>"],
    ["Why do API providers charge less for cached input tokens?", "<p>Prefix-cached tokens skip prefill computation; the provider reuses stored KV blocks. Structuring prompts with stable content first maximises cache hits.</p>"],
  ],
  side: [
    { t: "Latency metrics", d: "TTFT, TPOT/ITL, throughput (tokens/s), goodput under SLO, p50/p95/p99. Load-test with realistic prompt/response lengths." },
    { t: "Hardware for inference", d: "Memory bandwidth (HBM3e), capacity, and interconnect decide performance; specialised chips (Groq LPU, Cerebras, AWS Inferentia/Trainium, Huawei Ascend)." },
  ],
});
})();
