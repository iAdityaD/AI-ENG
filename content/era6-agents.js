/* Era 6: 2024 – 2026 */
(function () {
const R = String.raw;

ATLAS.add({
  id: "moe-longctx", era: "agents", year: 2024, order: 0, major: true,
  title: "Mixture-of-experts and million-token context",
  short: "Mixtral and DeepSeek make sparse MoE the default for frontier models; DeepSeek's MLA shrinks the KV cache; RoPE scaling and Gemini 1.5 push context to 1M tokens.",
  tags: ["MoE", "MLA", "RoPE", "long context", "DeepSeek-V3"],
  summary: "How do you add knowledge without adding cost per token? <b>Mixture-of-experts</b>: replace each feed-forward layer with many 'expert' FFNs and a router that sends each token to only a few. Mixtral 8×7B (Dec 2023) showed open MoE works; <b>DeepSeek-V2</b> (May 2024) and <b>DeepSeek-V3</b> (Dec 2024, 671B total / 37B active) added fine-grained experts, shared experts, <b>Multi-head Latent Attention</b> and FP8 training, reaching GPT-4o-level quality for a reported ~$5.6M final training run. Meanwhile Gemini 1.5 (Feb 2024) read 1M tokens. <mark>By 2026 virtually every frontier model, open or closed, is a sparse MoE with 128K–1M+ context.</mark>",
  learn: R`
<h2>Sparse mixture-of-experts</h2>
<p>An MoE layer has E expert FFNs and a router (a linear layer + softmax). For each token, pick the top-k experts (k = 1–8), run only those, and combine outputs weighted by router scores. Total parameters grow with E, but compute per token grows only with k. Historical line: Jacobs et al. 1991 → Shazeer et al. 2017 (sparsely-gated MoE, 137B params with LSTMs) → GShard 2020 → Switch Transformer 2021 (k = 1, 1.6T params) → Mixtral 2023 → DeepSeekMoE 2024.</p>
<h2>The hard parts</h2>
<ul><li><b>Load balancing</b>: routers collapse onto a few experts. Classic fix: an auxiliary loss rewarding uniform usage. DeepSeek-V3's <b>auxiliary-loss-free</b> balancing instead adds a per-expert bias to routing scores, nudged up for underused experts and down for overused ones, avoiding the quality hit of an aux loss.</li>
<li><b>Communication</b>: experts live on different GPUs; tokens must be shuffled (all-to-all). DeepSeek open-sourced DeepEP (2025) for this.</li>
<li><b>Memory</b>: all experts must be loaded even though few are used, so MoE is memory-heavy but compute-light.</li></ul>
<h2>DeepSeekMoE design (now copied widely)</h2>
<p><b>Fine-grained experts</b>: many small experts (V3: 256 routed, 8 active) give more combinations and specialisation. <b>Shared experts</b>: 1 expert always active captures common knowledge so routed experts specialise. Kimi K2 (384 experts), Qwen3 MoE, GLM-4.5/5 and MiniMax M2 use similar designs.</p>
<h2>Multi-head Latent Attention (MLA)</h2>
<p>Instead of caching full K and V per head, MLA caches a small <b>compressed latent</b> vector per token (e.g. 512 dims) and reconstructs K and V from it with up-projections that can be absorbed into the query/output projections at inference. KV cache shrinks by ~93% vs standard MHA in DeepSeek-V2's report, with quality equal or better. A decoupled RoPE component handles positions. Kimi K2 and other models adopted MLA.</p>
<h2>Long context: RoPE and its extensions</h2>
<p><b>Rotary position embedding</b> (Su et al. 2021, from Zhuiyi Technology in Shenzhen) rotates pairs of query/key dimensions by an angle proportional to position, so the dot product q·k depends only on relative position. Extending context beyond training length uses <b>position interpolation</b> (2023), <b>NTK-aware scaling</b> and <b>YaRN</b> (2023), plus continued training on long documents. Long-context quality is tested with "needle in a haystack" and harder suites (RULER, LongBench, MRCR).</p>
<h2>DeepSeek-V3's other ingredients</h2>
<ul><li><b>Multi-token prediction (MTP)</b>: an extra module predicts the token after next, densifying the training signal and enabling speculative decoding.</li>
<li><b>FP8 mixed-precision training</b> at 671B scale with fine-grained (tile/block-wise) scaling.</li>
<li><b>DualPipe</b> pipeline parallelism overlapping compute and communication.</li>
<li>14.8T training tokens; 2.788M H800 GPU-hours for the full training (the widely quoted ~$5.6M excludes research, ablations and hardware costs).</li></ul>`,
  breakthroughs: [
    "<b>Sparse activation at scale.</b> MoE decoupled 'knowledge capacity' (total params) from 'cost per token' (active params), the main reason 2025–26 models reach 1–3T parameters while staying affordable.",
    "<b>Efficiency under constraints.</b> MLA, FP8 and aux-loss-free MoE came from a Chinese lab working with export-restricted H800s, showing algorithmic efficiency can substitute for raw compute.",
  ],
  papers: [
    { title: "Outrageously Large Neural Networks: The Sparsely-Gated Mixture-of-Experts Layer", authors: "N. Shazeer, A. Mirhoseini, K. Maziarz, et al.", venue: "ICLR", year: 2017, url: "https://arxiv.org/abs/1701.06538",
      core: ["Noisy top-k gating", "Load-balancing losses", "Thousands of experts between LSTM layers"],
      helped: "Modern sparse MoE starts here." },
    { title: "Switch Transformers: Scaling to Trillion Parameter Models", authors: "W. Fedus, B. Zoph, N. Shazeer", venue: "JMLR", year: 2021, url: "https://arxiv.org/abs/2101.03961",
      core: ["Top-1 routing", "Capacity factor", "Selective precision, 1.6T params"],
      helped: "Showed MoE scales stably in Transformers." },
    { title: "Mixtral of Experts", authors: "A. Q. Jiang, A. Sablayrolles, A. Roux, et al.", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2401.04088",
      core: ["8 experts, top-2 routing per layer", "47B total / 13B active", "Matches Llama 2 70B / GPT-3.5"],
      helped: "Brought MoE to open weights." },
    { title: "DeepSeek-V2: A Strong, Economical, and Efficient Mixture-of-Experts Language Model", authors: "DeepSeek-AI", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2405.04434",
      core: ["Multi-head Latent Attention (MLA)", "DeepSeekMoE: fine-grained + shared experts", "236B total / 21B active, 128K context", "42.5% training cost saving, 93% smaller KV cache vs DeepSeek 67B"],
      helped: "Triggered China's 2024 API price war and introduced MLA." },
    { title: "DeepSeek-V3 Technical Report", authors: "DeepSeek-AI", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2412.19437",
      core: ["671B total / 37B active MoE", "Auxiliary-loss-free load balancing", "Multi-token prediction", "FP8 training framework, DualPipe", "2.788M H800 GPU-hours"],
      helped: "Open model matching top closed models at a fraction of the cost; base of DeepSeek-R1." },
    { title: "RoFormer: Enhanced Transformer with Rotary Position Embedding", authors: "J. Su, Y. Lu, S. Pan, A. Murtadha, B. Wen, Y. Liu", venue: "Neurocomputing", year: 2021, url: "https://arxiv.org/abs/2104.09864",
      core: ["Rotation matrices encode absolute position", "Dot product depends on relative position", "Long-term decay property"],
      helped: "The position encoding used by nearly every LLM." },
    { title: "Gemini 1.5: Unlocking multimodal understanding across millions of tokens of context", authors: "Gemini Team, Google", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2403.05530",
      core: ["Sparse MoE Transformer", "Up to 10M tokens in research, 1M–2M in production", "Near-perfect needle recall", "Learning a language (Kalamang) from a grammar book in context"],
      helped: "Made million-token context a product feature." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "token hidden state" }, { t: "Router", s: "softmax(W_r·h) → top-k", c: "hi" }, [{ t: "Shared expert", s: "always on", c: "vio" }, { t: "Expert 17", c: "acc" }, { t: "Expert 203", c: "acc" }, { t: "… 250+ idle experts", s: "not computed" }], { t: "Σ gᵢ·Eᵢ(h)", s: "weighted sum" }, { t: "output", c: "alt" }]), caption: "A DeepSeek-style MoE layer: one shared expert plus top-k routed experts per token. Total params huge, active params small." },
    { svg: D.flow([{ t: "h (token)" }, { t: "down-project", s: "W_DKV", c: "acc" }, { t: "c_KV latent", s: "cached (small)", c: "hi" }, [{ t: "up-project → K" }, { t: "up-project → V" }], { t: "attention", c: "alt" }]), caption: "Multi-head Latent Attention: cache a compressed latent per token instead of full per-head K and V." },
  ],
  code: [
    { title: "A top-k MoE layer with shared expert", intro: "Readable (not fast) implementation of routing, gating and the load-balance signal. Production code groups tokens by expert and uses fused kernels.",
      py: R`
import torch, torch.nn as nn, torch.nn.functional as F

class Expert(nn.Module):
    def __init__(self, d, h):
        super().__init__(); self.g, self.u, self.d = nn.Linear(d, h, bias=False), nn.Linear(d, h, bias=False), nn.Linear(h, d, bias=False)
    def forward(self, x): return self.d(F.silu(self.g(x)) * self.u(x))   # SwiGLU

class MoE(nn.Module):
    def __init__(self, d=256, h=512, n_experts=16, k=2):
        super().__init__()
        self.experts = nn.ModuleList(Expert(d, h) for _ in range(n_experts))
        self.shared = Expert(d, h)
        self.router = nn.Linear(d, n_experts, bias=False)
        self.register_buffer("bias", torch.zeros(n_experts))   # DeepSeek-V3 style balance bias
        self.k = k
    def forward(self, x):                        # x: (tokens, d)
        scores = torch.sigmoid(self.router(x))   # V3 uses sigmoid affinities
        topk = torch.topk(scores + self.bias, self.k, dim=-1).indices    # bias only affects selection
        gates = torch.gather(scores, 1, topk)
        gates = gates / gates.sum(-1, keepdim=True)
        out = self.shared(x)
        for slot in range(self.k):
            for e in topk[:, slot].unique():
                mask = topk[:, slot] == e
                out[mask] += gates[mask, slot, None] * self.experts[e](x[mask])
        load = torch.bincount(topk.flatten(), minlength=len(self.experts)).float()
        with torch.no_grad():                    # aux-loss-free balancing: push bias toward even load
            self.bias += 1e-3 * torch.sign(load.mean() - load)
        return out

moe = MoE(); x = torch.randn(64, 256)
print(moe(x).shape, "active experts per token:", moe.k, "+ shared")
`,
      rs: R`
/// Top-k routing with renormalised gates, the heart of an MoE layer.
fn route(scores: &[f32], bias: &[f32], k: usize) -> Vec<(usize, f32)> {
    let mut idx: Vec<usize> = (0..scores.len()).collect();
    idx.sort_by(|&a, &b| (scores[b] + bias[b]).partial_cmp(&(scores[a] + bias[a])).unwrap());
    let chosen = &idx[..k];
    let total: f32 = chosen.iter().map(|&e| scores[e]).sum();
    chosen.iter().map(|&e| (e, scores[e] / total)).collect()
}

/// RoPE: rotate each (even, odd) pair of a query/key vector by pos * theta_i.
fn rope(x: &mut [f32], pos: usize, base: f32) {
    let d = x.len();
    for i in (0..d).step_by(2) {
        let theta = (pos as f32) * base.powf(-(i as f32) / d as f32);
        let (s, c) = theta.sin_cos();
        let (a, b) = (x[i], x[i + 1]);
        x[i] = a * c - b * s;
        x[i + 1] = a * s + b * c;
    }
}

fn main() {
    let scores = [0.1, 0.7, 0.05, 0.6, 0.3];
    let bias = [0.0, 0.0, 0.0, 0.0, 0.2];
    println!("routed to {:?}", route(&scores, &bias, 2));
    let mut q = vec![1.0, 0.0, 1.0, 0.0];
    rope(&mut q, 3, 10_000.0);
    println!("rope(q, pos=3) = {:?}", q);
}
` },
  ],
  syntax: [
    ["topk", "torch.topk(x, k)", "sort indices by score, take ..k", "Candle: <code>x.arg_sort_last_dim(false)?</code> then narrow."],
    ["sin and cos together", "math.sin(t), math.cos(t)", "let (s, c) = t.sin_cos();", ""],
  ],
  scenario: R`<div class="who">Scenario · choosing between a dense 32B and an MoE 235B-A22B for self-hosting</div>
<p>Both cost roughly the same compute per token (32B vs 22B active), but the MoE needs ~8× more GPU memory to hold all experts. If you have 8 GPUs and high traffic, the MoE gives better quality per FLOP and expert parallelism keeps GPUs busy. If you have one GPU, the dense model (or a small MoE like 30B-A3B) is the practical choice. Always compute: memory for weights + KV cache at your context length × concurrency.</p>`,
  why: [
    ["Why does MoE give more quality per FLOP?", "<p>Different tokens need different knowledge. Routing lets each token use specialised parameters, so the model stores far more knowledge while each token pays for only a few experts. Scaling studies show MoE reaches a given loss with several times less training compute than dense models.</p>"],
    ["Why is load balancing necessary?", "<p>Without it, the router's early preferences become self-reinforcing: popular experts get better and get more tokens, others starve. Unbalanced experts also overload some GPUs while others idle.</p>"],
    ["Why does RoPE make attention depend on relative position?", "<p>Rotating q by angle mθ and k by nθ gives q·k proportional to cos((m−n)θ) terms, so the score depends on m−n. Relative position generalises better and supports length extrapolation tricks.</p>"],
    ["Why might a 1M-token model still answer worse at 900K tokens than at 10K?", "<p>Attention dilutes over many tokens, training contains few truly long documents, and position extrapolation is imperfect. Long-context benchmarks often show degradation ('context rot') even when needle tests pass. Put the most important information near the question and use retrieval for huge corpora.</p>"],
  ],
  side: [
    { t: "Expert parallelism & all-to-all", d: "How tokens move between GPUs; read DeepSeek's DeepEP and the Megatron-Core MoE docs." },
    { t: "The DeepSeek price war (May 2024)", d: "DeepSeek-V2 priced at ~¥1 per million input tokens forced ByteDance, Alibaba, Baidu, Zhipu and Moonshot to cut prices sharply." },
  ],
});

ATLAS.add({
  id: "reasoning", era: "agents", year: 2024, order: 1, date: "Sep 2024 · Jan 2025", major: true,
  title: "Reasoning models: o1, DeepSeek-R1 and test-time compute",
  short: "OpenAI's o1 is trained with RL to think at length before answering; DeepSeek-R1 openly shows that pure RL with verifiable rewards (GRPO) produces long chain-of-thought reasoning.",
  tags: ["reasoning", "RL", "GRPO", "test-time compute", "DeepSeek-R1"],
  summary: "Pre-training scaling was slowing (data is finite). A second scaling axis appeared: <b>test-time compute</b>. OpenAI's o1 (12 Sep 2024) was trained with reinforcement learning to produce long hidden chains of thought; accuracy rose smoothly with both RL training compute and thinking time. On 20 January 2025 DeepSeek released <b>R1</b> under the MIT licence with a paper showing <b>R1-Zero</b>: RL directly on a base model with rule-based rewards (correct answer + format) made the model spontaneously learn to reflect, backtrack and verify, the 'aha moment'. R1 matched o1 on maths and code; the DeepSeek app topped the US App Store and Nvidia lost ~$590B of market value in one day.",
  learn: R`
<h2>Two ways to spend compute</h2>
<p><b>Train-time</b>: bigger models, more data. <b>Test-time</b>: let the model think longer per question, sample many answers, verify, search. o1 showed a log-linear relationship between thinking tokens and accuracy on AIME maths. Snell et al. (2024) showed optimally allocated test-time compute can beat a 14× larger model on some problems.</p>
<h2>RL with verifiable rewards (RLVR)</h2>
<p>For maths (check the final number), code (run unit tests), and logic puzzles, reward can be computed by a program: no human labels, no learned reward model to hack. The policy generates a long reasoning chain + answer; reward = 1 if correct. Over training, responses get longer and the model learns strategies: decomposition, trying alternatives, checking work.</p>
<h2>GRPO (Group Relative Policy Optimization)</h2>
<p>Introduced in DeepSeekMath (Feb 2024). For each prompt, sample a group of G answers (e.g. 16). Each answer's <b>advantage</b> is its reward normalised within the group: <code>Aᵢ = (rᵢ − mean(r)) / std(r)</code>. Optimise a PPO-style clipped objective with a KL penalty to a reference model. <mark>No value/critic network</mark>, which halves memory compared with PPO and is simpler. GRPO and variants (DAPO, Dr. GRPO, GSPO from Qwen, CISPO from MiniMax) became the standard reasoning-RL algorithms of 2025.</p>
<h2>The R1 pipeline</h2>
<ol><li><b>R1-Zero</b>: GRPO on DeepSeek-V3-Base with accuracy + format rewards only. Strong reasoning emerges, but output mixes languages and is hard to read.</li>
<li><b>Cold start</b>: SFT on a few thousand curated long-CoT examples for readability.</li>
<li><b>Reasoning RL</b> with a language-consistency reward.</li>
<li><b>Rejection sampling + SFT</b> on ~800K samples (reasoning + general).</li>
<li><b>Final RL</b> for helpfulness and harmlessness across all prompts.</li>
<li><b>Distillation</b>: fine-tune Qwen and Llama models (1.5B–70B) on R1 outputs; small distilled models beat much bigger non-reasoning ones.</li></ol>
<h2>The 2025 reasoning wave</h2>
<p>Kimi k1.5 (same day as R1, with long-context RL and its own report), QwQ-32B and Qwen3 with switchable thinking (Apr 2025), Claude 3.7 Sonnet's hybrid reasoning (Feb 2025), Gemini 2.5 thinking models (Mar 2025), o3/o4-mini with tool use inside reasoning (Apr 2025), GPT-5's router between fast and thinking modes (Aug 2025), Kimi K2 Thinking (Nov 2025) doing hundreds of sequential tool calls, and DeepSeek V3.2-Speciale (Dec 2025) reaching gold-medal level on olympiad maths. By 2026, 'thinking' with adjustable effort (low → max) is standard in every frontier API.</p>
<h2>Open questions you will meet</h2>
<ul><li>Does RL create new abilities or mainly sharpen ones latent in the base model? (Evidence: pass@k of base models at large k is often high.)</li>
<li>Overthinking: thousands of tokens on easy questions. Solutions: effort controls, length penalties, adaptive thinking.</li>
<li>Monitorability: chains of thought help humans and monitors detect misbehaviour, if training does not teach models to hide it.</li></ul>`,
  breakthroughs: [
    "<b>A new scaling law: thinking time.</b> Accuracy scales with tokens spent reasoning at inference, giving a second axis beyond model size.",
    "<b>Pure RL can teach reasoning.</b> DeepSeek-R1-Zero showed self-verification and reflection emerge from outcome rewards alone, and published the recipe openly.",
  ],
  papers: [
    { title: "Learning to Reason with LLMs (o1)", authors: "OpenAI", venue: "Blog / system card", year: 2024, url: "https://openai.com/index/learning-to-reason-with-llms/",
      core: ["Large-scale RL to produce chains of thought", "Performance scales with train-time RL and test-time thinking", "AIME, Codeforces and GPQA results", "Hidden chain-of-thought and monitoring rationale"],
      helped: "Started the reasoning-model era." },
    { title: "DeepSeek-R1: Incentivizing Reasoning Capability in LLMs via Reinforcement Learning", authors: "DeepSeek-AI", venue: "arXiv (later Nature, 2025)", year: 2025, url: "https://arxiv.org/abs/2501.12948",
      core: ["R1-Zero: RL without SFT, emergent 'aha moment'", "Multi-stage pipeline with cold-start data", "Rule-based accuracy and format rewards", "Distillation into Qwen/Llama dense models"],
      helped: "Open-sourced frontier reasoning; reshaped global perception of Chinese AI and of the cost of frontier models." },
    { title: "DeepSeekMath: Pushing the Limits of Mathematical Reasoning in Open Language Models (GRPO)", authors: "Z. Shao, P. Wang, Q. Zhu, et al.", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2402.03300",
      core: ["120B-token maths corpus mined from Common Crawl", "Group Relative Policy Optimization", "Unified view of SFT, RFT, DPO, PPO, GRPO"],
      helped: "Introduced the RL algorithm used by most open reasoning models." },
    { title: "Kimi k1.5: Scaling Reinforcement Learning with LLMs", authors: "Kimi Team (Moonshot AI)", venue: "arXiv", year: 2025, url: "https://arxiv.org/abs/2501.12599",
      core: ["Long-context (128K) RL", "Partial rollouts", "Long-to-short CoT methods"],
      helped: "Parallel independent Chinese reasoning recipe released the same day as R1." },
    { title: "Let's Verify Step by Step", authors: "H. Lightman, V. Kosaraju, Y. Burda, et al.", venue: "ICLR 2024", year: 2023, url: "https://arxiv.org/abs/2305.20050",
      core: ["Process reward models (PRMs) vs outcome reward models", "PRM800K dataset of step-level labels"],
      helped: "Shaped thinking about verifying reasoning steps." },
    { title: "Scaling LLM Test-Time Compute Optimally can be More Effective than Scaling Model Parameters", authors: "C. Snell, J. Lee, K. Xu, A. Kumar", venue: "arXiv", year: 2024, url: "https://arxiv.org/abs/2408.03314",
      core: ["Compute-optimal allocation of inference compute", "Revision vs parallel search with verifiers", "Difficulty-adaptive strategies"],
      helped: "Formalised the test-time scaling trade-off." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Prompt", s: "maths / code task" }, [{ t: "answer 1 ✓" }, { t: "answer 2 ✗" }, { t: "answer 3 ✓" }, { t: "… answer G" }], { t: "Verifier", s: "check answer / run tests", c: "hi" }, { t: "Group-normalised advantages", s: "Aᵢ = (rᵢ − μ)/σ", c: "acc" }, { t: "Policy update", s: "clipped, KL to ref", c: "alt" }]), caption: "GRPO: sample a group, score with a verifier, compare each answer with its siblings, update the policy. No critic network needed." },
  ],
  charts: [
    C.line({ title: "Test-time scaling (illustrative)", sub: "Accuracy vs thinking budget for a reasoning model, shaped like o1's published AIME curve: roughly linear in log(tokens). Illustrative numbers, not a specific model.", fmtY: (v) => Math.round(v) + "%", yLabel: "Accuracy", ymin: 0, ymax: 92, xstep: 1, fmtX: (e) => "2^" + e,
      series: [{ name: "Accuracy", points: [[9, 22], [10, 34], [11, 47], [12, 58], [13, 69], [14, 77], [15, 83]].map(([e, y]) => ({ x: e, y, label: "2^" + e + " thinking tokens" })) }] }),
  ],
  code: [
    { title: "GRPO from scratch on a toy task", intro: "Policy = a tiny categorical over answers to 'what is 3+4?'. Reward = 1 if correct. You will see probability mass move to '7' using only group-relative advantages. Then the same loss is used for LLMs with log-probs of whole responses.",
      py: R`
import torch
answers = ["5", "6", "7", "8"]
logits = torch.zeros(4, requires_grad=True)            # the 'policy'
opt = torch.optim.Adam([logits], lr=0.1)
reward = lambda a: 1.0 if a == "7" else 0.0

for step in range(60):
    probs = torch.softmax(logits, 0)
    group = torch.multinomial(probs, 16, replacement=True)          # G = 16 samples
    r = torch.tensor([reward(answers[i]) for i in group])
    adv = (r - r.mean()) / (r.std() + 1e-6)                          # group-relative advantage
    logp = torch.log_softmax(logits, 0)[group]
    loss = -(logp * adv).mean()                                      # (no clipping/KL for brevity)
    opt.zero_grad(); loss.backward(); opt.step()
print({a: round(p, 3) for a, p in zip(answers, torch.softmax(logits, 0).tolist())})

# Real LLM GRPO with TRL:
# from trl import GRPOTrainer, GRPOConfig
# def correct(completions, answer, **kw): return [1.0 if a in c else 0.0 for c, a in zip(completions, answer)]
# GRPOTrainer(model="Qwen/Qwen3-1.7B", reward_funcs=[correct], train_dataset=gsm8k, args=GRPOConfig(num_generations=8)).train()
`,
      rs: R`
/// A verifiable reward function for maths answers: the kind of 'environment' RLVR needs.
fn extract_boxed(text: &str) -> Option<&str> {
    let start = text.rfind("\\boxed{")? + 7;
    let end = text[start..].find('}')? + start;
    Some(text[start..end].trim())
}

fn reward(completion: &str, gold: &str) -> f64 {
    let fmt_ok = completion.contains("</think>");                  // format reward
    match extract_boxed(completion) {
        Some(ans) if ans == gold => 1.0 + if fmt_ok { 0.1 } else { 0.0 },
        Some(_) => if fmt_ok { 0.1 } else { 0.0 },
        None => 0.0,
    }
}

fn main() {
    let outs = ["<think>3+4=7</think> \\boxed{7}", "<think>hmm</think> \\boxed{8}", "7"];
    for o in outs { println!("{:<40} -> {}", o, reward(o, "7")); }
}
` },
    { title: "Controlling reasoning effort through APIs", intro: "In 2026 every frontier API exposes a reasoning/effort knob. Higher effort = more thinking tokens = better on hard tasks, slower and costlier.",
      py: R`
from openai import OpenAI
c = OpenAI()
r = c.responses.create(model="gpt-5-mini", reasoning={"effort": "high"},
                       input="How many r's are in 'strawberry raspberry'? Show the count only.")
print(r.output_text, r.usage)    # usage shows reasoning tokens separately

# DeepSeek (OpenAI-compatible): model names and thinking switches vary by version; check the docs.
# Anthropic: thinking / effort parameters on messages.create; Qwen3: enable_thinking in chat template.
`,
      rs: R`
// Most providers return reasoning-token counts in the usage block; log them to track cost.
#[derive(serde::Deserialize, Debug)]
struct Usage { input_tokens: u64, output_tokens: u64 }
` },
  ],
  syntax: [
    ["Pattern guard", "if ans == gold: …", "Some(ans) if ans == gold => …", "Match arms with guards."],
    ["? on Option", "if x is None: return None", "let i = text.rfind(\"…\")?;", "The <code>?</code> operator also works on <code>Option</code>."],
  ],
  scenario: R`<div class="who">Scenario · when to pay for reasoning</div>
<p>Your app extracts invoice fields (easy) and also answers "why did our cloud bill jump 40%?" by reading billing exports (hard, multi-step). Route easy requests to a fast non-thinking model and hard ones to a reasoning model at medium/high effort, decided by a classifier or rules. Measure accuracy and cost per task, not per token: a reasoning model that solves a task in one try may be cheaper than three failed attempts by a cheap model.</p>`,
  why: [
    ["Why do verifiable rewards work better than learned reward models for reasoning?", "<p>A program checking a maths answer or running tests cannot be flattered or fooled by style, so the model cannot easily hack it. Learned reward models have blind spots that RL exploits over long training.</p>"],
    ["Why does GRPO not need a value network?", "<p>The value network in PPO estimates expected reward to compute advantages. GRPO estimates it empirically from the group of answers to the same prompt: the group mean is the baseline. That costs extra samples but saves a whole model in memory.</p>"],
    ["Why did responses get longer during R1-Zero's RL training?", "<p>Longer reasoning (re-checking, trying alternatives) increased the chance of a correct answer, so RL reinforced it. Length was not rewarded directly; it emerged as an instrumental strategy.</p>"],
    ["Why did DeepSeek-R1 shake markets?", "<p>It matched a frontier closed model at a claimed fraction of the cost, with open weights under MIT licence, from a lab facing chip export controls. It challenged assumptions that frontier AI requires the biggest GPU clusters and that US labs had a durable lead.</p>"],
    ["Why can distillation transfer reasoning to small models so effectively?", "<p>The large model's long, correct reasoning traces are high-quality supervised data that show the steps, not just answers. Small models imitate the process. But distilled models usually plateau below what RL on a strong base can reach.</p>"],
  ],
  side: [
    { t: "Benchmarks for reasoning", d: "GSM8K → MATH → AIME/HMMT → FrontierMath, Humanity's Last Exam (2025), ARC-AGI-1/2/3, GPQA-Diamond, LiveCodeBench, Codeforces Elo." },
    { t: "RL infrastructure", d: "Rollout generation dominates cost; frameworks: verl, OpenRLHF, TRL, slime (Zhipu), AReaL (Ant Group); async RL and partial rollouts." },
  ],
});

ATLAS.add({
  id: "agents-mcp", era: "agents", year: 2025, order: 0, date: "Oct 2024 – 2026", major: true,
  title: "Agents: tool use, MCP, computer use and coding agents",
  short: "Models gain the ability to operate computers, call any tool through the Model Context Protocol, and work autonomously for hours as coding and research agents.",
  tags: ["agents", "MCP", "computer use", "coding agents", "multi-agent"],
  summary: "An agent is an LLM using tools in a loop to achieve a goal. 2024–26 turned this from demos into products: Anthropic's <b>computer use</b> (Oct 2024) let a model see screenshots and control mouse and keyboard; the <b>Model Context Protocol</b> (Nov 2024) standardised how applications give models tools and context, and was adopted by OpenAI, Google, Microsoft and most Chinese labs; deep-research agents (Dec 2024 – Feb 2025) wrote cited reports; and <b>coding agents</b> (Claude Code, OpenAI Codex, Gemini CLI, Cursor, Qwen Code, Kimi CLI) went from autocomplete to multi-hour autonomous engineering. In 2026, models like Kimi K2.5/K3 coordinate swarms of sub-agents. <mark>For an AI engineer in 2026, building reliable agents is the core job.</mark>",
  learn: R`
<h2>Anatomy of an agent</h2>
<ul><li><b>Model</b>: the policy that decides the next action (a reasoning model with tool-use training).</li>
<li><b>Tools</b>: functions with schemas (search, code execution, file edit, browser, database, APIs).</li>
<li><b>Context management</b>: system prompt, memory, retrieved documents, compaction/summarisation when the window fills, files as external memory.</li>
<li><b>Environment & sandbox</b>: where actions execute safely (containers, VMs, browser sandboxes).</li>
<li><b>Orchestration</b>: the loop, stopping criteria, retries, sub-agents, human approvals.</li>
<li><b>Evaluation & observability</b>: traces of every step, task-level success metrics.</li></ul>
<h2>The Model Context Protocol (MCP)</h2>
<p>Before MCP every app wired tools to every model differently (N×M integrations). MCP is a JSON-RPC protocol where <b>servers</b> expose <b>tools</b> (functions), <b>resources</b> (readable data) and <b>prompts</b> (templates), and <b>clients</b> (Claude, ChatGPT, IDEs, agents) connect to them over stdio or HTTP. Write one MCP server for your database and every compatible agent can use it. Late 2025 it moved to neutral governance under the Linux Foundation's Agentic AI Foundation. Related: Google's Agent2Agent (A2A) protocol for agents talking to agents, and AGENTS.md / skills files for repository instructions.</p>
<h2>Computer use and browser agents</h2>
<p>The model receives screenshots (and/or accessibility trees), outputs actions (click x,y; type; scroll), and observes the result. Benchmarks: OSWorld (desktop tasks), WebArena, BrowseComp. Accuracy on OSWorld went from ~15% (Oct 2024) to above 80–89% claimed by top models in late 2026.</p>
<h2>Coding agents</h2>
<p>SWE-bench (2023) asks models to resolve real GitHub issues; scores went from ~2% (2023) to ~80% on SWE-bench Verified by late 2025, after which harder suites (SWE-bench Pro, Terminal-Bench, FrontierSWE) took over. Coding agents read repositories, run tests, edit files and open pull requests. Chinese open models (Qwen3-Coder, Kimi K2, GLM-4.5/4.6/5, MiniMax M2, DeepSeek V3.1+) were explicitly trained for agentic coding and are often used inside these tools at lower cost.</p>
<h2>Design principles for reliable agents (what works in practice)</h2>
<ol><li>Start with the simplest thing: a single LLM call, then a fixed workflow (prompt chaining, routing, parallelisation), and only then an open-ended agent.</li>
<li>Invest in tool design: clear names, descriptions, examples, helpful error messages, and outputs sized for the context window.</li>
<li>Give the agent a way to check its work (tests, linters, validators, screenshots).</li>
<li>Manage context deliberately: summarise, store notes in files, spawn sub-agents with fresh context for sub-tasks.</li>
<li>Least privilege + human approval for irreversible actions; treat all tool output as untrusted (prompt injection).</li>
<li>Evaluate on realistic tasks end-to-end and read transcripts.</li></ol>
<h2>Multi-agent systems</h2>
<p>An orchestrator decomposes a task and delegates to sub-agents working in parallel (research, coding, testing), then merges results. Benefits: parallelism and context isolation. Costs: many more tokens, coordination failures. Kimi K2.5 (Jan 2026) introduced trained "agent swarm" behaviour; K2.6 (Apr 2026) reported coordinating up to ~300 sub-agents.</p>`,
  breakthroughs: [
    "<b>A standard interface between models and the world (MCP).</b> Tools became plug-and-play across models and apps, creating an ecosystem of thousands of servers.",
    "<b>Long-horizon autonomy.</b> Models trained with agentic RL can now execute hundreds of tool calls over hours, turning LLMs from assistants into workers.",
  ],
  papers: [
    { title: "Introducing the Model Context Protocol", authors: "Anthropic", venue: "Announcement + spec", year: 2024, url: "https://www.anthropic.com/news/model-context-protocol",
      core: ["Client–server architecture over JSON-RPC", "Tools, resources and prompts primitives", "stdio and HTTP transports", "Open spec and SDKs (Python, TypeScript, Rust, …)"],
      helped: "Became the de-facto standard for connecting agents to tools. Spec: modelcontextprotocol.io." },
    { title: "SWE-bench: Can Language Models Resolve Real-World GitHub Issues?", authors: "C. Jimenez, J. Yang, A. Wettig, et al.", venue: "ICLR 2024", year: 2023, url: "https://arxiv.org/abs/2310.06770",
      core: ["2,294 real issues from 12 Python repos", "Execution-based evaluation with tests", "Verified subset (2024) curated by humans"],
      helped: "The benchmark that drove the coding-agent race." },
    { title: "Introducing computer use, a new Claude 3.5 Sonnet, and Claude 3.5 Haiku", authors: "Anthropic", venue: "Announcement", year: 2024, url: "https://www.anthropic.com/news/3-5-models-and-computer-use",
      core: ["Screenshot-in, mouse/keyboard-out agent", "Public beta API"],
      helped: "First frontier model offering general computer control via API." },
    { title: "OSWorld: Benchmarking Multimodal Agents for Open-Ended Tasks in Real Computer Environments", authors: "T. Xie, D. Zhang, J. Chen, et al.", venue: "NeurIPS", year: 2024, url: "https://arxiv.org/abs/2404.07972",
      core: ["369 real desktop tasks across apps", "Execution-based checking"],
      helped: "Standard measure for computer-use agents." },
    { title: "Building effective agents", authors: "E. Schluntz, B. Zhang (Anthropic)", venue: "Engineering blog", year: 2024, url: "https://www.anthropic.com/engineering/building-effective-agents",
      core: ["Workflows vs agents", "Prompt chaining, routing, parallelisation, orchestrator-workers, evaluator-optimizer", "Tool design advice"],
      helped: "Widely used practical guide to agent architecture." },
    { title: "Kimi K2: Open Agentic Intelligence", authors: "Kimi Team (Moonshot AI)", venue: "arXiv", year: 2025, url: "https://arxiv.org/abs/2507.20534",
      core: ["1T total / 32B active MoE", "MuonClip optimizer (QK-clip for stability)", "Large-scale agentic data synthesis pipeline", "Joint RL with verifiable and self-critique rewards"],
      helped: "Open model built specifically for agentic tool use; template for later Chinese agentic models." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Agent host", s: "Claude / ChatGPT / IDE / your app", c: "acc" }, { t: "MCP client", s: "JSON-RPC" }, [{ t: "MCP server: GitHub", c: "vio" }, { t: "MCP server: Postgres", c: "vio" }, { t: "MCP server: your API", c: "vio" }], { t: "Real systems", c: "alt" }]), caption: "MCP: one protocol between any agent host and any tool server." },
    { svg: D.flow([{ t: "Orchestrator", s: "plans & delegates", c: "hi" }, [{ t: "Sub-agent: research", c: "acc" }, { t: "Sub-agent: code", c: "acc" }, { t: "Sub-agent: test", c: "acc" }], { t: "Merge + verify" }, { t: "Result", c: "alt" }]), caption: "Orchestrator–worker multi-agent pattern, each sub-agent with its own clean context." },
  ],
  code: [
    { title: "Write an MCP server (Python) and a tool in Rust", intro: "Expose your own function to any MCP-capable agent. The Python SDK's FastMCP makes it a few lines; the official Rust SDK is <code>rmcp</code>.",
      py: R`
# pip install "mcp[cli]"
from mcp.server.fastmcp import FastMCP
import sqlite3

mcp = FastMCP("orders")

@mcp.tool()
def order_status(order_id: str) -> str:
    """Look up the status of an order by its ID (e.g. 'A-1042')."""
    con = sqlite3.connect("shop.db")
    row = con.execute("SELECT status, eta FROM orders WHERE id = ?", (order_id,)).fetchone()  # parameterised!
    return f"{order_id}: {row[0]}, ETA {row[1]}" if row else f"No order {order_id}"

@mcp.resource("policy://returns")
def returns_policy() -> str:
    return open("returns.md").read()

if __name__ == "__main__":
    mcp.run()          # stdio transport; register in your agent's MCP config
`,
      rs: R`
// Cargo.toml: rmcp = { version = "0.8", features = ["server", "transport-io", "macros"] }
//             tokio = { version = "1", features = ["full"] }, serde = { version = "1", features = ["derive"] }, schemars = "1"
// (rmcp's macro API evolves quickly; check the crate docs for the exact attributes in your version.)
use rmcp::{ServiceExt, tool, tool_router, handler::server::wrapper::Parameters, transport::stdio};
use serde::Deserialize;
use schemars::JsonSchema;

#[derive(Deserialize, JsonSchema)]
struct OrderArgs { order_id: String }

#[derive(Clone)]
struct Orders;

#[tool_router(server_handler)]
impl Orders {
    #[tool(description = "Look up the status of an order by its ID")]
    async fn order_status(&self, Parameters(args): Parameters<OrderArgs>) -> String {
        format!("{}: shipped, ETA 2 days", args.order_id)
    }
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    let service = Orders.serve(stdio()).await?;
    service.waiting().await?;
    Ok(())
}
` },
    { title: "A minimal coding agent loop with a verifier", intro: "The pattern behind coding agents: propose a patch, run tests, feed failures back, stop when green or out of budget.",
      py: R`
import subprocess, json
from openai import OpenAI
client = OpenAI()

def run_tests():
    p = subprocess.run(["pytest", "-q", "--maxfail=3"], capture_output=True, text=True, timeout=300)
    return p.returncode == 0, p.stdout[-4000:]              # keep output small for the context window

def apply_patch(path, new_content):
    open(path, "w").write(new_content)

def agent(task, files, budget=6):
    history = [{"role": "system", "content": "You fix code. Reply with JSON {\"path\":..., \"content\":...} for ONE file."},
               {"role": "user", "content": task + "\n\n" + "\n".join(f"### {f}\n{open(f).read()}" for f in files)}]
    for step in range(budget):
        ok, log = run_tests()
        if ok:
            return f"tests pass after {step} edits"
        history.append({"role": "user", "content": "Test output:\n" + log})
        reply = client.chat.completions.create(model="gpt-4.1", messages=history,
                    response_format={"type": "json_object"}).choices[0].message.content
        history.append({"role": "assistant", "content": reply})
        edit = json.loads(reply)
        if edit["path"] not in files: continue             # guardrail: only allowed files
        apply_patch(edit["path"], edit["content"])
    return "budget exhausted"
`,
      rs: R`
// Running a verifier (the test suite) from Rust with a timeout-friendly API.
use std::process::Command;

fn run_tests() -> (bool, String) {
    let out = Command::new("cargo").args(["test", "--quiet"]).output().expect("failed to spawn");
    let mut log = String::from_utf8_lossy(&out.stdout).to_string();
    log.push_str(&String::from_utf8_lossy(&out.stderr));
    let tail = log.chars().rev().take(4000).collect::<String>().chars().rev().collect();
    (out.status.success(), tail)
}

fn main() {
    let (ok, log) = run_tests();
    println!("pass = {ok}\n{log}");
}
` },
  ],
  syntax: [
    ["Decorator vs attribute", "@mcp.tool()", "#[tool(description = \"…\")]", "Rust procedural macros generate the schema/registration code at compile time."],
    ["async main", "asyncio.run(main())", "#[tokio::main] async fn main()", "Tokio is the standard async runtime."],
    ["Subprocess", "subprocess.run([...], capture_output=True)", "Command::new(\"cargo\").args([...]).output()", ""],
  ],
  scenario: R`<div class="who">Scenario · an agent for an operations team</div>
<p>Ops wants an agent that triages alerts: read the alert, query logs and metrics, check recent deploys, and either propose a rollback or open a ticket with findings. You build MCP servers for the log store, metrics API and deploy system (read-only), give the agent a "propose_rollback" tool that only creates an approval request for a human, log full traces, and evaluate on 50 historical incidents with known root causes. You start with a fixed workflow (gather → analyse → report) and only add open-ended autonomy where the evaluation shows it helps.</p>`,
  why: [
    ["Why are agents much harder to make reliable than single LLM calls?", "<p>Errors compound over many steps (95% per-step accuracy over 20 steps is ~36% success), the environment changes, context fills with noise, and untrusted inputs can hijack behaviour. Verification steps, good tools, context management and human checkpoints counter this.</p>"],
    ["Why did a protocol like MCP matter more than any single tool?", "<p>Standardisation turns an N×M integration problem into N+M. Tool builders write once; every agent benefits. Similar to how HTTP or USB created ecosystems.</p>"],
    ["Why is prompt injection the central security issue for agents?", "<p>Agents read untrusted content and have privileges. Instructions hidden in that content can redirect them to exfiltrate data or take actions. Unlike SQL injection, there is no complete technical fix yet, so privilege design and confirmation for sensitive actions are essential.</p>"],
    ["Why do coding agents work better than agents in most other domains?", "<p>Code has fast, cheap, objective verification (compilers, tests), text-native environments, massive training data, and RL-friendly rewards. Domains without verifiers are harder to automate reliably.</p>"],
  ],
  side: [
    { t: "Agent frameworks", d: "OpenAI Agents SDK, Claude Agent SDK, Google ADK, LangGraph, CrewAI, AutoGen, smolagents, PydanticAI, Mastra (TS), Rig (Rust). Learn the raw loop first; frameworks change fast." },
    { t: "Agent evaluation", d: "τ²-bench (tool use with users), Terminal-Bench, BrowseComp, GAIA, OSWorld, SWE-bench Pro; measure cost and steps too." },
    { t: "Manus and Chinese agent products", d: "Manus (Mar 2025), Zhipu AutoGLM, Kimi's OK Computer and agent mode, MiniMax Agent, Qwen-powered agents in Alibaba apps." },
  ],
});

ATLAS.add({
  id: "frontier-arch-2026", era: "agents", year: 2026, order: 0, date: "2025 – Dec 2026", major: true,
  title: "The 2025–26 frontier: sparse and hybrid attention, trillion-parameter MoE, native multimodality",
  short: "Models reach 1–3T parameters with ~30–70B active, 1M-token context via sparse or linear-hybrid attention, new optimizers (Muon), FP8/FP4 training, and agent swarms.",
  tags: ["sparse attention", "linear attention", "hybrid", "Muon", "trillion-scale", "2026"],
  summary: "By December 2026 the frontier looks like this: closed models GPT-6.2 (OpenAI), Gemini 4 (Google), Claude Fable 5.2 / Opus 5.5 (Anthropic); and open-weight Chinese models DeepSeek V4 (1.6T), Kimi K3 (2.8T), MiniMax M4 (2.74T total / 66B active), GLM-5.2 (MIT) plus API-only Qwen4-Max (2.4T / 71B active). This milestone explains the <b>architecture ideas</b> they share so you can read any new model card and understand it: <mark>sparse MoE, attention that scales to 1M tokens, stable trillion-scale training, low-precision maths and agentic post-training.</mark>",
  learn: R`
<h2>1. Making attention cheaper for 1M tokens</h2>
<table><thead><tr><th>Approach</th><th>Idea</th><th>Seen in</th></tr></thead><tbody>
<tr><td><b>Sparse attention (learned selection)</b></td><td>A cheap "indexer" scores past tokens; full attention runs only over the top-k selected tokens. O(n·k) instead of O(n²).</td><td>DeepSeek Sparse Attention (V3.2-Exp, Sep 2025; V3.2; V4), GLM-5 (adopted DSA), NSA (DeepSeek 2025 paper); MiniMax Sparse Attention 2 (M4)</td></tr>
<tr><td><b>Linear attention / state-space layers</b></td><td>Replace softmax attention with a recurrence holding a fixed-size state (gated delta rule). O(n) time, O(1) memory per token.</td><td>MiniMax-01 lightning attention (Jan 2025), Qwen3-Next Gated DeltaNet (Sep 2025), Kimi Linear / KDA (Oct 2025), Mamba-2 hybrids (NVIDIA Nemotron-H, IBM Granite 4)</td></tr>
<tr><td><b>Hybrid stacks</b></td><td>Mostly linear/sparse layers, with full attention every few layers (e.g. 3:1) for precise recall.</td><td>Qwen3-Next, Qwen3.5 lineage, Kimi Linear, MiniMax-01. (MiniMax M2 went back to full attention in Oct 2025 citing agentic quality, then moved to sparse attention in M4.)</td></tr>
<tr><td><b>KV compression</b></td><td>Cache low-rank latents (MLA) or fewer KV heads (GQA); quantise or offload KV (to CPU/SSD).</td><td>DeepSeek, Kimi (MLA); MiniMax M4's KV offload to SSD (MFlashKV)</td></tr>
</tbody></table>
<h2>2. Trillion-parameter sparse MoE as the default</h2>
<p>2025 established ~1T-total models (Kimi K2 at 1T/32B active). 2026 pushed to 1.6–2.8T totals (DeepSeek V4-Pro 1.6T; Qwen4-Max 2.4T/71B; MiniMax M4 2.74T/66B; Kimi K3 2.8T). Active parameters stay around 30–70B so serving cost per token stays manageable, while hundreds of fine-grained experts hold knowledge.</p>
<h2>3. Stable training at scale</h2>
<ul><li><b>Muon optimizer</b>: orthogonalises each matrix's momentum update with a Newton–Schulz iteration so all directions move at similar rates. Moonshot's "Muon is Scalable" (Feb 2025) and <b>MuonClip</b> (Kimi K2, with QK-clip to stop attention logits exploding) showed ~2× token efficiency vs AdamW at scale; GLM-4.5/5 report Muon variants too.</li>
<li><b>QK-norm, attention-logit capping, gated attention</b> (Qwen3-Next's output gate) to avoid loss spikes and "attention sinks".</li>
<li><b>Low precision</b>: FP8 training (DeepSeek-V3 onward), INT4 quantisation-aware post-training (Kimi K2 Thinking), MXFP4/NVFP4 on Blackwell, and Chinese models tuned for domestic chips (Huawei Ascend 910C/950, Cambricon) with formats like UE8M0 FP8 scaling (DeepSeek V3.1).</li>
<li><b>Multi-token prediction</b> for denser training signal and faster speculative decoding.</li></ul>
<h2>4. Post-training for agents</h2>
<p>The biggest 2025–26 gains came from <b>RL in agentic environments</b>: thousands of synthetic tools and tasks, real repositories with tests, browsers and terminals. Labs report scaling RL compute to a large fraction of pre-training compute. Models learn to plan, call tools hundreds of times, recover from errors and manage their own context (summarising, writing notes). Effort levels (low → max) and "always-on adaptive thinking" became API features.</p>
<h2>5. Native multimodality</h2>
<p>Vision is trained in from the start rather than bolted on (Qwen3.5, Kimi K2.5, Qwen4-Max, MiniMax M4), enabling "vision in the loop": a coding agent screenshots the UI it built and fixes what looks wrong (highlighted in Kimi K3's launch).</p>
<h2>How to read a 2026 model card in five questions</h2>
<ol><li>Total vs active parameters, number of experts, and how many active? (cost and memory)</li>
<li>Attention type: full / GQA / MLA / sparse / hybrid-linear? Context length and how it was trained? (long-context quality and serving cost)</li>
<li>Open weights? Licence (MIT, Apache 2.0, modified MIT, custom)? (can you self-host and ship?)</li>
<li>Reasoning modes and effort controls; tool-calling format; supported modalities. (fit for agents)</li>
<li>Which benchmarks, run by whom? Vendor-reported vs independent (Artificial Analysis, LMArena, Epoch, SWE-bench Pro, ARC-AGI). Check contamination and harness details.</li></ol>`,
  breakthroughs: [
    "<b>Sub-quadratic attention in production.</b> Sparse (DSA, MSA) and linear-hybrid (Gated DeltaNet, KDA, lightning) layers made 1M-token context economically viable in open models.",
    "<b>Agentic RL at scale.</b> Training in tool-rich environments turned trillion-parameter MoE models into long-horizon autonomous workers.",
  ],
  papers: [
    { title: "Native Sparse Attention: Hardware-Aligned and Natively Trainable Sparse Attention", authors: "J. Yuan, H. Gao, D. Dai, et al. (DeepSeek, PKU, UW)", venue: "ACL 2025 (best paper)", year: 2025, url: "https://arxiv.org/abs/2502.11089",
      core: ["Compressed, selected and sliding-window attention branches", "Hardware-aligned block selection", "Trainable end-to-end, faster than full attention at 64K"],
      helped: "Precursor to DeepSeek Sparse Attention used in V3.2 and V4." },
    { title: "DeepSeek-V3.2-Exp (DeepSeek Sparse Attention)", authors: "DeepSeek-AI", venue: "Model release + tech report", year: 2025, url: "https://huggingface.co/deepseek-ai/DeepSeek-V3.2-Exp",
      core: ["Lightning indexer selecting top-k tokens per query", "Fine-grained sparse attention on MLA", "Large long-context cost reduction with similar quality"],
      helped: "Brought learned sparse attention to a production frontier model; adopted by GLM-5." },
    { title: "MiniMax-01: Scaling Foundation Models with Lightning Attention", authors: "MiniMax", venue: "arXiv", year: 2025, url: "https://arxiv.org/abs/2501.08313",
      core: ["Lightning (linear) attention hybrid with softmax attention every 8th layer", "456B total / 45.9B active MoE", "Up to 4M-token context at inference"],
      helped: "First large-scale commercial linear-attention hybrid." },
    { title: "Gated Delta Networks: Improving Mamba2 with Delta Rule", authors: "S. Yang, J. Kautz, A. Hatamizadeh", venue: "ICLR 2025", year: 2024, url: "https://arxiv.org/abs/2412.06464",
      core: ["Gating + delta-rule memory updates", "Chunkwise parallel training", "Hybrids with attention"],
      helped: "Linear layer used in Qwen3-Next and related hybrids." },
    { title: "Muon is Scalable for LLM Training", authors: "J. Liu, J. Su, X. Yao, et al. (Moonshot AI)", venue: "arXiv", year: 2025, url: "https://arxiv.org/abs/2502.16982",
      core: ["Weight decay and update-scale fixes for Muon at scale", "~2× compute efficiency vs AdamW", "Moonlight 16B MoE"],
      helped: "Led to MuonClip in Kimi K2 and wider adoption of Muon." },
    { title: "Mamba: Linear-Time Sequence Modeling with Selective State Spaces", authors: "A. Gu, T. Dao", venue: "COLM 2024", year: 2023, url: "https://arxiv.org/abs/2312.00752",
      core: ["Input-dependent (selective) state spaces", "Hardware-aware parallel scan", "Linear scaling in sequence length"],
      helped: "Revived recurrent architectures; Mamba-2 (2024) linked SSMs and linear attention." },
    { title: "Qwen3 Technical Report", authors: "Qwen Team (Alibaba)", venue: "arXiv", year: 2025, url: "https://arxiv.org/abs/2505.09388",
      core: ["Dense and MoE models from 0.6B to 235B-A22B", "Unified thinking / non-thinking modes with thinking budget", "36T pre-training tokens, 119 languages"],
      helped: "Most widely fine-tuned open model family of 2025." },
  ],
  diagrams: [
    { svg: D.stack([{ t: "Tokens (up to 1M)" }, { t: "Linear / sparse attention layer", s: "fixed state or top-k tokens", c: "acc" }, { t: "MoE FFN (hundreds of experts)", c: "vio" }, { t: "Linear / sparse attention layer", c: "acc" }, { t: "MoE FFN", c: "vio" }, { t: "Linear / sparse attention layer", c: "acc" }, { t: "Full attention layer", s: "precise global recall", c: "hi" }, { t: "MoE FFN + MTP head → next tokens", c: "alt" }], { repeat: [1, 7, "× ~16–24"], label: "2026 hybrid stack" }), caption: "A typical 2025–26 'hybrid' layout: mostly cheap attention layers with periodic full attention, MoE everywhere, and a multi-token-prediction head. Exact ratios differ by model." },
    { svg: D.flow([{ t: "query token" }, { t: "Lightning indexer", s: "cheap scores over all past tokens", c: "hi" }, { t: "top-k tokens", s: "e.g. 2,048 of 1M" }, { t: "Full attention over k", c: "acc" }, { t: "output", c: "alt" }]), caption: "Learned sparse attention (DeepSeek Sparse Attention style): attend to the few tokens that matter." },
  ],
  charts: [
    C.bar({ title: "Total parameters of open-weight flagship models", sub: "Billions of parameters (total, MoE). Active parameters are much smaller (e.g. Kimi K2 32B, MiniMax M4 66B). Qwen4-Max is API-only and shown for comparison.", fmt: (v) => (v >= 1000 ? (v / 1000).toFixed(2).replace(/\.?0+$/, "") + "T" : v + "B"), labelW: 230,
      colorBy: (it) => (it.closed ? 2 : 1), legend: [["Open weights", 1], ["API-only", 2]],
      items: [
        { label: "Llama 3.1 405B (Jul 2024)", value: 405, note: "dense" },
        { label: "DeepSeek-V3 (Dec 2024)", value: 671, note: "37B active" },
        { label: "GLM-4.5 (Jul 2025)", value: 355, note: "32B active" },
        { label: "Kimi K2 (Jul 2025)", value: 1000, note: "32B active" },
        { label: "GLM-5 (Feb 2026)", value: 744, note: "40B active" },
        { label: "DeepSeek V4-Pro (Apr 2026)", value: 1600 },
        { label: "Qwen4-Max (Nov 2026)", value: 2400, note: "71B active, API-only", closed: true },
        { label: "MiniMax M4 (Dec 2026)", value: 2740, note: "66B active, weights announced" },
        { label: "Kimi K3 (Jul 2026)", value: 2800 },
      ] }),
  ],
  code: [
    { title: "Linear attention as a recurrence (and the delta rule)", intro: "Softmax attention keeps every past K/V. Linear attention keeps a d×d state matrix S updated per token: O(1) memory per step, like an RNN. The gated delta rule (Qwen3-Next, Kimi KDA) adds forgetting (α) and error-correcting writes (β).",
      py: R`
import numpy as np
rng = np.random.default_rng(0)
T, d = 6, 4
Q, K, V = rng.normal(size=(3, T, d))
K = K / np.linalg.norm(K, axis=1, keepdims=True)

# Plain linear attention: S_t = S_{t-1} + v_t k_t^T ; o_t = S_t q_t
S = np.zeros((d, d))
for t in range(T):
    S += np.outer(V[t], K[t])
    o = S @ Q[t]

# Gated delta rule: S_t = a_t * S_{t-1} (I - b_t k k^T) + b_t v k^T
S = np.zeros((d, d))
alpha, beta = 0.95, 0.5                      # in real models these are per-token, learned gates
for t in range(T):
    k, v = K[t], V[t]
    pred = S @ k                             # what memory currently returns for key k
    S = alpha * S + beta * np.outer(v - alpha * pred, k)    # write the *error* (delta), decay old memory
    o = S @ Q[t]
print("state size stays", S.shape, "regardless of sequence length")
`,
      rs: R`
/// Newton–Schulz orthogonalisation used by the Muon optimizer (5 iterations, quintic coefficients
/// from Keller Jordan's implementation). Input: momentum matrix G (rows x cols, row-major).
fn matmul(a: &[f32], b: &[f32], n: usize, k: usize, m: usize) -> Vec<f32> {
    let mut c = vec![0.0; n * m];
    for i in 0..n { for p in 0..k { let x = a[i * k + p]; for j in 0..m { c[i * m + j] += x * b[p * m + j]; } } }
    c
}
fn transpose(a: &[f32], n: usize, m: usize) -> Vec<f32> {
    let mut t = vec![0.0; n * m];
    for i in 0..n { for j in 0..m { t[j * n + i] = a[i * m + j]; } }
    t
}

fn newton_schulz(g: &[f32], n: usize, m: usize) -> Vec<f32> {
    let (a, b, c) = (3.4445f32, -4.7750f32, 2.0315f32);
    let norm = g.iter().map(|x| x * x).sum::<f32>().sqrt() + 1e-7;
    let mut x: Vec<f32> = g.iter().map(|v| v / norm).collect();
    for _ in 0..5 {
        let xt = transpose(&x, n, m);
        let a_mat = matmul(&x, &xt, n, m, n);                 // A = X X^T  (n x n)
        let a2 = matmul(&a_mat, &a_mat, n, n, n);             // A^2
        let bmat: Vec<f32> = a_mat.iter().zip(&a2).map(|(p, q)| b * p + c * q).collect();
        let bx = matmul(&bmat, &x, n, n, m);
        x = x.iter().zip(&bx).map(|(xi, bxi)| a * xi + bxi).collect();   // X = aX + (bA + cA^2)X
    }
    x
}

fn main() {
    let g = vec![1.0, 0.5, 0.2, 0.1, 0.9, 0.3];        // 2 x 3 momentum
    let o = newton_schulz(&g, 2, 3);
    println!("orthogonalised update ≈ {:?}", o);         // rows ~orthonormal: equal-magnitude update directions
}
` },
  ],
  syntax: [
    ["Outer product", "np.outer(v, k)", "for i, j: s[i*d+j] += v[i]*k[j]", "ndarray: <code>v.insert_axis(Axis(1)).dot(&amp;k.insert_axis(Axis(0)))</code>"],
    ["Zip + map", "[a*x + y for x, y in zip(X, Y)]", "x.iter().zip(&y).map(|(x, y)| a * x + y).collect()", ""],
  ],
  scenario: R`<div class="who">Scenario · picking a model for a 500-page contract review agent, Dec 2026</div>
<p>Requirements: 1M-token documents, many tool calls, data must stay in your cloud region. Options: a closed frontier model (best quality, data processing agreement needed), or an open model you host. You shortlist an open MIT/Apache-licensed MoE with sparse or hybrid attention (cheap long context) such as a GLM-5.x or DeepSeek V4-class model, test it against a closed model on 30 real contracts, and compare accuracy, cost per contract and latency. You keep both behind an OpenAI-compatible gateway so you can switch as new models land every month.</p>`,
  why: [
    ["Why do hybrid models keep some full-attention layers?", "<p>Fixed-size recurrent states compress the past and lose exact details; tasks like copying a long ID from 500K tokens ago or multi-hop retrieval need precise access. A few full-attention layers restore exact recall while most layers stay cheap.</p>"],
    ["Why did active parameters stay around 30–70B while total parameters exploded?", "<p>Active parameters set per-token compute and latency; total parameters set knowledge capacity and memory. Serving economics cap the former; cheaper memory and expert parallelism allow the latter to grow.</p>"],
    ["Why does Muon help?", "<p>Gradient updates for weight matrices tend to be dominated by a few directions. Orthogonalising the update spreads learning across all directions, improving sample efficiency; QK-clip-style fixes then keep attention logits stable at scale.</p>"],
    ["Why are Chinese labs prominent in open-weight frontier models?", "<p>Open releases win global developer adoption and cloud revenue despite chip restrictions; efficiency-focused research (MoE, MLA, sparse attention, FP8) reduces compute needs; government and industry support open ecosystems; and talent pipelines (Tsinghua, Peking University, Zhejiang University, MSRA alumni) are deep.</p>"],
  ],
  side: [
    { t: "Diffusion language models", d: "Generate text by iterative denoising of all positions in parallel (LLaDA 2025, Mercury, Gemini Diffusion): very fast, still behind autoregressive models in quality." },
    { t: "On-device models", d: "Gemma 3n, Qwen3 small models, Apple Foundation Models, Phi-4-mini: 1–4B models with heavy distillation and quantisation." },
    { t: "World models and robotics", d: "Genie 3 (Google, 2025), V-JEPA 2 (Meta), vision-language-action models for robots; the next frontier after text agents." },
  ],
});
})();
