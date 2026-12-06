/* Subject: Statistics for ML and evaluation */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "statistics", title: "Statistics & experimentation", icon: "σ", group: "Foundations",
  blurb: "How to draw honest conclusions from data: summaries, sampling, confidence intervals, hypothesis tests, A/B tests and the traps that make AI results look better than they are.",
  whyLearn: "AI engineering is full of claims like 'the new prompt is 3% better'. Statistics tells you whether that is real or noise, how many eval examples you need, and how to run an A/B test on a live product without fooling yourself.",
  outcomes: ["Describe data with the right summary statistics and plots", "Explain sampling distributions and the standard error", "Build confidence intervals, including by bootstrapping", "Run and interpret hypothesis tests and p-values correctly", "Design A/B tests with enough power", "Spot leakage, Simpson's paradox, multiple comparisons and other traps"],
  chapters: [
  {
    id: "descriptive", title: "Descriptive statistics and looking at data",
    lead: "Before modelling, look. Summaries hide as much as they reveal.",
    body: `<p><b>Centre:</b> mean (sensitive to outliers), median (robust), mode. <b>Spread:</b> variance, standard deviation, interquartile range (IQR = Q3 − Q1), range. <b>Shape:</b> skewness (asymmetry), kurtosis (tail heaviness).</p>
<p><b>Percentiles</b> are essential for latency: report p50, p95 and p99, never only the mean. A mean latency of 800 ms can hide a p99 of 12 s that ruins the experience for 1 in 100 users.</p>
<p><b>Plots:</b> histogram (distribution), box plot (median, IQR, outliers), scatter (relationships), and a log axis when values span orders of magnitude (token counts, costs). Anscombe's quartet shows four datasets with identical means, variances and correlations but completely different shapes: always plot.</p>
<p><b>Correlation is not causation.</b> Longer prompts may correlate with worse answers because hard questions need long prompts, not because length hurts.</p>`,
    code: { title: "Latency report done right", py: R`
import numpy as np
rng = np.random.default_rng(0)
lat = np.concatenate([rng.lognormal(np.log(700), 0.3, 9800), rng.lognormal(np.log(6000), 0.5, 200)])
print(f"mean {lat.mean():.0f} ms   median {np.median(lat):.0f} ms")
for q in (50, 90, 95, 99, 99.9):
    print(f"p{q:<4} {np.percentile(lat, q):>7.0f} ms")
iqr = np.subtract(*np.percentile(lat, [75, 25]))
print("IQR", round(iqr), " outliers (>Q3+1.5 IQR):", (lat > np.percentile(lat, 75) + 1.5 * iqr).sum())
` },
    recall: [["Why report p95/p99 latency?", "The mean hides the slow tail that users experience."], ["Median vs mean with outliers?", "Median is robust; mean is pulled toward outliers."], ["What is the IQR?", "Q3 − Q1, the spread of the middle 50%."]],
  },
  {
    id: "sampling-dist", title: "Samples, populations and the standard error",
    lead: "Your eval set is a sample. Its accuracy is an estimate with uncertainty, and you can quantify it.",
    body: `<p>The <b>population</b> is every input your system will ever see; the <b>sample</b> is the eval set you have. A statistic computed on the sample (accuracy, mean score) varies from sample to sample. Its spread is the <b>standard error</b>.</p>
<div class="eq">SE(accuracy) = √(p(1 − p)/n)    95% CI ≈ p̂ ± 1.96 · SE</div>
<p>With 100 questions and 80% accuracy, SE = 4%, so the 95% interval is roughly 72%–88%. Two models scoring 80% and 84% on that set are <b>not</b> distinguishable. With 1,000 questions the SE drops to 1.3%; with 10,000, to 0.4%. Benchmarks with a few hundred items (many reasoning benchmarks) therefore have several points of noise.</p>
<p><b>Sampling bias</b> beats sample size: 10,000 examples that all come from easy customer questions tell you little about hard ones. Stratify your eval set by category, difficulty and language, and report per-slice numbers.</p>`,
    code: { title: "How big must an eval set be?", py: R`
import numpy as np
for n in (50, 100, 300, 1000, 5000):
    se = np.sqrt(0.8 * 0.2 / n)
    print(f"n={n:>5}: 80% accuracy ± {1.96 * se:.1%} (95% CI)")

# n needed to detect a difference d between two models (rough, independent sets)
def n_needed(p=0.8, d=0.02, z=2.8):          # z≈1.96+0.84 for 5% significance, 80% power
    return int(np.ceil(2 * p * (1 - p) * (z / d) ** 2))
print("questions per model to detect +2 points:", n_needed())
` },
    recall: [["SE of a proportion?", "√(p(1−p)/n)."], ["95% CI multiplier?", "≈1.96 standard errors."], ["How does SE scale with n?", "1/√n: 4× the data halves the error."]],
  },
  {
    id: "ci-bootstrap", title: "Confidence intervals and the bootstrap",
    lead: "When formulas get hard (medians, F1, BLEU, win-rates), resample your data instead.",
    body: `<p>A 95% <b>confidence interval</b> comes from a procedure that, repeated on many samples, would contain the true value 95% of the time. It is <i>not</i> 'a 95% probability the true value is in this particular interval' (that is a Bayesian credible interval).</p>
<p>The <b>bootstrap</b>: resample your n examples with replacement n times, recompute the metric, repeat 1,000–10,000 times, and take the 2.5th and 97.5th percentiles. It works for any metric, including F1, ROUGE and LLM-judge win-rates, and is the standard way to put error bars on benchmark results.</p>
<p><b>Paired bootstrap</b> for comparing two models on the <i>same</i> questions: resample question indices, compute the difference each time. Pairing removes question difficulty from the noise and gives much tighter intervals than comparing two independent intervals.</p>`,
    code: { title: "Paired bootstrap for 'is model B better than A?'", py: R`
import numpy as np
rng = np.random.default_rng(0)
n = 400
difficulty = rng.uniform(0, 1, n)
a = (rng.uniform(0, 1, n) > difficulty * 0.9).astype(int)          # model A right/wrong
b = (rng.uniform(0, 1, n) > difficulty * 0.85).astype(int)         # model B slightly better
print("A", a.mean(), "B", b.mean())

diffs = []
for _ in range(10_000):
    idx = rng.integers(0, n, n)                 # same questions for both models
    diffs.append(b[idx].mean() - a[idx].mean())
lo, hi = np.percentile(diffs, [2.5, 97.5])
print(f"B - A = {b.mean() - a.mean():+.3f}, 95% CI [{lo:+.3f}, {hi:+.3f}]",
      "-> significant" if lo > 0 else "-> not significant")
` },
    recall: [["Bootstrap in one line?", "Resample with replacement, recompute the metric many times, take percentiles."], ["Why pair the bootstrap when comparing models?", "Both models see the same questions, removing difficulty variance."], ["Correct reading of a 95% CI?", "The procedure captures the true value in 95% of repeated samples."]],
  },
  {
    id: "testing", title: "Hypothesis tests and p-values",
    lead: "A formal way to ask 'could this difference be luck?', and the most misunderstood number in science.",
    body: `<p>Set a <b>null hypothesis</b> H₀ (no difference) and an alternative H₁. Compute a test statistic. The <b>p-value</b> is the probability of seeing a result at least this extreme <i>if H₀ were true</i>. If p &lt; α (often 0.05), reject H₀.</p>
<p><b>What p is not:</b> it is not the probability that H₀ is true, and it says nothing about effect size. A tiny useless improvement is 'significant' with enough data; a big real one can be 'not significant' with too little.</p>
<table class="mini-table"><thead><tr><th>Situation</th><th>Test</th></tr></thead><tbody>
<tr><td>Two means, independent groups</td><td>Welch's t-test</td></tr>
<tr><td>Same items, two conditions</td><td>Paired t-test / Wilcoxon signed-rank</td></tr>
<tr><td>Two models, same questions, right/wrong</td><td>McNemar's test</td></tr>
<tr><td>Proportions (conversion rates)</td><td>Two-proportion z-test / chi-squared</td></tr>
<tr><td>Anything, any metric</td><td>Permutation test or bootstrap</td></tr></tbody></table>
<p><b>Errors:</b> Type I (false positive, rate α) and Type II (false negative, rate β). <b>Power</b> = 1 − β: the chance of detecting a real effect of a given size. Aim for 80%+.</p>
<p><b>Multiple comparisons:</b> test 20 prompt variants at α = 0.05 and you expect one 'winner' by chance. Correct with Bonferroni (α/m) or Benjamini–Hochberg, or hold out a fresh test set for the final pick.</p>`,
    code: { title: "McNemar's test and a permutation test", py: R`
import numpy as np
from scipy import stats
rng = np.random.default_rng(1)
a = rng.integers(0, 2, 500); b = a.copy()
flip = rng.random(500) < 0.12; b[flip] = 1 - b[flip]       # disagree on ~12%
b01 = ((a == 0) & (b == 1)).sum(); b10 = ((a == 1) & (b == 0)).sum()
res = stats.binomtest(b01, b01 + b10, 0.5)                  # exact McNemar
print(f"A wrong/B right {b01}, A right/B wrong {b10}, p = {res.pvalue:.3f}")

# permutation test on a continuous score (e.g. judge ratings)
x, y = rng.normal(7.0, 1.5, 80), rng.normal(7.4, 1.5, 80)
obs = y.mean() - x.mean(); pooled = np.concatenate([x, y]); count = 0
for _ in range(10_000):
    rng.shuffle(pooled); count += (pooled[80:].mean() - pooled[:80].mean()) >= obs
print(f"diff {obs:.2f}, one-sided permutation p = {count / 10_000:.4f}")
` },
    recall: [["Definition of a p-value?", "P(result at least this extreme | H₀ true)."], ["Which test for two classifiers on the same items?", "McNemar's test."], ["Bonferroni correction?", "Use α/m for m comparisons."]],
  },
  {
    id: "ab", title: "A/B testing AI features in production",
    lead: "Offline evals predict; online experiments decide. Run them properly.",
    body: `<p><b>Design:</b> pick one primary metric (task success, resolution rate, retention) and guardrail metrics (latency, cost per request, complaint rate). Randomise by user, not by request, so one person does not see both variants. Compute the sample size from the minimum effect you care about and the baseline rate <i>before</i> starting, and do not stop the moment it looks significant (peeking inflates false positives; use sequential testing if you must monitor).</p>
<p><b>LLM-specific issues:</b> outputs are non-deterministic, so variance is higher; novelty effects fade; cost and latency differ between models; and users may change behaviour (asking shorter questions) in ways that shift the metric.</p>
<p><b>Interleaving</b> (for search and ranking) mixes results from two systems in one list and counts clicks; it needs far fewer users than A/B. <b>Bandits</b> (Thompson sampling) shift traffic toward the winner during the test, trading statistical cleanliness for less regret.</p>`,
    code: { title: "Sample size for a conversion A/B test", py: R`
from scipy.stats import norm
def ab_sample_size(p_base, lift_abs, alpha=0.05, power=0.8):
    p1, p2 = p_base, p_base + lift_abs
    z_a, z_b = norm.ppf(1 - alpha / 2), norm.ppf(power)
    pbar = (p1 + p2) / 2
    n = ((z_a * (2 * pbar * (1 - pbar)) ** 0.5 + z_b * (p1 * (1 - p1) + p2 * (1 - p2)) ** 0.5) / lift_abs) ** 2
    return int(n) + 1
for lift in (0.01, 0.02, 0.05):
    print(f"baseline 30% resolved, detect +{lift:.0%}: {ab_sample_size(0.30, lift):,} users per arm")
` },
    recall: [["Why randomise by user rather than request?", "Avoids contamination and keeps each user's experience consistent; observations become independent."], ["What is peeking?", "Checking significance repeatedly and stopping early, which inflates false positives."], ["What are guardrail metrics?", "Metrics that must not get worse (latency, cost, safety) while optimising the primary one."]],
  },
  {
    id: "traps", title: "Traps: leakage, Simpson's paradox and Goodhart",
    lead: "The most common ways smart people fool themselves with data.",
    body: `<ul><li><b>Data leakage:</b> information from the test set or the future leaks into training (duplicates across splits, normalising with statistics from the full data, features computed after the label). For LLMs, <b>benchmark contamination</b>: test questions appear in the web-scale pretraining data.</li>
<li><b>Simpson's paradox:</b> a trend reverses when you split by a confounder. Model B can win on every category yet lose overall because it was evaluated on a harder mix.</li>
<li><b>Survivorship and selection bias:</b> evaluating only on conversations users did not abandon.</li>
<li><b>Regression to the mean:</b> the worst-performing prompt this week will likely look better next week even if you change nothing.</li>
<li><b>Goodhart's law:</b> 'when a measure becomes a target, it ceases to be a good measure'. Optimising an LLM judge produces outputs that please the judge (longer, more confident), not better answers. Reward hacking in RL is the same phenomenon.</li>
<li><b>Overfitting the eval:</b> trying 50 prompts on the same 200 examples and reporting the best.</li></ul>`,
    code: { title: "Simpson's paradox in model evaluation", py: R`
import pandas as pd
df = pd.DataFrame({
    "model": ["A"] * 2 + ["B"] * 2,
    "difficulty": ["easy", "hard"] * 2,
    "correct": [810, 20, 190, 70],
    "total":   [900, 100, 200, 300],
})
df["acc"] = df.correct / df.total
print(df.pivot(index="difficulty", columns="model", values="acc").round(3))   # B wins both slices
overall = df.groupby("model")[["correct", "total"]].sum()
print((overall.correct / overall.total).round(3))                               # A wins overall
` },
    recall: [["Simpson's paradox?", "A trend in every subgroup reverses in the aggregate because of a confounder (different mixes)."], ["Benchmark contamination?", "Test items present in training data, inflating scores."], ["Goodhart's law?", "A measure optimised as a target stops measuring what you wanted."]],
  },
  ],
  cheats: [
    ["Report latency", "p50 / p95 / p99, not mean"],
    ["SE of accuracy", "√(p(1−p)/n); 95% CI ±1.96 SE"],
    ["Bootstrap", "resample with replacement ×1000+, percentiles; pair when comparing"],
    ["p-value", "P(data this extreme | H₀); not P(H₀)"],
    ["Tests", "Welch t · paired t / Wilcoxon · McNemar · z-test · permutation"],
    ["Power", "1 − β; plan n before the test"],
    ["Multiple comparisons", "Bonferroni α/m · Benjamini–Hochberg"],
    ["A/B", "randomise by user · one primary metric · guardrails · no peeking"],
    ["Traps", "leakage · contamination · Simpson · selection · Goodhart"],
  ],
  projects: [["Eval with error bars", "Take any public benchmark subset, evaluate two models, and report paired-bootstrap confidence intervals and McNemar p-values per category."], ["A/B simulator", "Simulate an A/B test with peeking vs fixed horizon and measure the false-positive rate of each."]],
  resources: [["OpenIntro Statistics (free)", "https://www.openintro.org/book/os/"], ["Adding Error Bars to Evals (Miller, 2024)", "https://arxiv.org/abs/2411.00640"], ["Trustworthy Online Controlled Experiments (Kohavi et al.)", "https://experimentguide.com/"]],
});
})();
