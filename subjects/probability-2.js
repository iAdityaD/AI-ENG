/* Probability and statistics, deeper concept chapters (Milestone 5). */
(function () {
const R = String.raw;
const D = window.D;
const mk = (subjId) => {
  const s = ATLAS.subj(subjId);
  return (afterId, ch) => {
    const i = afterId ? s.chapters.findIndex((c) => c.id === afterId) + 1 : 0;
    s.chapters.splice(i, 0, ch);
  };
};
const insertP = mk("probability");
const insertS = mk("statistics");

insertP(null, {
  id: "prob-start", title: "Start here: outcomes, events and counting",
  lead: "Probability from first principles: sample spaces, equally likely outcomes, counting arrangements, and simulating to check your answers.",
  sections: [
    { t: "Sample spaces and events", body: `<p>An <b>experiment</b> has a set of possible <b>outcomes</b>, the <b>sample space</b> Ω. Rolling a die: Ω = {1, 2, 3, 4, 5, 6}. An <b>event</b> is a subset of outcomes: "even" = {2, 4, 6}. A <b>probability</b> P assigns each event a number in [0, 1] such that P(Ω) = 1 and probabilities of non-overlapping events add. When all outcomes are equally likely, P(A) = |A| / |Ω|: P(even) = 3/6 = 0.5.</p>`,
      diagram: D.flow([{ t: "Ω", s: "all outcomes" }, { t: "event A ⊆ Ω", s: "outcomes we care about", c: "acc" }, { t: "P(A) ∈ [0,1]", s: "|A| / |Ω| if equally likely", c: "alt" }]), caption: "Every probability question starts by naming Ω and the event." },
    { t: "Complement, union and intersection", body: `<p><b>Complement</b>: P(not A) = 1 − P(A). <b>Union</b> (A or B): P(A ∪ B) = P(A) + P(B) − P(A ∩ B), subtracting the overlap counted twice. <b>Intersection</b> (A and B). The complement trick is often easiest: P(at least one six in 4 rolls) = 1 − P(no six) = 1 − (5/6)⁴ ≈ 0.518.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
rolls = rng.integers(1, 7, size=(200_000, 4))
print("exact    ", round(1 - (5 / 6) ** 4, 4))
print("simulated", round((rolls == 6).any(axis=1).mean(), 4))
A = rolls[:, 0] % 2 == 0          # first roll even
B = rolls[:, 0] > 3               # first roll > 3
print(round((A | B).mean(), 3), round(A.mean() + B.mean() - (A & B).mean(), 3))`, output: R`
exact     0.5177
simulated 0.518
0.667 0.667`, tip: "Simulation is the AI engineer's sanity check: if your formula and a quick simulation disagree, the formula is probably wrong." },
    { t: "Counting: permutations and combinations", body: `<p>The number of ways to <b>order</b> n distinct items is n! (n factorial). Choosing k of n <b>in order</b>: n!/(n − k)!. Choosing k of n <b>ignoring order</b> is the binomial coefficient C(n, k) = n!/(k!(n − k)!). Counting explains why search spaces explode: 50,000 tokens and 20 positions gives 50,000²⁰ possible sequences, which is why decoding uses greedy, sampling or beam search rather than enumeration.</p>`, code: R`
from math import comb, perm, factorial
print(factorial(5), perm(10, 3), comb(10, 3))
print("ways to pick 5 features of 30:", comb(30, 5))
print("hyperparameter grid 4 x 3 x 5 x 2 =", 4 * 3 * 5 * 2)
print(f"possible 20-token sequences: {50_000 ** 20:.2e}")`, output: R`
120 720 120
ways to pick 5 features of 30: 142506
hyperparameter grid 4 x 3 x 5 x 2 = 120
possible 20-token sequences: 9.54e+93` },
    { t: "The birthday problem: intuition fails, maths wins", body: `<p>With 23 people, the chance that two share a birthday is over 50%, because there are C(23, 2) = 253 pairs. The same maths governs <b>hash collisions</b> and <b>duplicate detection</b>: with N possible hash values, collisions become likely after about √N items, which is why deduplication pipelines use 64-bit or larger hashes.</p>`, code: R`
import numpy as np
def p_shared(n, days=365):
    p_unique = np.prod([(days - i) / days for i in range(n)])
    return 1 - p_unique
for n in [10, 23, 50]:
    print(n, round(p_shared(n), 3))
print("32-bit hash: ~50% collision after", int(np.sqrt(2 * np.log(2) * 2 ** 32)), "items")`, output: R`
10 0.117
23 0.507
50 0.97
32-bit hash: ~50% collision after 77162 items` },
  ],
  recall: [["P(A) for equally likely outcomes?", "|A| / |Ω|."], ["P(A ∪ B)?", "P(A) + P(B) − P(A ∩ B)."], ["C(n, k)?", "n! / (k!(n − k)!)."], ["Easiest route to P(at least one)?", "1 − P(none)."]],
});

insertP("basics", {
  id: "prob-conditional", title: "Conditional probability, independence and joint tables",
  lead: "Updating probabilities when you learn something, reading joint and marginal tables, and the chain rule that language models are built on.",
  sections: [
    { t: "Conditional probability", body: `<p>P(A | B), "A given B", is the probability of A once we know B happened: restrict the world to B and ask what fraction is also A.</p><div class="eq">P(A | B) = P(A ∩ B) / P(B)</div><p>Example: of 1,000 support tickets, 300 are about billing and 120 of those are urgent. P(urgent | billing) = 120/300 = 0.4, while P(urgent) over all tickets might be only 0.15. Conditioning changes probabilities.</p>` },
    { t: "Joint and marginal distributions from a table", body: `<p>A <b>joint</b> table lists P(X = x, Y = y) for every pair. Summing a row or column gives the <b>marginal</b> P(X = x). Dividing a cell by its row total gives the <b>conditional</b>. This is exactly how a confusion matrix works: precision and recall are conditional probabilities read from the same joint table.</p>`, code: R`
import pandas as pd
counts = pd.DataFrame({"pred_spam": [90, 30], "pred_ham": [10, 870]}, index=["true_spam", "true_ham"])
joint = counts / counts.values.sum()
print(joint.round(3))
print("P(true spam)        =", round(joint.loc["true_spam"].sum(), 3))
print("recall    P(pred spam | true spam) =", round(counts.loc["true_spam", "pred_spam"] / counts.loc["true_spam"].sum(), 3))
print("precision P(true spam | pred spam) =", round(counts.loc["true_spam", "pred_spam"] / counts["pred_spam"].sum(), 3))`, output: R`
           pred_spam  pred_ham
true_spam       0.09      0.01
true_ham        0.03      0.87
P(true spam)        = 0.1
recall    P(pred spam | true spam) = 0.9
precision P(true spam | pred spam) = 0.75` },
    { t: "Independence", body: `<p>A and B are <b>independent</b> if knowing one does not change the other: P(A | B) = P(A), equivalently P(A ∩ B) = P(A)P(B). Many ML methods assume independence (i.i.d. training samples, the "naive" in Naive Bayes). Assuming independence when it is false is a classic error: duplicated or correlated test examples make results look more certain than they are.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(1)
a = rng.random(100_000) < 0.3
b = rng.random(100_000) < 0.5            # independent of a
c = a | (rng.random(100_000) < 0.1)       # depends on a
print(round((a & b).mean(), 3), round(a.mean() * b.mean(), 3))
print(round((a & c).mean(), 3), round(a.mean() * c.mean(), 3))`, output: R`
0.15 0.15
0.3 0.112` },
    { t: "The chain rule of probability: how language models work", body: `<p>Any joint probability factors into conditionals: P(A, B, C) = P(A) · P(B | A) · P(C | A, B). A language model applies this to a token sequence: P(w₁ … wₙ) = Π P(wₜ | w₁ … wₜ₋₁). The network predicts each next-token distribution given the prefix; multiplying (or summing logs) gives the sequence probability, and the training loss is the average negative log of those conditionals.</p>`,
      diagram: D.flow([{ t: "P(\"The\")", c: "acc" }, { t: "× P(\"cat\" | \"The\")", c: "vio" }, { t: "× P(\"sat\" | \"The cat\")", c: "alt" }, { t: "= P(\"The cat sat\")" }]), caption: "Autoregressive factorisation: one conditional per token.", code: R`
import math
cond = {"The": 0.05, "cat | The": 0.01, "sat | The cat": 0.2}
p = math.prod(cond.values())
logp = sum(math.log(v) for v in cond.values())
print(f"P(sequence) = {p:.2e}  log P = {logp:.3f}  per-token NLL = {-logp / 3:.3f}")
print("perplexity =", round(math.exp(-logp / 3), 2))`, output: R`
P(sequence) = 1.00e-04  log P = -9.210  per-token NLL = 3.070
perplexity = 21.54` },
  ],
  recall: [["P(A | B)?", "P(A ∩ B) / P(B)."], ["Independence condition?", "P(A ∩ B) = P(A)P(B)."], ["Marginal from a joint table?", "Sum over the other variable."], ["Chain rule for a sequence?", "P(w₁…wₙ) = Π P(wₜ | w₁…wₜ₋₁)."], ["Perplexity?", "exp of the average per-token negative log-likelihood."]],
});

insertP("expectation", {
  id: "prob-limits", title: "The law of large numbers and the central limit theorem",
  lead: "Why averages stabilise, why so many things look Gaussian, and how this underpins every error bar you report.",
  sections: [
    { t: "Law of large numbers", body: `<p>The average of n independent samples converges to the true mean as n grows. This is why evaluation on more examples gives more trustworthy scores, why mini-batch gradients average out to the true gradient, and why Monte Carlo works.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
flips = rng.random(100_000) < 0.7          # a model that is right 70% of the time
for n in [10, 100, 1000, 100_000]:
    print(n, flips[:n].mean())`, output: R`
10 0.6
100 0.63
1000 0.678
100000 0.70081` },
    { t: "Central limit theorem", body: `<p>The mean of n independent samples from almost any distribution (with finite variance σ²) is approximately <b>normal</b> with mean μ and standard deviation σ/√n, the <b>standard error</b>. Even if individual scores are 0/1 or skewed, their average is bell-shaped. Consequences: a 95% interval for a mean is about mean ± 1.96·SE; to halve the error bar you need four times the data.</p>`,
      diagram: D.flow([{ t: "any distribution", s: "skewed, 0/1, …" }, { t: "average n samples", c: "acc" }, { t: "≈ Normal(μ, σ/√n)", s: "bell curve", c: "alt" }]), caption: "Averaging washes out the shape of the original distribution.", code: R`
import numpy as np
from scipy import stats
rng = np.random.default_rng(0)
skewed = rng.exponential(scale=2.0, size=(20_000, 50))    # very skewed
means = skewed.mean(axis=1)
print("skew of raw data :", round(stats.skew(skewed.ravel()), 2))
print("skew of means    :", round(stats.skew(means), 2))
print("sd of means", round(means.std(), 3), "theory σ/√n =", round(2.0 / np.sqrt(50), 3))
acc, n = 0.82, 500
se = np.sqrt(acc * (1 - acc) / n)
print(f"accuracy {acc} on {n} examples: 95% CI ±{1.96 * se:.3f}")`, output: R`
skew of raw data : 2.01
skew of means    : 0.29
sd of means 0.284 theory σ/√n = 0.283
accuracy 0.82 on 500 examples: 95% CI ±0.034` },
  ],
  recall: [["Law of large numbers?", "Sample averages converge to the true mean as n grows."], ["Standard error of a mean?", "σ/√n."], ["How much more data halves the error bar?", "4×."], ["Approximate 95% interval?", "mean ± 1.96·SE."]],
});

insertP("distributions", {
  id: "prob-markov", title: "Markov chains and sequence models",
  lead: "States, transition matrices and stationary distributions: the simplest sequence model, and ideas behind n-gram LMs, PageRank, MCMC and RL.",
  sections: [
    { t: "Markov property and transition matrices", body: `<p>A <b>Markov chain</b> moves between states where the next state depends only on the current one, not the history. Transition probabilities form a matrix P with P<sub>ij</sub> = P(next = j | now = i); each row sums to 1. The distribution after k steps is the start distribution times Pᵏ. An n-gram language model is a Markov chain over the last n − 1 tokens; a transformer drops the Markov restriction by conditioning on the whole context.</p>`, code: R`
import numpy as np
states = ["sunny", "cloudy", "rainy"]
P = np.array([[0.7, 0.2, 0.1],
              [0.3, 0.4, 0.3],
              [0.2, 0.4, 0.4]])
x = np.array([1.0, 0.0, 0.0])                 # start: sunny
for k in [1, 2, 10, 50]:
    print(k, np.round(x @ np.linalg.matrix_power(P, k), 3))
vals, vecs = np.linalg.eig(P.T)
pi = np.real(vecs[:, np.argmax(np.real(vals))]); pi /= pi.sum()
print("stationary", np.round(pi, 3))`, output: R`
1 [0.7 0.2 0.1]
2 [0.57 0.26 0.17]
10 [0.462 0.308 0.231]
50 [0.462 0.308 0.231]
stationary [0.462 0.308 0.231]` },
    { t: "A bigram text generator", code: R`
import random
from collections import defaultdict, Counter
corpus = "the cat sat on the mat . the dog sat on the log . the cat saw the dog .".split()
counts = defaultdict(Counter)
for a, b in zip(corpus, corpus[1:]):
    counts[a][b] += 1
probs = {a: {b: c / sum(cs.values()) for b, c in cs.items()} for a, cs in counts.items()}
print(probs["the"])
random.seed(3)
word, out = "the", ["the"]
for _ in range(8):
    nxt = probs[word]
    word = random.choices(list(nxt), weights=list(nxt.values()))[0]
    out.append(word)
print(" ".join(out))`, output: R`
{'cat': 0.3333333333333333, 'mat': 0.16666666666666666, 'dog': 0.3333333333333333, 'log': 0.16666666666666666}
the cat saw the dog . the cat saw` },
    { t: "Where Markov ideas appear in AI", body: `<ul><li><b>Reinforcement learning</b>: Markov decision processes (states, actions, rewards, transitions) formalise agents.</li><li><b>MCMC</b> sampling builds a chain whose stationary distribution is the target (Bayesian inference).</li><li><b>PageRank</b> is the stationary distribution of a random surfer on the web graph.</li><li><b>Diffusion models</b> use a Markov chain that gradually adds noise, and learn to reverse it.</li><li><b>Hidden Markov models</b> were the backbone of speech recognition before deep learning.</li></ul>` },
  ],
  recall: [["Markov property?", "The next state depends only on the current state."], ["What does each row of a transition matrix sum to?", "1."], ["Distribution after k steps?", "x₀ Pᵏ."], ["Stationary distribution?", "π with πP = π (left eigenvector with eigenvalue 1)."]],
});

insertS("descriptive", {
  id: "stats-correlation", title: "Correlation, simple regression and causation",
  lead: "Measuring how two variables move together, fitting a line, and the reasons correlation does not imply causation.",
  sections: [
    { t: "Covariance and correlation", body: `<p><b>Covariance</b> measures whether two variables move together: positive if above-average x goes with above-average y. Its size depends on units, so we normalise it into the <b>Pearson correlation</b> r ∈ [−1, 1]. r measures <b>linear</b> association only: a perfect U-shape can have r ≈ 0. <b>Spearman</b> correlation uses ranks and captures any monotonic relationship; it is the standard way to compare a metric with human judgements.</p><div class="eq">r = cov(x, y) / (σₓ σᵧ)</div>`, code: R`
import numpy as np
from scipy import stats
rng = np.random.default_rng(0)
x = rng.uniform(-3, 3, 500)
y_lin = 2 * x + rng.normal(0, 1, 500)
y_u = x ** 2 + rng.normal(0, 0.5, 500)
y_mono = np.exp(x) + rng.normal(0, 0.5, 500)
print("linear   r =", round(stats.pearsonr(x, y_lin)[0], 3))
print("U-shape  r =", round(stats.pearsonr(x, y_u)[0], 3), "(strong relation, near-zero r)")
print("exp      pearson", round(stats.pearsonr(x, y_mono)[0], 3), "spearman", round(stats.spearmanr(x, y_mono)[0], 3))`, output: R`
linear   r = 0.966
U-shape  r = 0.08 (strong relation, near-zero r)
exp      pearson 0.811 spearman 0.938` },
    { t: "Simple linear regression and R²", body: `<p>Least squares finds the line ŷ = a + bx minimising squared vertical errors: b = cov(x, y)/var(x) and a = ȳ − b x̄. <b>R²</b> is the fraction of y's variance explained by the line (for simple regression, R² = r²). Always plot residuals: patterns in them mean the linear model is missing structure.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(1)
params_b = np.array([0.1, 0.3, 1, 3, 7, 13, 34, 70])          # model size in billions
score = 30 + 9 * np.log(params_b) + rng.normal(0, 1.5, 8)      # benchmark score
x = np.log(params_b)
b = np.cov(x, score)[0, 1] / np.var(x, ddof=1)
a = score.mean() - b * x.mean()
pred = a + b * x
r2 = 1 - ((score - pred) ** 2).sum() / ((score - score.mean()) ** 2).sum()
print(f"score ≈ {a:.1f} + {b:.2f}·ln(params)   R² = {r2:.3f}")
print("predicted at 400B:", round(a + b * np.log(400), 1), "(extrapolation: treat with care)")`, output: R`
score ≈ 30.4 + 8.93·ln(params)   R² = 0.997
predicted at 400B: 83.9 (extrapolation: treat with care)` },
    { t: "Correlation is not causation", body: `<p>Three ways a correlation can mislead: <b>confounding</b> (a third variable drives both: ice-cream sales and drownings both rise in summer), <b>reverse causation</b> (heavy users of a feature are more engaged, but engagement may cause usage, not the reverse), and <b>selection effects</b> (only analysing users who stayed). To establish cause, run a randomised experiment (A/B test), or use causal-inference methods with explicit assumptions.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
temperature = rng.normal(25, 5, 1000)                     # confounder
ice_cream = 10 * temperature + rng.normal(0, 20, 1000)
swimmers = 3 * temperature + rng.normal(0, 10, 1000)
print("corr(ice cream, swimmers) =", round(np.corrcoef(ice_cream, swimmers)[0, 1], 2))
res_i = ice_cream - np.polyval(np.polyfit(temperature, ice_cream, 1), temperature)
res_s = swimmers - np.polyval(np.polyfit(temperature, swimmers, 1), temperature)
print("after controlling for temperature:", round(np.corrcoef(res_i, res_s)[0, 1], 2))`, output: R`
corr(ice cream, swimmers) = 0.76
after controlling for temperature: 0.01` },
  ],
  recall: [["Range of Pearson r?", "−1 to 1."], ["What does Pearson miss?", "Non-linear relationships (e.g. U-shapes)."], ["Spearman correlation uses?", "Ranks: any monotonic relationship."], ["R² in simple regression?", "r², the fraction of variance explained."], ["Three non-causal reasons for correlation?", "Confounding, reverse causation, selection effects."]],
});
})();
