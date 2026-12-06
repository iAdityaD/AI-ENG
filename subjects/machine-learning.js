/* Subject: Classical machine learning */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "machine-learning", title: "Machine learning", icon: "ML", group: "Core machine learning",
  blurb: "The classical toolkit: the ML workflow, regression, classification, trees and boosting, SVMs, clustering, dimensionality reduction, feature engineering and model evaluation.",
  whyLearn: "Gradient-boosted trees still win most tabular problems, and the concepts here (train/validation/test, overfitting, metrics, leakage, bias–variance) are exactly the concepts you need for evaluating LLM systems. Many production 'AI' features are a small classical model plus an LLM.",
  outcomes: ["Run the full workflow: frame, split, baseline, train, evaluate, iterate", "Fit and interpret linear and logistic regression", "Use decision trees, random forests and gradient boosting (XGBoost / LightGBM)", "Know when SVMs, k-NN and naive Bayes fit", "Cluster and reduce dimensions with k-means, DBSCAN, PCA, UMAP", "Choose metrics and validation schemes that match the business problem"],
  chapters: [
  {
    id: "workflow", title: "The machine learning workflow",
    lead: "Most of the value is in framing the problem and the data, not in choosing the algorithm.",
    body: `<p><b>Types of learning.</b> <b>Supervised</b>: learn x → y from labelled examples (classification for categories, regression for numbers). <b>Unsupervised</b>: find structure without labels (clustering, dimensionality reduction, density estimation). <b>Self-supervised</b>: create labels from the data itself (predict the next token, a masked patch); this is how foundation models are pretrained. <b>Reinforcement learning</b>: learn actions from rewards.</p>
<ol><li><b>Frame:</b> what decision will the prediction drive, what is the cost of each kind of error, what latency and budget?</li>
<li><b>Data:</b> collect, label, check quality, look for leakage.</li>
<li><b>Split:</b> train / validation / test. Use time-based splits for time-series and group splits (by user, by document) when examples are related.</li>
<li><b>Baseline:</b> predict the majority class or the mean; a rule; a logistic regression. If a fancy model cannot beat the baseline, something is wrong.</li>
<li><b>Train and tune</b> on train + validation only.</li>
<li><b>Evaluate once</b> on the untouched test set.</li>
<li><b>Deploy and monitor</b> for drift.</li></ol>
<p><b>Cross-validation</b> (k-fold) rotates the validation fold for more reliable estimates on small data.</p>`,
    code: { title: "A complete scikit-learn pipeline with no leakage", py: R`
import pandas as pd
from sklearn.datasets import fetch_openml
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.compose import ColumnTransformer
from sklearn.pipeline import Pipeline
from sklearn.preprocessing import OneHotEncoder, StandardScaler
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression
from sklearn.dummy import DummyClassifier

df = fetch_openml("titanic", version=1, as_frame=True).frame
X, y = df[["pclass", "sex", "age", "fare", "embarked"]], (df["survived"] == "1").astype(int)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)

pre = ColumnTransformer([
    ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), ["age", "fare"]),
    ("cat", Pipeline([("imp", SimpleImputer(strategy="most_frequent")), ("oh", OneHotEncoder(handle_unknown="ignore"))]), ["pclass", "sex", "embarked"]),
])
model = Pipeline([("pre", pre), ("clf", LogisticRegression(max_iter=1000))])  # imputer/scaler fit inside each fold

print("baseline:", cross_val_score(DummyClassifier(), X_tr, y_tr, cv=5).mean().round(3))
print("logreg CV:", cross_val_score(model, X_tr, y_tr, cv=5).mean().round(3))
print("test:", model.fit(X_tr, y_tr).score(X_te, y_te).round(3))
` },
    pitfalls: ["Scaling or imputing with statistics from the whole dataset before splitting (leakage).", "Random splits on time-series, letting the model see the future.", "Tuning on the test set until it looks good."],
    recall: [["Supervised vs self-supervised?", "Supervised uses human labels; self-supervised derives labels from the data itself (next token, masked part)."], ["Why a group split?", "Related examples (same user/doc) in both train and test inflate scores."], ["Why always build a baseline?", "To know whether the model adds value and to catch bugs."]],
  },
  {
    id: "linear", title: "Linear and logistic regression",
    lead: "Simple, fast, interpretable and still the right answer surprisingly often. Also the building block of every neural network layer.",
    body: `<p><b>Linear regression</b>: ŷ = wᵀx + b, minimise MSE. Closed form via least squares, or gradient descent. Coefficients are interpretable as 'change in y per unit change in x, holding others fixed' (if features are not strongly correlated).</p>
<p><b>Logistic regression</b>: p = σ(wᵀx + b), minimise binary cross-entropy. It is a linear decision boundary with calibrated probabilities. Multinomial (softmax) regression extends it to K classes; it is exactly the final layer of a classifier network.</p>
<p><b>Regularised variants:</b> Ridge (L2) handles correlated features; Lasso (L1) selects features; Elastic Net mixes both. Scale features first, or the penalty treats them unfairly.</p>
<p><b>Feature engineering</b> makes linear models powerful: polynomial terms, interactions, log transforms of skewed values, one-hot categories, TF-IDF for text, embeddings from an LLM.</p>`,
    code: { title: "Logistic regression on LLM embeddings: a strong cheap classifier", py: R`
import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import cross_val_score
# pretend these are 768-d sentence embeddings from any embedding model
rng = np.random.default_rng(0)
n, d = 2000, 768
direction = rng.normal(size=d)
X = rng.normal(size=(n, d))
y = (X @ direction + rng.normal(0, 8, n) > 0).astype(int)
for C in (0.001, 0.01, 0.1, 1.0):
    acc = cross_val_score(LogisticRegression(C=C, max_iter=2000), X, y, cv=5).mean()
    print(f"C={C:<6} (smaller = stronger L2)  accuracy {acc:.3f}")
` },
    scenario: `<p>A team wants to route support tickets into 12 queues. Fine-tuning an LLM is proposed. Instead, you embed each ticket with an embedding API and train logistic regression on 3,000 labelled tickets: 91% accuracy, 2 ms inference, retrains in seconds, and you can read which words push toward each queue. The LLM is reserved for the 9% where the classifier's confidence is low.</p>`,
    recall: [["Logistic regression output?", "σ(wᵀx+b), a probability."], ["Ridge vs Lasso?", "Ridge = L2 (shrinks), Lasso = L1 (zeros out features)."], ["Why scale features before regularised regression?", "So the penalty treats coefficients on a comparable scale."]],
  },
  {
    id: "trees", title: "Decision trees, random forests and gradient boosting",
    lead: "The champions of tabular data. If your data is a spreadsheet, start here.",
    body: `<p>A <b>decision tree</b> splits the data with yes/no questions (age &lt; 30?) chosen to make the child nodes as pure as possible (Gini impurity or entropy for classification, variance for regression). Trees handle mixed types, need no scaling, and capture interactions, but a deep tree overfits badly.</p>
<p><b>Random forest</b> (bagging): train many deep trees on bootstrap samples, each split considering a random subset of features, and average. Averaging decorrelated trees cuts variance. Robust, hard to break, few hyperparameters.</p>
<p><b>Gradient boosting</b>: add shallow trees one at a time, each fitting the <b>residual errors</b> (more precisely, the negative gradient of the loss) of the ensemble so far, scaled by a learning rate. <b>XGBoost</b>, <b>LightGBM</b> and <b>CatBoost</b> add regularisation, histogram-based splits, and native handling of missing values and categories. On most tabular benchmarks they still beat deep learning.</p>
<table class="mini-table"><thead><tr><th>Knob</th><th>Effect</th></tr></thead><tbody><tr><td>n_estimators + learning_rate</td><td>more trees with a smaller rate = better but slower; use early stopping</td></tr><tr><td>max_depth / num_leaves</td><td>complexity of each tree</td></tr><tr><td>subsample, colsample</td><td>randomness, less overfitting</td></tr><tr><td>min_child_samples, lambda</td><td>regularisation</td></tr></tbody></table>
<p><b>Interpretability:</b> feature importance (with care: impurity importance is biased toward high-cardinality features; prefer permutation importance) and <b>SHAP</b> values, which attribute each prediction to features.</p>`,
    code: { title: "Random forest vs LightGBM with early stopping", py: R`
from sklearn.datasets import fetch_california_housing
from sklearn.model_selection import train_test_split
from sklearn.ensemble import RandomForestRegressor
from sklearn.metrics import mean_absolute_error
import lightgbm as lgb

X, y = fetch_california_housing(return_X_y=True, as_frame=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0)
X_tr, X_va, y_tr, y_va = train_test_split(X_tr, y_tr, test_size=0.2, random_state=0)

rf = RandomForestRegressor(n_estimators=300, n_jobs=-1, random_state=0).fit(X_tr, y_tr)
print("random forest MAE", mean_absolute_error(y_te, rf.predict(X_te)).round(3))

gbm = lgb.LGBMRegressor(n_estimators=5000, learning_rate=0.03, num_leaves=63, subsample=0.8,
                        subsample_freq=1, colsample_bytree=0.8, verbose=-1)
gbm.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], callbacks=[lgb.early_stopping(100, verbose=False)])
print("LightGBM MAE", mean_absolute_error(y_te, gbm.predict(X_te)).round(3), "trees used:", gbm.best_iteration_)
` },
    why: [["Why does boosting fit residuals?", "<p>For squared error, the negative gradient of the loss with respect to the current prediction is exactly the residual y − ŷ. Each new tree is a step of gradient descent in function space, moving predictions in the direction that reduces loss most.</p>"],
          ["Why do trees beat neural nets on tabular data?", "<p>Tabular features are heterogeneous, often irregular and with sharp thresholds; trees model those natively and are robust to uninformative features and scale. Neural nets assume smoothness and need more data and tuning. Tabular foundation models (TabPFN v2) are closing the gap on small datasets.</p>"]],
    recall: [["Bagging vs boosting?", "Bagging trains independent models on bootstrap samples and averages (cuts variance); boosting trains sequentially on residuals (cuts bias)."], ["Three popular boosting libraries?", "XGBoost, LightGBM, CatBoost."], ["Better feature importance than impurity?", "Permutation importance or SHAP."]],
    next: ["classical-ml"],
  },
  {
    id: "svm-knn", title: "SVMs, k-nearest neighbours and naive Bayes",
    lead: "Three classic ideas that still show up: maximum margins, similarity lookup and probabilistic counting.",
    body: `<p><b>Support vector machines</b> find the separating hyperplane with the <b>largest margin</b> between classes; only the closest points (support vectors) matter. The <b>kernel trick</b> computes dot products in a high-dimensional feature space without ever building it (RBF kernel, polynomial kernel), giving non-linear boundaries. Great on small, high-dimensional data; slow beyond ~100k examples.</p>
<p><b>k-nearest neighbours</b> stores the training set and predicts by majority vote (or average) of the k closest points. No training, but slow prediction and sensitive to scaling and to irrelevant dimensions. Its modern descendant is <b>vector search</b>: retrieval in RAG is k-NN over embeddings, made fast with approximate indexes (HNSW, IVF).</p>
<p><b>Naive Bayes</b> applies Bayes' rule assuming features are independent given the class. Trains by counting, works with tiny data, and is still a solid baseline for text classification.</p>`,
    code: { title: "Three classifiers on the same text task", py: R`
from sklearn.datasets import fetch_20newsgroups
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.svm import LinearSVC
from sklearn.neighbors import KNeighborsClassifier
cats = ["sci.space", "rec.autos", "comp.graphics", "sci.med"]
tr = fetch_20newsgroups(subset="train", categories=cats, remove=("headers", "footers"))
te = fetch_20newsgroups(subset="test", categories=cats, remove=("headers", "footers"))
vec = TfidfVectorizer(sublinear_tf=True, min_df=2, stop_words="english")
Xtr, Xte = vec.fit_transform(tr.data), vec.transform(te.data)
for name, m in [("naive Bayes", MultinomialNB(alpha=0.1)), ("linear SVM", LinearSVC()),
                ("k-NN (cosine)", KNeighborsClassifier(10, metric="cosine"))]:
    print(f"{name:14s} {m.fit(Xtr, tr.target).score(Xte, te.target):.3f}")
` },
    recall: [["What is the kernel trick?", "Computing inner products in a high-dimensional feature space via a kernel function, without building the features."], ["What do k-NN and RAG retrieval have in common?", "Both find nearest neighbours of a query vector."], ["Naive Bayes' key assumption?", "Features are conditionally independent given the class."]],
  },
  {
    id: "unsupervised", title: "Clustering and dimensionality reduction",
    lead: "Find structure without labels: group similar items and compress features into a few meaningful axes.",
    body: `<p><b>k-means</b>: pick k centres, assign each point to the nearest, move each centre to the mean of its points, repeat. Fast; assumes round clusters of similar size; choose k with the elbow method or silhouette score. Used for topic grouping of embeddings, vector quantisation, and IVF indexes in vector databases.</p>
<p><b>DBSCAN / HDBSCAN</b>: clusters are dense regions; finds arbitrary shapes and labels outliers as noise; no k needed. <b>Hierarchical clustering</b> builds a tree (dendrogram). <b>Gaussian mixture models</b> give soft assignments.</p>
<p><b>Dimensionality reduction:</b> PCA (linear, preserves variance, fast); t-SNE and UMAP (non-linear, preserve local neighbourhoods, for visualisation); autoencoders (learned, non-linear). A common pipeline for exploring a corpus: embed → UMAP to 5–10 dims → HDBSCAN → label clusters with an LLM (this is how BERTopic works).</p>
<p><b>Anomaly detection:</b> isolation forest, one-class SVM, or distance from cluster centres; used for fraud, monitoring and detecting out-of-distribution prompts.</p>`,
    code: { title: "Cluster sentence embeddings and name the clusters", py: R`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
rng = np.random.default_rng(0)
centers = rng.normal(size=(4, 64)) * 3
X = np.vstack([c + rng.normal(size=(150, 64)) for c in centers])   # stand-in for embeddings
for k in range(2, 8):
    km = KMeans(k, n_init=10, random_state=0).fit(X)
    print(f"k={k}: inertia {km.inertia_:9.0f}  silhouette {silhouette_score(X, km.labels_):.3f}")
# next step in a real project: send 10 sample texts per cluster to an LLM and ask for a label
` },
    recall: [["k-means' two alternating steps?", "Assign points to nearest centre; recompute centres as means."], ["Advantage of HDBSCAN over k-means?", "Arbitrary shapes, noise detection, no need to choose k."], ["When use UMAP vs PCA?", "UMAP for non-linear visualisation; PCA for fast linear compression and preprocessing."]],
  },
  {
    id: "metrics", title: "Metrics and model evaluation",
    lead: "Pick the metric that matches the cost of mistakes. Accuracy is rarely it.",
    body: `<p><b>Confusion matrix:</b> TP, FP, FN, TN. From it:</p>
<div class="eq">precision = TP/(TP+FP)   recall = TP/(TP+FN)   F1 = 2PR/(P+R)</div>
<p>Precision: of what you flagged, how much was right (matters when false alarms are costly). Recall: of what was there, how much you caught (matters when misses are costly, like fraud or cancer). Move the decision threshold to trade one for the other.</p>
<p><b>Threshold-free:</b> ROC-AUC (probability a random positive scores above a random negative) and PR-AUC (better for rare positives). <b>Calibration:</b> do predicted 70% events happen 70% of the time? Check with a reliability diagram; fix with Platt scaling or isotonic regression.</p>
<p><b>Regression:</b> MAE (robust, in units), RMSE (punishes big errors), R², MAPE (percentage; beware zeros). <b>Ranking/retrieval:</b> precision@k, recall@k, MRR, nDCG, which you will reuse for RAG evaluation. <b>Multi-class:</b> macro vs micro averaging (macro treats rare classes equally).</p>
<p><b>Business translation:</b> attach a cost to each confusion-matrix cell and pick the threshold that minimises expected cost.</p>`,
    code: { title: "Pick a threshold by cost, not by default 0.5", py: R`
import numpy as np
from sklearn.metrics import precision_recall_fscore_support, roc_auc_score, average_precision_score
rng = np.random.default_rng(0)
y = (rng.random(20_000) < 0.02).astype(int)                         # 2% fraud
score = np.clip(rng.normal(0.25 + 0.4 * y, 0.15), 0, 1)
print("ROC-AUC", roc_auc_score(y, score).round(3), " PR-AUC", average_precision_score(y, score).round(3))
COST_FN, COST_FP = 500, 5                                           # missed fraud vs manual review
best = None
for t in np.linspace(0.1, 0.9, 81):
    pred = score >= t
    fp = ((pred == 1) & (y == 0)).sum(); fn = ((pred == 0) & (y == 1)).sum()
    cost = fp * COST_FP + fn * COST_FN
    if best is None or cost < best[0]: best = (cost, t)
p, r, f, _ = precision_recall_fscore_support(y, score >= best[1], average="binary")
print(f"best threshold {best[1]:.2f}: cost {best[0]:,}, precision {p:.2f}, recall {r:.2f}")
` },
    recall: [["Precision vs recall?", "Precision = TP/(TP+FP); recall = TP/(TP+FN)."], ["Which AUC for rare positives?", "PR-AUC (average precision)."], ["Macro vs micro average?", "Macro: mean of per-class metrics (rare classes count equally); micro: pooled counts."]],
  },
  {
    id: "features", title: "Feature engineering, imbalance and production concerns",
    lead: "Good features and clean data matter more than the algorithm. Then the model has to survive the real world.",
    body: `<ul><li><b>Numeric:</b> scaling (standard, min-max, robust), log transforms for skew, binning, ratios and differences that encode domain knowledge.</li>
<li><b>Categorical:</b> one-hot (few categories), target encoding (many; do it inside CV to avoid leakage), learned embeddings.</li>
<li><b>Text:</b> TF-IDF; or embeddings from a pretrained model, which is now the default.</li>
<li><b>Time:</b> day of week, hour, holidays, lags and rolling windows (computed only from the past).</li>
<li><b>Missing values:</b> impute and add a 'was missing' indicator; missingness is often informative.</li></ul>
<p><b>Class imbalance:</b> use proper metrics, class weights, threshold tuning, and only then over/undersampling (SMOTE). Never rebalance the test set.</p>
<p><b>Drift:</b> data drift (inputs change), concept drift (the relationship changes), label drift. Monitor input distributions (PSI, KS test) and live performance; schedule retraining.</p>
<p><b>Explainability and fairness:</b> SHAP for explanations; check metrics per subgroup; document with model cards.</p>`,
    code: { title: "Time-safe lag features with pandas", py: R`
import pandas as pd, numpy as np
rng = np.random.default_rng(0)
df = pd.DataFrame({"date": pd.date_range("2026-01-01", periods=120), "requests": rng.poisson(1000, 120)})
df["dow"] = df.date.dt.dayofweek
df["lag_1"] = df.requests.shift(1)                              # yesterday only
df["roll_7_mean"] = df.requests.shift(1).rolling(7).mean()     # shift first: no peeking at today
df = df.dropna()
train, test = df[df.date < "2026-04-01"], df[df.date >= "2026-04-01"]   # time-based split
print(len(train), len(test)); print(test.head(3))
` },
    recall: [["Why shift before computing a rolling mean?", "So the feature for day t only uses data up to t−1 (no leakage)."], ["Data drift vs concept drift?", "Inputs change vs the input→label relationship changes."], ["First things to try for class imbalance?", "Right metric, class weights, threshold tuning."]],
  },
  ],
  cheats: [
    ["Workflow", "frame → data → split → baseline → train/tune → test once → monitor"],
    ["Splits", "random · stratified · group · time-based; CV for small data"],
    ["Linear models", "OLS / Ridge(L2) / Lasso(L1) / logistic (BCE)"],
    ["Trees", "single tree overfits · RF = bagging · GBM = boosting on gradients"],
    ["Tabular default", "LightGBM/XGBoost/CatBoost + early stopping"],
    ["SVM", "max margin + kernel trick"],
    ["k-NN", "vote of nearest neighbours; = vector search in RAG"],
    ["Clustering", "k-means · HDBSCAN · GMM; embed→UMAP→HDBSCAN"],
    ["Classification metrics", "P = TP/(TP+FP) · R = TP/(TP+FN) · F1 · ROC/PR-AUC · calibration"],
    ["Retrieval metrics", "precision@k · recall@k · MRR · nDCG"],
    ["Production", "drift (data/concept) · SHAP · per-slice metrics · model cards"],
  ],
  projects: [["Kaggle tabular", "Pick a Kaggle tabular competition; build a baseline, a LightGBM with CV and early stopping, and a SHAP analysis."], ["Embedding classifier", "Classify support tickets with LLM embeddings + logistic regression; compare with zero-shot LLM classification on accuracy, latency and cost."], ["Topic map", "Cluster 10k news headlines with embeddings, UMAP and HDBSCAN; label clusters with an LLM."]],
  resources: [["scikit-learn user guide", "https://scikit-learn.org/stable/user_guide.html"], ["Hands-On Machine Learning, 3rd ed. (Géron)", "https://github.com/ageron/handson-ml3"], ["An Introduction to Statistical Learning (free)", "https://www.statlearning.com/"], ["Andrew Ng: Machine Learning Specialization", "https://www.coursera.org/specializations/machine-learning-introduction"]],
});
})();
