/* Subject: Optimization */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "optimization", title: "Optimization", icon: "∇", group: "Foundations",
  blurb: "How models actually learn: loss landscapes, gradient descent and its descendants (momentum, Adam, AdamW, Muon), learning-rate schedules, regularisation and the tricks that make billion-parameter training stable.",
  whyLearn: "Most failed training runs are optimisation failures: a learning rate that is too high, a missing warm-up, exploding gradients, a schedule that ends too early. Knowing the optimiser is how you fix a run instead of restarting it with random changes.",
  outcomes: ["Explain convexity and why neural-network losses are non-convex yet trainable", "Implement gradient descent, SGD, momentum, RMSProp, Adam and AdamW", "Choose and tune learning rates, warm-up and decay schedules", "Use regularisation: weight decay, dropout, early stopping, data augmentation", "Stabilise training with gradient clipping, normalisation and mixed precision", "Know the frontier optimisers (Muon, Shampoo, schedule-free) and when they matter"],
  chapters: [
  {
    id: "landscape", title: "Objectives, convexity and loss landscapes",
    lead: "Optimisation means finding parameters that minimise a function. The shape of that function decides how hard it is.",
    body: `<p>A function is <b>convex</b> if the line between any two points on its graph lies above the graph: it is bowl-shaped, and any local minimum is the global minimum. Linear regression with MSE and logistic regression are convex, so gradient descent is guaranteed to find the best solution.</p>
<p>Neural-network losses are <b>non-convex</b>: they have many minima, saddle points and flat regions. Surprisingly, this matters less than feared: in very high dimensions most critical points are saddles (some directions go down), not bad local minima, and many minima generalise similarly. The bigger practical issues are <b>ill-conditioning</b> (some directions are much steeper than others) and <b>noise</b>.</p>
<p><b>Condition number</b> κ = λ_max/λ_min of the Hessian. Large κ means a long, narrow valley: a learning rate small enough for the steep direction crawls along the shallow one. Momentum, adaptive methods and normalisation layers all fight ill-conditioning.</p>
<p><b>Sharp vs flat minima:</b> flatter minima tend to generalise better; small-batch SGD noise and techniques like SAM bias training toward them.</p>`,
    code: { title: "Gradient descent in a narrow valley", py: R`
import numpy as np
A = np.diag([1.0, 50.0])                   # condition number 50
f = lambda w: 0.5 * w @ A @ w
grad = lambda w: A @ w
for lr in (0.01, 0.039, 0.041):
    w = np.array([10.0, 1.0])
    for _ in range(100): w = w - lr * grad(w)
    print(f"lr={lr}: loss after 100 steps = {f(w):.3e}")
# stable only if lr < 2/lambda_max = 0.04; but then the flat direction moves slowly
` },
    recall: [["Convex function property?", "Every local minimum is global; chord above the graph."], ["Condition number?", "λ_max/λ_min of the Hessian; large means narrow valleys."], ["Max stable GD learning rate on a quadratic?", "2/λ_max."]],
  },
  {
    id: "gd", title: "Gradient descent, SGD and mini-batches",
    lead: "Step downhill. Use a small random batch to estimate the slope, because the full dataset is too big.",
    body: `<div class="eq">θ ← θ − η ∇_θ L(θ)</div>
<p><b>Batch gradient descent</b> uses the whole dataset per step: accurate but impossibly slow for large data. <b>Stochastic gradient descent (SGD)</b> uses one example: fast and noisy. <b>Mini-batch SGD</b> uses B examples (32 to millions of tokens): the gradient estimate's noise falls as 1/√B, and GPUs process a batch about as fast as one example.</p>
<p><b>Epoch</b> = one pass over the data. LLMs are usually trained for about one epoch on trillions of tokens; small models on small data for many epochs.</p>
<p><b>Batch size and learning rate</b> interact: larger batches give cleaner gradients and tolerate larger learning rates (roughly linear scaling for SGD, square-root for Adam), up to a <b>critical batch size</b> beyond which extra batch gives diminishing returns. Gradient accumulation simulates a large batch by summing gradients over several micro-batches before stepping.</p>`,
    code: { title: "Mini-batch SGD for logistic regression", py: R`
import numpy as np
rng = np.random.default_rng(0)
n, d = 10_000, 20
X = rng.normal(size=(n, d)); w_true = rng.normal(size=d)
y = (1 / (1 + np.exp(-X @ w_true)) > rng.random(n)).astype(float)

def train(batch, lr, steps=600):
    w = np.zeros(d)
    for t in range(steps):
        idx = rng.integers(0, n, batch)
        p = 1 / (1 + np.exp(-X[idx] @ w))
        w -= lr * X[idx].T @ (p - y[idx]) / batch
    p = 1 / (1 + np.exp(-X @ w))
    return -np.mean(y * np.log(p + 1e-9) + (1 - y) * np.log(1 - p + 1e-9))
for b in (1, 32, 512):
    print(f"batch {b:>4}: final loss {train(b, 0.1):.4f}")
`, rs: R`
// one SGD step for linear regression, no external crates
fn sgd_step(w: &mut [f64], x: &[Vec<f64>], y: &[f64], lr: f64) {
    let n = x.len() as f64;
    let mut g = vec![0.0; w.len()];
    for (xi, yi) in x.iter().zip(y) {
        let pred: f64 = xi.iter().zip(w.iter()).map(|(a, b)| a * b).sum();
        let err = pred - yi;
        for (gj, xj) in g.iter_mut().zip(xi) { *gj += err * xj / n; }
    }
    for (wj, gj) in w.iter_mut().zip(g) { *wj -= lr * gj; }
}
fn main() {
    let x = vec![vec![1.0, 1.0], vec![1.0, 2.0], vec![1.0, 3.0]];
    let y = vec![3.0, 5.0, 7.0];                 // y = 1 + 2x
    let mut w = vec![0.0, 0.0];
    for _ in 0..2000 { sgd_step(&mut w, &x, &y, 0.1); }
    println!("{:.3?}", w);                        // ~[1.0, 2.0]
}
` },
    recall: [["SGD update?", "θ ← θ − η∇L on a mini-batch."], ["How does gradient noise scale with batch size?", "∝ 1/√B."], ["What is gradient accumulation?", "Sum gradients over several micro-batches before one optimizer step to emulate a bigger batch."]],
  },
  {
    id: "momentum-adam", title: "Momentum, RMSProp, Adam and AdamW",
    lead: "Smarter steps: remember past directions and adapt the step size per parameter.",
    body: `<p><b>Momentum</b> keeps a running average of gradients: v ← βv + g; θ ← θ − ηv (β ≈ 0.9). It accelerates along consistent directions and damps oscillation across narrow valleys, like a ball rolling downhill. <b>Nesterov</b> momentum looks ahead before computing the gradient.</p>
<p><b>RMSProp</b> divides each parameter's step by the root of a running average of its squared gradients, so parameters with large, noisy gradients take smaller steps and rarely-updated ones (rare word embeddings) take larger steps.</p>
<div class="eq">m ← β₁m + (1−β₁)g   v ← β₂v + (1−β₂)g²   m̂ = m/(1−β₁ᵗ)   v̂ = v/(1−β₂ᵗ)   θ ← θ − η m̂/(√v̂ + ε)</div>
<p><b>Adam</b> combines both, with bias correction for the zero initialisation. Defaults β₁ = 0.9, β₂ = 0.999 (LLMs often use 0.95), ε = 1e-8.</p>
<p><b>AdamW</b> applies weight decay directly to the weights (θ ← θ − ηλθ) instead of adding λθ to the gradient. In Adam those differ, because the adaptive denominator would otherwise shrink the decay for parameters with large gradients. AdamW is the default for Transformers. Memory cost: two extra numbers per parameter (m and v), so optimiser state is 2× the model size in FP32, which is why ZeRO/FSDP shard it.</p>
<p><b>Beyond Adam (2024–2026):</b> <b>Muon</b> orthogonalises the momentum update for 2-D weight matrices (via a Newton–Schulz iteration) and was used to train Kimi K2 and other large models with better token efficiency; <b>Shampoo/SOAP</b> use matrix preconditioners; <b>Lion</b> uses only the sign of the update; <b>schedule-free</b> AdamW removes the need to pick a decay schedule.</p>`,
    code: { title: "Implement Adam and compare on the narrow valley", py: R`
import numpy as np
A = np.diag([1.0, 50.0]); grad = lambda w: A @ w; f = lambda w: 0.5 * w @ A @ w

def sgd(w, lr=0.039, steps=100):
    for _ in range(steps): w = w - lr * grad(w)
    return f(w)
def momentum(w, lr=0.02, beta=0.9, steps=100):
    v = np.zeros_like(w)
    for _ in range(steps): v = beta * v + grad(w); w = w - lr * v
    return f(w)
def adam(w, lr=0.3, b1=0.9, b2=0.999, eps=1e-8, steps=100):
    m = np.zeros_like(w); v = np.zeros_like(w)
    for t in range(1, steps + 1):
        g = grad(w); m = b1 * m + (1 - b1) * g; v = b2 * v + (1 - b2) * g * g
        mh, vh = m / (1 - b1 ** t), v / (1 - b2 ** t)
        w = w - lr * mh / (np.sqrt(vh) + eps)
    return f(w)
w0 = np.array([10.0, 1.0])
print(f"SGD {sgd(w0):.2e}   momentum {momentum(w0):.2e}   Adam {adam(w0):.2e}")
` },
    why: [["Why does AdamW decouple weight decay?", "<p>With L2 added to the gradient, Adam divides it by √v̂, so parameters with large gradients get almost no regularisation. Decoupling applies the same proportional shrinkage to every weight, which is what weight decay is supposed to do, and it generalises better.</p>"],
          ["Why does Adam need bias correction?", "<p>m and v start at zero, so early estimates are biased toward zero (especially v with β₂ = 0.999). Dividing by (1 − βᵗ) rescales them; without it the first steps would be wrongly huge.</p>"]],
    recall: [["Adam's two moving averages?", "m (first moment, mean of g) and v (second moment, mean of g²)."], ["Typical LLM AdamW betas?", "β₁ = 0.9, β₂ = 0.95."], ["Optimizer memory for Adam?", "Two extra values per parameter (m, v)."]],
    next: ["resnet"],
  },
  {
    id: "lr", title: "Learning rates, warm-up and schedules",
    lead: "The single most important hyperparameter. Get it right and most other choices matter less.",
    body: `<p>Too high: loss spikes or diverges to NaN. Too low: training crawls and stalls in poor regions. The <b>LR range test</b> increases the rate exponentially over a few hundred steps and picks a value a bit below where loss starts rising.</p>
<p><b>Warm-up:</b> start near zero and increase linearly for the first 1–5% of steps. Early on, Adam's variance estimates are unreliable and the network is far from equilibrium; a large initial step can blow it up.</p>
<p><b>Decay:</b> <b>cosine</b> decay to ~10% of the peak is the classic choice. <b>Warm-up–stable–decay (WSD)</b>, popular since 2024, holds the peak rate for most of training and decays quickly at the end, so you can branch off and decay from any checkpoint (useful when you do not know the final token budget). Linear decay to zero has also proven strong.</p>
<p><b>Fine-tuning</b> uses learning rates 10–100× lower than pretraining (e.g. 1e-5 to 2e-5 for full fine-tuning, 1e-4 to 3e-4 for LoRA) because you want to adjust, not overwrite.</p>`,
    code: { title: "Three schedules you will see in configs", py: R`
import math
def cosine(step, total, peak=3e-4, warm=200, floor=0.1):
    if step < warm: return peak * step / warm
    prog = (step - warm) / (total - warm)
    return peak * (floor + (1 - floor) * 0.5 * (1 + math.cos(math.pi * prog)))
def wsd(step, total, peak=3e-4, warm=200, decay_frac=0.1):
    if step < warm: return peak * step / warm
    decay_start = total * (1 - decay_frac)
    if step < decay_start: return peak
    return peak * (1 - (step - decay_start) / (total - decay_start))
total = 10_000
for s in (0, 100, 200, 5000, 9000, 9500, 9999):
    print(f"step {s:>5}: cosine {cosine(s, total):.2e}   WSD {wsd(s, total):.2e}")
` },
    recall: [["Why warm up?", "Early Adam statistics are unreliable and large initial steps destabilise training."], ["What is WSD?", "Warm-up, stable plateau, short final decay."], ["Typical LoRA learning rate?", "~1e-4 to 3e-4."]],
  },
  {
    id: "regularization", title: "Regularisation and generalisation",
    lead: "Minimising training loss is easy. Doing well on data you have not seen is the real goal.",
    body: `<p><b>Bias–variance:</b> a model too simple underfits (high bias); one too flexible for the data memorises noise (high variance). Regularisation trades a little training fit for better generalisation.</p>
<ul><li><b>Weight decay / L2:</b> prefers small weights, smoother functions. <b>L1</b> drives weights to exactly zero (sparse features).</li>
<li><b>Dropout:</b> randomly zero activations with probability p during training (scale the rest by 1/(1−p)); acts like training an ensemble of sub-networks. Common in classic nets; most large LLM pretraining uses little or no dropout because there is so much data.</li>
<li><b>Early stopping:</b> keep the checkpoint with the best validation loss.</li>
<li><b>Data augmentation:</b> random crops, flips, colour jitter, mixup for images; back-translation, paraphrasing, synthetic data for text.</li>
<li><b>Label smoothing:</b> train against 0.9/0.1 instead of 1/0 targets to avoid over-confidence.</li>
<li><b>More data</b> beats every trick above.</li></ul>
<p><b>Double descent:</b> test error can fall, rise near the interpolation threshold, then fall again as models get even bigger. Modern over-parameterised networks live in that second descent, which is why 'bigger model, same data' often still helps.</p>`,
    code: { title: "Polynomial fits: underfit, good fit, overfit, regularised", py: R`
import numpy as np
from sklearn.linear_model import Ridge, LinearRegression
from sklearn.preprocessing import PolynomialFeatures
from sklearn.pipeline import make_pipeline
rng = np.random.default_rng(0)
x = np.sort(rng.uniform(-1, 1, 30)); y = np.sin(3 * x) + rng.normal(0, 0.2, 30)
xt = np.linspace(-1, 1, 400); yt = np.sin(3 * xt)
for deg, model in [(1, LinearRegression()), (5, LinearRegression()), (15, LinearRegression()), (15, Ridge(alpha=1e-3))]:
    m = make_pipeline(PolynomialFeatures(deg), model).fit(x[:, None], y)
    tr = np.mean((m.predict(x[:, None]) - y) ** 2); te = np.mean((m.predict(xt[:, None]) - yt) ** 2)
    print(f"degree {deg:>2} {type(model).__name__:16s} train MSE {tr:.3f}  test MSE {te:.3f}")
` },
    recall: [["Dropout at inference?", "Turned off (outputs already scaled during training with inverted dropout)."], ["L1 vs L2 effect?", "L1 → sparse weights; L2 → small, spread-out weights."], ["What is double descent?", "Test error falls, peaks near interpolation, then falls again with more parameters."]],
  },
  {
    id: "stability", title: "Training stability at scale",
    lead: "The engineering tricks that keep a month-long, thousand-GPU run from dying at step 40,000.",
    body: `<ul><li><b>Gradient clipping:</b> rescale the gradient if its global norm exceeds a threshold (often 1.0). Prevents a single bad batch from blowing up the weights.</li>
<li><b>Normalisation:</b> LayerNorm / RMSNorm before each sub-layer (pre-norm) keeps activations well-scaled; QK-norm normalises queries and keys to stop attention logits growing; logit soft-capping bounds outputs.</li>
<li><b>Initialisation:</b> scaled init (e.g. output projections scaled by 1/√(2·layers)); µP (maximal update parametrisation) lets you tune hyperparameters on a small model and transfer them to a big one.</li>
<li><b>Mixed precision:</b> compute in BF16 (same exponent range as FP32, fewer mantissa bits) with FP32 master weights; FP16 needs loss scaling to avoid underflow. FP8 training (with per-block scaling) became mainstream in 2025 (DeepSeek-V3 and successors).</li>
<li><b>Loss spikes:</b> monitor gradient norm, loss and update/weight ratio. Typical fixes: skip the offending batch, roll back to a checkpoint, lower the LR, increase warm-up, add QK-norm, or lower β₂.</li>
<li><b>Determinism and checkpointing:</b> save model, optimiser state, scheduler, RNG state and data-loader position so you can resume exactly.</li></ul>`,
    code: { title: "A robust PyTorch training step", py: R`
import torch, torch.nn as nn
model = nn.Sequential(nn.Linear(512, 2048), nn.GELU(), nn.Linear(2048, 512))
opt = torch.optim.AdamW(model.parameters(), lr=3e-4, betas=(0.9, 0.95), weight_decay=0.1)
device = "cuda" if torch.cuda.is_available() else "cpu"; model.to(device)

def train_step(x, y, max_norm=1.0):
    model.train()
    with torch.autocast(device_type=device, dtype=torch.bfloat16, enabled=device == "cuda"):
        loss = nn.functional.mse_loss(model(x), y)
    opt.zero_grad(set_to_none=True)
    loss.backward()
    gnorm = torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm)
    if not torch.isfinite(gnorm):          # skip a poisoned batch instead of corrupting weights
        return loss.item(), float("nan")
    opt.step()
    return loss.item(), gnorm.item()

x = torch.randn(64, 512, device=device); y = torch.randn(64, 512, device=device)
for i in range(3): print(train_step(x, y))
` },
    recall: [["What does gradient clipping by norm do?", "If ‖g‖ > c, scale g by c/‖g‖."], ["Why BF16 over FP16 for training?", "Same exponent range as FP32, so no loss scaling and fewer overflows."], ["What is µP for?", "Transferring hyperparameters from small to large models."]],
  },
  {
    id: "constrained", title: "Beyond gradients: constraints, hyperparameter search and RL",
    lead: "Not everything is differentiable. Some knobs need search, some objectives need sampling.",
    body: `<p><b>Constrained optimisation</b> uses Lagrange multipliers: to maximise f subject to g = 0, solve ∇f = λ∇g. Support vector machines, and the KL-constrained objective in RLHF (maximise reward subject to staying near the reference), are examples.</p>
<p><b>Hyperparameter optimisation:</b> grid search (wasteful), random search (better: Bergstra & Bengio showed it explores important dimensions more), Bayesian optimisation (Optuna, model the score and pick promising points), and early-stopping schedulers (Hyperband/ASHA kill bad runs early).</p>
<p><b>Gradient-free:</b> evolutionary strategies and genetic algorithms; used for prompt optimisation (e.g. DSPy optimisers, GEPA) and neural architecture search.</p>
<p><b>Policy gradients:</b> when the reward is not differentiable (a passing unit test, a human rating), estimate the gradient of expected reward with ∇E[R] = E[R ∇log π(a)]. REINFORCE, PPO and GRPO (used for reasoning models) are refinements that reduce variance.</p>`,
    code: { title: "Random search vs Optuna on a toy objective", py: R`
import numpy as np
def score(lr, wd):                          # pretend validation accuracy
    return 0.9 - (np.log10(lr) + 3.5) ** 2 * 0.05 - (wd - 0.1) ** 2 * 2 + np.random.normal(0, 0.003)
rng = np.random.default_rng(0)
best = max((score(10 ** rng.uniform(-6, -1), rng.uniform(0, 0.3)), i) for i in range(40))
print("random search best:", round(best[0], 4))
try:
    import optuna
    optuna.logging.set_verbosity(optuna.logging.WARNING)
    st = optuna.create_study(direction="maximize")
    st.optimize(lambda t: score(t.suggest_float("lr", 1e-6, 1e-1, log=True), t.suggest_float("wd", 0, 0.3)), n_trials=40)
    print("optuna best:", round(st.best_value, 4), st.best_params)
except ImportError:
    print("pip install optuna to compare")
` },
    recall: [["Why does random search beat grid search?", "It tries more distinct values of each important hyperparameter for the same budget."], ["Policy gradient identity?", "∇E[R] = E[R ∇log π(a)]."], ["What does Hyperband/ASHA do?", "Stops poor trials early and gives more budget to promising ones."]],
    next: ["reasoning"],
  },
  ],
  cheats: [
    ["GD", "θ ← θ − η∇L; stable if η < 2/λ_max"],
    ["Momentum", "v ← βv + g; θ ← θ − ηv"],
    ["Adam", "m, v EMAs + bias correction; θ −= η m̂/(√v̂+ε)"],
    ["AdamW", "decoupled weight decay; LLM betas (0.9, 0.95), wd 0.1"],
    ["New optimisers", "Muon (orthogonalised momentum) · Shampoo/SOAP · Lion · schedule-free"],
    ["LR schedule", "warm-up → cosine or WSD; fine-tune 10–100× lower"],
    ["Regularise", "weight decay · dropout · early stopping · augmentation · label smoothing"],
    ["Stability", "clip grad norm 1.0 · pre-norm/RMSNorm · QK-norm · BF16/FP8 · µP"],
    ["Search", "random > grid · Bayesian (Optuna) · ASHA early stopping"],
    ["Non-differentiable reward", "policy gradient: REINFORCE → PPO → GRPO"],
  ],
  projects: [["Optimiser zoo", "Implement SGD, momentum, Adam and AdamW from scratch in NumPy and race them on MNIST with a small MLP; plot loss vs step."], ["LR finder", "Write an LR range test for any PyTorch model and use it to pick the learning rate for a fine-tuning job."]],
  resources: [["An overview of gradient descent optimization algorithms (Ruder)", "https://www.ruder.io/optimizing-gradient-descent/"], ["Why Momentum Really Works (Distill)", "https://distill.pub/2017/momentum/"], ["Muon optimizer (Keller Jordan)", "https://kellerjordan.github.io/posts/muon/"], ["Deep Learning Tuning Playbook (Google)", "https://github.com/google-research/tuning_playbook"]],
});
})();
