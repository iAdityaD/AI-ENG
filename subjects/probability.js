/* Subject: Probability and information theory */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "probability", title: "Probability & information theory", icon: "P", group: "Foundations",
  blurb: "The language of uncertainty. A language model is literally a probability distribution over the next token, and its loss is an information-theory quantity.",
  whyLearn: "Models output probabilities, losses are negative log-likelihoods, sampling uses temperature and top-p, Bayesian thinking guides evaluation, and KL divergence appears in RLHF, distillation, VAEs and diffusion. Without probability, those are recipes; with it, they are obvious.",
  outcomes: ["Work with random variables, distributions, expectation and variance", "Apply conditional probability and Bayes' rule to real decisions", "Recognise the key distributions (Bernoulli, categorical, Gaussian, Poisson...)", "Explain maximum likelihood and why it leads to cross-entropy and MSE", "Compute entropy, cross-entropy and KL divergence", "Sample from a language model with temperature, top-k and top-p"],
  chapters: [
  {
    id: "basics", title: "Events, random variables and the rules of probability",
    lead: "Three axioms and two rules (sum and product) generate everything else.",
    body: `<p>A <b>sample space</b> Ω is the set of possible outcomes; an <b>event</b> is a subset. Probability assigns numbers with P(Ω) = 1, P(A) ≥ 0, and P(A ∪ B) = P(A) + P(B) when A and B cannot both happen.</p>
<div class="eq">Sum rule: P(A) = Σ_b P(A, B=b)     Product rule: P(A, B) = P(A | B) P(B)</div>
<p>A <b>random variable</b> maps outcomes to numbers. It is <b>discrete</b> (described by a probability mass function, e.g. which token comes next) or <b>continuous</b> (described by a density p(x), which can exceed 1 but integrates to 1, e.g. a pixel intensity or a weight value).</p>
<p><b>Joint</b> P(A, B), <b>marginal</b> P(A) and <b>conditional</b> P(A | B) = P(A, B)/P(B). <b>Independence</b> means P(A, B) = P(A)P(B). Naive Bayes classifiers assume features are independent given the class; it is false but often good enough.</p>
<p>A language model factorises the probability of a whole text with the product rule (the <b>chain rule of probability</b>):</p>
<div class="eq">P(w₁, …, w_T) = Π_t P(w_t | w₁, …, w_{t−1})</div>`,
    code: { title: "Joint, marginal and conditional from counts", py: R`
import numpy as np
# rows: email is spam / ham ; columns: contains "free" / doesn't
counts = np.array([[120, 30],     # spam
                   [ 40, 810]])   # ham
P = counts / counts.sum()                     # joint P(class, word)
P_spam = P[0].sum()                           # marginal (sum rule)
P_free = P[:, 0].sum()
P_free_given_spam = P[0, 0] / P_spam          # conditional
P_spam_given_free = P[0, 0] / P_free
print(f"P(spam)={P_spam:.3f}  P(free|spam)={P_free_given_spam:.3f}  P(spam|free)={P_spam_given_free:.3f}")
` },
    recall: [["Product rule?", "P(A,B) = P(A|B)P(B)."], ["Sum rule?", "P(A) = Σ_b P(A,B=b)."], ["Chain rule of probability for a sequence?", "P(w₁..w_T) = Π P(w_t | w_<t)."]],
  },
  {
    id: "bayes", title: "Bayes' rule and thinking in base rates",
    lead: "Update beliefs with evidence. Most people get this wrong because they ignore the base rate.",
    body: `<div class="eq">P(H | E) = P(E | H) · P(H) / P(E)<small>posterior = likelihood × prior / evidence</small></div>
<p><b>Classic example:</b> a disease affects 1% of people. A test catches 95% of cases (sensitivity) and has a 5% false-positive rate. You test positive. P(disease | positive) = 0.95·0.01 / (0.95·0.01 + 0.05·0.99) ≈ <b>16%</b>, not 95%. The rare base rate dominates.</p>
<p>The same arithmetic governs ML in production: a fraud model with 99% accuracy on a problem where 0.1% of transactions are fraudulent can still produce mostly false alarms. That is why you report precision and recall, not accuracy, for rare classes.</p>
<p><b>Bayesian ML</b> treats parameters as random variables with priors. Maximum a posteriori (MAP) estimation with a Gaussian prior on the weights is exactly L2 regularisation (weight decay); a Laplace prior gives L1.</p>`,
    code: { title: "Base-rate calculator", py: R`
def posterior(prior, sensitivity, false_pos):
    evidence = sensitivity * prior + false_pos * (1 - prior)
    return sensitivity * prior / evidence

for prior in (0.001, 0.01, 0.1, 0.5):
    print(f"base rate {prior:>5.1%}: P(condition | positive) = {posterior(prior, 0.95, 0.05):.1%}")
# an LLM-based content filter flagging 1 in 1000 harmful posts behaves the same way
`, rs: R`
fn posterior(prior: f64, sens: f64, fp: f64) -> f64 { sens * prior / (sens * prior + fp * (1.0 - prior)) }
fn main() {
    for prior in [0.001, 0.01, 0.1, 0.5] {
        println!("base rate {:>5.1}%: {:.1}%", prior * 100.0, posterior(prior, 0.95, 0.05) * 100.0);
    }
}
` },
    why: [["Why is weight decay a 'prior'?", "<p>A Gaussian prior p(w) ∝ exp(−λ‖w‖²/2) adds −log p(w) = λ‖w‖²/2 to the negative log-likelihood. Minimising that sum is ordinary training plus an L2 penalty: you are saying 'small weights are more plausible before seeing data'.</p>"]],
    recall: [["Bayes' rule?", "P(H|E) = P(E|H)P(H)/P(E)."], ["Disease 1%, sensitivity 95%, FPR 5%: P(disease|+)?", "≈16%."], ["MAP with Gaussian prior equals?", "L2 regularisation / weight decay."]],
  },
  {
    id: "expectation", title: "Expectation, variance and covariance",
    lead: "Summaries of a distribution: where it is centred, how spread out, and how two variables move together.",
    body: `<div class="eq">E[X] = Σ x p(x)   Var[X] = E[(X − E[X])²] = E[X²] − E[X]²   Cov[X, Y] = E[(X − μ_X)(Y − μ_Y)]</div>
<p><b>Linearity of expectation</b> E[aX + bY] = aE[X] + bE[Y] holds always, even for dependent variables. Variance adds only for independent variables: Var[X + Y] = Var[X] + Var[Y] + 2Cov[X, Y].</p>
<p>Scaling: Var[aX] = a²Var[X]. Averaging n independent samples divides variance by n, so the standard error shrinks as 1/√n. This is why larger batches give less noisy gradients, why you need enough eval examples, and why 4× more data only halves the noise.</p>
<p><b>Why initialisation scales by 1/√fan_in:</b> a neuron sums fan_in terms wᵢxᵢ. If each has variance σ_w²σ_x², the sum has variance fan_in·σ_w²σ_x². Choosing σ_w² = 1/fan_in (Xavier/LeCun) or 2/fan_in (He, for ReLU) keeps activations at a stable scale through depth.</p>
<p><b>Correlation</b> = Cov/(σ_X σ_Y) ∈ [−1, 1] measures linear association only; zero correlation does not imply independence.</p>`,
    code: { title: "Why He initialisation keeps activations stable", py: R`
import numpy as np
rng = np.random.default_rng(0)
x = rng.normal(size=(1000, 512))
for name, std in [("too small 0.01", 0.01), ("too big 1.0", 1.0), ("He sqrt(2/512)", np.sqrt(2 / 512))]:
    h = x
    for layer in range(20):
        h = np.maximum(h @ rng.normal(0, std, (512, 512)), 0)
    print(f"{name:16s} -> activation std after 20 layers: {h.std():.3e}")
` },
    recall: [["Var[X] shortcut?", "E[X²] − E[X]²."], ["Standard error of a mean of n samples?", "σ/√n."], ["He init variance?", "2/fan_in."]],
  },
  {
    id: "distributions", title: "The distributions you will meet",
    lead: "A small zoo covers nearly everything in machine learning.",
    body: `<table class="mini-table"><thead><tr><th>Distribution</th><th>Models</th><th>Mean / variance</th><th>In ML</th></tr></thead><tbody>
<tr><td>Bernoulli(p)</td><td>one yes/no</td><td>p / p(1−p)</td><td>binary classification, dropout masks</td></tr>
<tr><td>Binomial(n, p)</td><td># successes in n trials</td><td>np / np(1−p)</td><td>pass@k, A/B tests</td></tr>
<tr><td>Categorical(p₁..p_K)</td><td>one of K</td><td>—</td><td>next-token prediction, classification</td></tr>
<tr><td>Gaussian N(μ, σ²)</td><td>sums of many small effects</td><td>μ / σ²</td><td>noise, initialisation, diffusion, VAEs, regression errors</td></tr>
<tr><td>Uniform(a, b)</td><td>equal chance</td><td>(a+b)/2 / (b−a)²/12</td><td>random search, sampling</td></tr>
<tr><td>Poisson(λ)</td><td>counts per interval</td><td>λ / λ</td><td>request arrivals, traffic modelling</td></tr>
<tr><td>Exponential(λ)</td><td>waiting times</td><td>1/λ / 1/λ²</td><td>time between requests</td></tr>
<tr><td>Beta(α, β)</td><td>a probability</td><td>α/(α+β)</td><td>Thompson sampling, Bayesian A/B</td></tr>
<tr><td>Dirichlet(α)</td><td>a probability vector</td><td>α/Σα</td><td>topic models, MoE analysis</td></tr></tbody></table>
<p>The <b>central limit theorem</b>: the average of many independent variables with finite variance is approximately Gaussian, whatever their own distribution. That is why Gaussians are everywhere and why confidence intervals for accuracy use ±1.96 standard errors.</p>
<p>The <b>multivariate Gaussian</b> N(μ, Σ) uses a covariance matrix Σ; its contours are ellipses whose axes are Σ's eigenvectors (link to PCA).</p>`,
    code: { title: "Sampling and the central limit theorem", py: R`
import numpy as np
rng = np.random.default_rng(0)
# average of 30 exponential waits (very skewed) is nearly Gaussian
means = rng.exponential(scale=2.0, size=(100_000, 30)).mean(axis=1)
print("mean", means.mean().round(3), "std", means.std().round(3), "theory", round(2 / np.sqrt(30), 3))
skew = ((means - means.mean())**3).mean() / means.std()**3
print("skewness of averages:", round(skew, 3), "(exponential itself has skew 2)")

# pass@k: chance at least one of k samples is right if each is right with prob p
p = 0.3
for k in (1, 5, 10):
    print(f"pass@{k} = {1 - (1 - p)**k:.3f}")
` },
    recall: [["Mean and variance of Bernoulli(p)?", "p and p(1−p)."], ["Central limit theorem in one line?", "Averages of many independent finite-variance variables are approximately Gaussian."], ["Which distribution models next-token choice?", "Categorical."]],
  },
  {
    id: "mle", title: "Maximum likelihood: where loss functions come from",
    lead: "Pick parameters that make the observed data most probable. Most loss functions are this principle in disguise.",
    body: `<div class="eq">θ* = argmax_θ Π_i p(yᵢ | xᵢ; θ) = argmin_θ −Σ_i log p(yᵢ | xᵢ; θ)</div>
<p>Products of many small probabilities underflow and are hard to differentiate, so we minimise the <b>negative log-likelihood</b> (NLL), which turns products into sums.</p>
<ul><li>If the model outputs a categorical distribution, NLL = <b>cross-entropy</b>. That is the LLM pretraining objective.</li>
<li>If the model predicts the mean of a Gaussian with fixed variance, NLL ∝ (y − ŷ)² = <b>mean squared error</b>.</li>
<li>If it predicts the median of a Laplace distribution, NLL ∝ |y − ŷ| = <b>mean absolute error</b> (robust to outliers).</li>
<li>Bernoulli output → <b>binary cross-entropy</b>.</li></ul>
<p>So choosing a loss is choosing a noise model. If your targets have heavy-tailed errors, MSE will chase outliers; MAE or Huber loss will not.</p>`,
    code: { title: "MLE for a coin and for a Gaussian", py: R`
import numpy as np
flips = np.array([1, 0, 1, 1, 0, 1, 1, 1, 0, 1])
ps = np.linspace(0.01, 0.99, 99)
nll = [-(flips * np.log(p) + (1 - flips) * np.log(1 - p)).sum() for p in ps]
print("MLE p =", ps[np.argmin(nll)], " sample mean =", flips.mean())   # identical

x = np.random.default_rng(0).normal(5, 2, 1000)
print("MLE mu =", x.mean().round(3), " MLE sigma =", x.std(ddof=0).round(3))
` },
    why: [["Why does MSE correspond to a Gaussian assumption?", "<p>log N(y; ŷ, σ²) = −(y − ŷ)²/(2σ²) + const. Maximising that over ŷ is minimising (y − ŷ)². So MSE silently assumes errors are Gaussian with constant variance.</p>"]],
    recall: [["NLL of categorical outputs equals?", "Cross-entropy."], ["Which loss corresponds to Laplace noise?", "Mean absolute error (L1)."], ["Why minimise log-likelihood instead of likelihood?", "Sums instead of products: numerically stable and easier gradients."]],
  },
  {
    id: "information", title: "Entropy, cross-entropy and KL divergence",
    lead: "Information theory measures surprise. It gives LLM losses their meaning and appears in RLHF, distillation and generative models.",
    body: `<div class="eq">H(p) = −Σ p(x) log p(x)    H(p, q) = −Σ p(x) log q(x)    KL(p ‖ q) = Σ p(x) log (p(x)/q(x)) = H(p, q) − H(p)</div>
<p><b>Entropy</b> is the average surprise (in bits with log₂, nats with ln). A fair coin has 1 bit; a certain outcome has 0. <b>Cross-entropy</b> is the average surprise when reality follows p but you predict with q. <b>KL divergence</b> is the extra cost of using q instead of p; it is ≥ 0, zero only if p = q, and <b>not symmetric</b>.</p>
<p>Where KL appears:</p>
<ul><li><b>Training an LLM:</b> minimising cross-entropy to the data distribution = minimising KL(data ‖ model), because H(data) is a constant.</li>
<li><b>RLHF / RL fine-tuning:</b> a penalty β·KL(policy ‖ reference) stops the model drifting too far from the pretrained model while chasing reward.</li>
<li><b>Distillation:</b> the student minimises KL(teacher ‖ student) over the teacher's soft probabilities.</li>
<li><b>VAEs:</b> KL between the encoder's posterior and a standard Gaussian prior.</li></ul>
<p><b>Forward vs reverse KL:</b> KL(p ‖ q) is mode-covering (q spreads to cover all of p); KL(q ‖ p) is mode-seeking (q locks onto one mode). This explains why RL-tuned models become less diverse.</p>
<p><b>Mutual information</b> I(X; Y) = KL(p(x, y) ‖ p(x)p(y)) measures how much knowing one variable tells you about the other; contrastive losses such as InfoNCE (used by CLIP) maximise a bound on it.</p>`,
    code: { title: "Entropy, cross-entropy and KL in nats and bits", py: R`
import numpy as np
def H(p): p = np.asarray(p); return -(p[p > 0] * np.log(p[p > 0])).sum()
def CE(p, q): return -(np.asarray(p) * np.log(q)).sum()
def KL(p, q): return CE(p, q) - H(p)

p = np.array([0.7, 0.2, 0.1])          # true next-token distribution
q_good = np.array([0.6, 0.3, 0.1])
q_bad = np.array([0.1, 0.1, 0.8])
print("H(p) =", round(H(p), 4), "nats =", round(H(p) / np.log(2), 4), "bits")
for name, q in (("good", q_good), ("bad", q_bad)):
    print(f"{name}: CE={CE(p, q):.4f}  KL={KL(p, q):.4f}  reverse KL={KL(q, p):.4f}")
print("uniform over 50k tokens:", round(np.log(50_000), 2), "nats  <- a random LLM's starting loss")
` },
    why: [["Why does an untrained LLM start with a loss of about ln(vocab size)?", "<p>With random small weights the output is roughly uniform, so each token gets probability 1/V and the cross-entropy is −ln(1/V) = ln V (≈ 10.8 for V = 50k). If your initial loss is much higher, your initialisation or output scaling is wrong.</p>"]],
    recall: [["KL(p‖q) in terms of entropies?", "H(p,q) − H(p)."], ["Is KL symmetric?", "No."], ["Where is KL used in RLHF?", "Penalty keeping the policy close to the reference model."]],
    next: ["rlhf-chatgpt"],
  },
  {
    id: "sampling", title: "Sampling: temperature, top-k, top-p and beyond",
    lead: "How a model turns a probability distribution into actual text, and why the settings change behaviour so much.",
    body: `<div class="eq">p_i(T) = exp(z_i / T) / Σ_j exp(z_j / T)</div>
<p><b>Temperature</b> T rescales logits before softmax. T → 0 approaches greedy argmax (deterministic, repetitive); T = 1 is the model's own distribution; T &gt; 1 flattens it (creative, error-prone).</p>
<p><b>Top-k</b> keeps only the k most likely tokens. <b>Top-p (nucleus)</b> keeps the smallest set whose probabilities sum to p (e.g. 0.9), adapting to how confident the model is. <b>Min-p</b> keeps tokens with probability ≥ min_p × p_max. Penalties (repetition, frequency, presence) lower logits of tokens already used.</p>
<p><b>Greedy and beam search</b> pick the most probable sequence; fine for translation, bad for open-ended text (bland and repetitive). Reasoning models are usually run at T ≈ 0.6–1.0 because diversity across attempts helps self-consistency and pass@k.</p>
<p><b>Advanced:</b> speculative decoding samples from a small draft model and verifies with the large model using rejection sampling, producing exactly the large model's distribution faster.</p>`,
    code: { title: "Implement temperature, top-k and top-p sampling", py: R`
import numpy as np
rng = np.random.default_rng(0)
vocab = ["the", "a", "cat", "dog", "pizza", "quantum", "sat", "ran"]
logits = np.array([3.0, 2.5, 2.0, 1.8, 0.2, -1.0, 1.0, 0.8])

def sample(logits, T=1.0, top_k=None, top_p=None):
    z = logits / max(T, 1e-6)
    p = np.exp(z - z.max()); p /= p.sum()
    idx = np.argsort(-p)
    if top_k: p[idx[top_k:]] = 0
    if top_p:
        cum = np.cumsum(p[idx]); cutoff = np.searchsorted(cum, top_p) + 1
        p[idx[cutoff:]] = 0
    p /= p.sum()
    return rng.choice(len(p), p=p)

for T in (0.2, 1.0, 2.0):
    draws = [vocab[sample(logits, T)] for _ in range(2000)]
    top = {w: draws.count(w) for w in vocab}
    print(f"T={T}:", {w: c for w, c in sorted(top.items(), key=lambda kv: -kv[1])[:5]})
print("top-p 0.8:", sorted({vocab[sample(logits, 1.0, top_p=0.8)] for _ in range(500)}))
` },
    recall: [["Effect of temperature < 1?", "Sharpens the distribution toward the top token."], ["Top-p definition?", "Sample from the smallest set of top tokens whose cumulative probability ≥ p."], ["Why is beam search bad for chat?", "It favours high-probability bland, repetitive text."]],
    next: ["serving"],
  },
  ],
  cheats: [
    ["Rules", "sum: P(A)=Σ_b P(A,b) · product: P(A,B)=P(A|B)P(B)"],
    ["Bayes", "P(H|E) = P(E|H)P(H)/P(E); mind the base rate"],
    ["Moments", "Var = E[X²]−E[X]²; Var[aX]=a²Var; SE = σ/√n"],
    ["Init", "Xavier var 1/fan_in(avg) · He var 2/fan_in"],
    ["MLE ↔ loss", "categorical→CE · Gaussian→MSE · Laplace→MAE · Bernoulli→BCE"],
    ["Priors", "Gaussian prior → L2 · Laplace prior → L1"],
    ["Entropy family", "H(p)=−Σp log p · H(p,q)=−Σp log q · KL = H(p,q)−H(p) ≥ 0"],
    ["Start loss", "≈ ln(vocab size)"],
    ["Sampling", "temperature z/T · top-k · top-p (nucleus) · min-p"],
    ["pass@k", "1 − (1−p)^k for independent attempts"],
  ],
  projects: [["Spam filter with naive Bayes", "Build a multinomial naive Bayes classifier from counts, with Laplace smoothing, and compare with scikit-learn."], ["Sampling playground", "Load a small open model, generate with different temperatures and top-p values, and measure diversity (distinct n-grams) vs correctness."]],
  resources: [["Seeing Theory (visual probability)", "https://seeing-theory.brown.edu/"], ["Blitzstein & Hwang: Introduction to Probability (free)", "https://projects.iq.harvard.edu/stat110"], ["Visual Information Theory (Colah)", "https://colah.github.io/posts/2015-09-Visual-Information/"], ["The Curious Case of Neural Text Degeneration (top-p paper)", "https://arxiv.org/abs/1904.09751"]],
});
})();
