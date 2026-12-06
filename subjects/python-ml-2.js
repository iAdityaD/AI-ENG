/* Subject: Python AI & ML packages, part 2 (scikit-learn, gradient boosting, PyTorch, TensorFlow/Keras, JAX). */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subj("python-ml").chapters.push(
  {
    id: "sklearn", title: "scikit-learn: the estimator API, pipelines and evaluation",
    lead: "One consistent interface for preprocessing, dozens of models, cross-validation and metrics.",
    sections: [
      { t: "The estimator API: fit, predict, transform", body: `<p>Everything in scikit-learn is an <b>estimator</b> with the same methods. <code>fit(X, y)</code> learns from data (parameters learned end with an underscore, like <code>coef_</code>). <b>Predictors</b> add <code>predict(X)</code> and often <code>predict_proba(X)</code>. <b>Transformers</b> add <code>transform(X)</code> (and <code>fit_transform</code>). Hyperparameters go in the constructor. <code>X</code> is a 2-D array or DataFrame of shape (n_samples, n_features); <code>y</code> is 1-D. Learn this once and every model works the same way.</p>`,
        diagram: D.flow([{ t: "Model(hyperparams)", s: "constructor" }, { t: "fit(X_train, y_train)", s: "learns coef_, …", c: "acc" }, { t: "predict(X_test)", s: "labels / values", c: "alt" }, { t: "score / metrics", s: "evaluate", c: "vio" }]), caption: "The same four steps for every scikit-learn model.", code: R`
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import StandardScaler

X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.25, random_state=0, stratify=y)
print(X.shape, y[:10])

scaler = StandardScaler().fit(X_tr)                 # learn mean/std on TRAIN only
clf = LogisticRegression(max_iter=1000).fit(scaler.transform(X_tr), y_tr)
proba = clf.predict_proba(scaler.transform(X_te))[:3]
print(proba.round(3))
print("accuracy:", round(clf.score(scaler.transform(X_te), y_te), 3), "coef shape:", clf.coef_.shape)`, output: R`
(569, 30) [0 0 0 0 0 0 0 0 0 0]
[[0.004 0.996]
 [1.    0.   ]
 [1.    0.   ]]
accuracy: 0.958 coef shape: (1, 30)` },
      { t: "Pipelines and ColumnTransformer: no leakage, one object", body: `<p>A <code>Pipeline</code> chains transformers and a final model into one estimator, so <code>fit</code> learns every step on training data only and <code>predict</code> applies the same steps to new data. <code>ColumnTransformer</code> applies different preprocessing to different columns (scale numbers, one-hot encode categories, TF-IDF a text column). The whole pipeline can be cross-validated, tuned and saved as one object, which prevents the most common ML bug: <b>data leakage</b> from fitting preprocessing on the full dataset.</p>`, code: R`
import pandas as pd
from sklearn.pipeline import Pipeline
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import StandardScaler, OneHotEncoder
from sklearn.impute import SimpleImputer
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

df = pd.DataFrame({
    "text": ["refund please", "love it", "broken on arrival", "great support", "never again", "works fine"] * 5,
    "plan": ["free", "pro", "free", "pro", "free", "pro"] * 5,
    "tenure": [1, 24, 2, None, 3, 18] * 5,
    "churn": [1, 0, 1, 0, 1, 0] * 5,
})
pre = ColumnTransformer([
    ("txt", TfidfVectorizer(), "text"),
    ("cat", OneHotEncoder(handle_unknown="ignore"), ["plan"]),
    ("num", Pipeline([("imp", SimpleImputer(strategy="median")), ("sc", StandardScaler())]), ["tenure"]),
])
model = Pipeline([("pre", pre), ("clf", LogisticRegression())])
model.fit(df.drop(columns="churn"), df["churn"])
new = pd.DataFrame({"text": ["item arrived broken"], "plan": ["enterprise"], "tenure": [None]})
print(model.predict(new), model.predict_proba(new).round(2))
print(list(model.named_steps))`, output: R`
[1] [[0.32 0.68]]
['pre', 'clf']` },
      { t: "Cross-validation and hyperparameter search", body: `<p>A single train/test split is noisy. <b>k-fold cross-validation</b> trains k times, each time holding out a different fold, and reports the mean and spread. Use <code>StratifiedKFold</code> for classification, <code>GroupKFold</code> when rows from the same user/document must stay together, and <code>TimeSeriesSplit</code> for time. <code>GridSearchCV</code>/<code>RandomizedSearchCV</code> try hyperparameters with CV; parameters of pipeline steps are addressed as <code>step__param</code>. Keep a final <b>test set</b> untouched until the end.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 640 150" role="img" aria-label="5-fold cross-validation">${[0,1,2,3,4].map(r => `<text x="10" y="${24 + r * 26}" class="dg-sub" text-anchor="start" dominant-baseline="middle">run ${r + 1}</text>` + [0,1,2,3,4].map(c => `<rect x="${70 + c * 90}" y="${14 + r * 26}" width="86" height="20" rx="4" class="dg-box ${c === r ? "hi" : "acc"}"/>`).join("")).join("")}<text x="590" y="68" class="dg-sub" text-anchor="middle">yellow =</text><text x="590" y="84" class="dg-sub" text-anchor="middle">validation</text></svg>`), caption: "5-fold CV: every sample is used for validation exactly once.", code: R`
from sklearn.datasets import load_breast_cancer
from sklearn.model_selection import cross_val_score, GridSearchCV, StratifiedKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC

X, y = load_breast_cancer(return_X_y=True)
pipe = make_pipeline(StandardScaler(), SVC())
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=0)
scores = cross_val_score(pipe, X, y, cv=cv, scoring="f1")
print(scores.round(3), f"mean {scores.mean():.3f} ± {scores.std():.3f}")

grid = GridSearchCV(pipe, {"svc__C": [0.1, 1, 10], "svc__kernel": ["linear", "rbf"]}, cv=cv, scoring="f1")
grid.fit(X, y)
print(grid.best_params_, round(grid.best_score_, 3))`, output: R`
[0.979 0.979 0.979 0.993 0.979] mean 0.982 ± 0.006
{'svc__C': 0.1, 'svc__kernel': 'linear'} 0.982` },
      { t: "Metrics: choosing the right number", body: `<p><b>Accuracy</b> misleads on imbalanced data (99% accuracy by always predicting "not fraud"). <b>Precision</b> = of predicted positives, how many are right; <b>recall</b> = of actual positives, how many were found; <b>F1</b> is their harmonic mean. <b>ROC-AUC</b> and <b>PR-AUC</b> measure ranking quality across all thresholds (PR-AUC is better for rare positives). For regression: MAE, RMSE, R². Pick the decision threshold from the business cost of false positives vs false negatives, not 0.5 by default.</p>`, code: R`
import numpy as np
from sklearn.metrics import classification_report, confusion_matrix, roc_auc_score, precision_recall_curve
y_true = np.array([0, 0, 0, 0, 0, 0, 0, 1, 1, 1])
y_prob = np.array([0.1, 0.2, 0.15, 0.3, 0.45, 0.6, 0.05, 0.55, 0.8, 0.4])
y_pred = (y_prob >= 0.5).astype(int)
print(confusion_matrix(y_true, y_pred))
print(classification_report(y_true, y_pred, digits=2))
print("ROC-AUC", round(roc_auc_score(y_true, y_prob), 3))
prec, rec, thr = precision_recall_curve(y_true, y_prob)
best = int(np.where(rec[:-1] == 1.0)[0].max())    # last threshold that still finds every positive
print("threshold for 100% recall:", thr[best], "precision there:", round(prec[best], 2))`, output: R`
[[6 1]
 [1 2]]
              precision    recall  f1-score   support

           0       0.86      0.86      0.86         7
           1       0.67      0.67      0.67         3

    accuracy                           0.80        10
   macro avg       0.76      0.76      0.76        10
weighted avg       0.80      0.80      0.80        10

ROC-AUC 0.857
threshold for 100% recall: 0.4 precision there: 0.6` },
      { t: "The model zoo at a glance", body: `<table class="mini-table"><thead><tr><th>Family</th><th>Classes</th><th>Use when</th></tr></thead><tbody>
<tr><td>Linear</td><td>LinearRegression, Ridge, Lasso, LogisticRegression, SGDClassifier</td><td>Strong baseline, interpretable, sparse/text features</td></tr>
<tr><td>Trees & ensembles</td><td>DecisionTree, RandomForest, ExtraTrees, HistGradientBoosting</td><td>Tabular data, non-linear interactions, little preprocessing</td></tr>
<tr><td>Neighbours</td><td>KNeighborsClassifier, NearestNeighbors</td><td>Small data, similarity search baselines</td></tr>
<tr><td>SVM</td><td>SVC, LinearSVC</td><td>Medium-sized data with clear margins</td></tr>
<tr><td>Naive Bayes</td><td>MultinomialNB</td><td>Fast text classification baseline</td></tr>
<tr><td>Clustering</td><td>KMeans, DBSCAN, HDBSCAN, AgglomerativeClustering</td><td>Grouping embeddings, topic discovery</td></tr>
<tr><td>Decomposition</td><td>PCA, TruncatedSVD, NMF</td><td>Dimensionality reduction, visualising embeddings</td></tr>
<tr><td>Anomaly</td><td>IsolationForest, LocalOutlierFactor</td><td>Fraud, drift and outlier detection</td></tr></tbody></table>`, code: R`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.decomposition import PCA
rng = np.random.default_rng(0)
emb = np.vstack([rng.normal(c, 0.3, (50, 16)) for c in (0, 2, 4)])   # fake sentence embeddings
labels = KMeans(n_clusters=3, n_init=10, random_state=0).fit_predict(emb)
print(np.bincount(labels))
xy = PCA(n_components=2).fit_transform(emb)
print(xy.shape)`, output: R`
[50 50 50]
(150, 2)` },
      { t: "Saving models", body: `<p>Save a fitted pipeline with <code>joblib.dump(model, "model.joblib")</code> and load with <code>joblib.load</code>. Pickle-based files execute code when loaded, so only load files you trust, and load with the same library versions you saved with (record them). For portable, safe deployment, export to <b>ONNX</b> (<code>skl2onnx</code>) or use <b>skops</b>.</p>` },
    ],
    pitfalls: ["Fitting the scaler or vectorizer on all data before splitting (leakage).", "Tuning on the test set.", "Reporting accuracy on imbalanced data.", "Random splits when rows are grouped (same user) or time-ordered."],
    why: [["Why does a Pipeline prevent leakage?", "Inside cross-validation, each fold refits every preprocessing step on that fold's training part only, so validation data never influences the transformations."], ["Why PR-AUC for rare positives?", "ROC-AUC can look great because true negatives dominate; precision-recall focuses on how well you find the rare class."]],
    recall: [["Three core methods of estimators?", "fit, predict (predict_proba), transform."], ["Address a pipeline step's parameter in a grid?", "step__param, e.g. svc__C."], ["Precision vs recall?", "Precision: correct among predicted positives. Recall: found among actual positives."], ["CV splitter when rows from one user must stay together?", "GroupKFold."], ["How do you save a fitted pipeline?", "joblib.dump (or ONNX/skops for safe portable formats)."]],
  },
  {
    id: "boosting", title: "Gradient boosting: XGBoost, LightGBM and CatBoost",
    lead: "The strongest models for tabular data: how boosting works and how to train it well.",
    sections: [
      { t: "How gradient boosting works", body: `<p>Boosting builds an ensemble of small decision trees <b>sequentially</b>. Each new tree is fitted to the <b>residual errors</b> (more precisely, the negative gradient of the loss) of the ensemble so far, and its predictions are added with a small weight, the <b>learning rate</b>. After hundreds of trees, many weak learners add up to a strong one. For tabular business data (fraud, churn, pricing, ranking), boosted trees still usually beat neural networks, train in minutes on a CPU, and need little preprocessing.</p>`,
        diagram: D.flow([{ t: "Tree 1", s: "fits y", c: "acc" }, { t: "residuals", s: "y − pred" }, { t: "Tree 2", s: "fits residuals", c: "acc" }, { t: "residuals" }, { t: "Tree N", c: "acc" }, { t: "sum × lr", s: "final prediction", c: "alt" }]), caption: "Each tree corrects the mistakes of the trees before it." },
      { t: "XGBoost vs LightGBM vs CatBoost", body: `<table class="mini-table"><thead><tr><th></th><th>XGBoost</th><th>LightGBM</th><th>CatBoost</th></tr></thead><tbody>
<tr><td>Tree growth</td><td>Level-wise (depth)</td><td>Leaf-wise (faster, can overfit small data)</td><td>Symmetric (oblivious) trees</td></tr>
<tr><td>Strength</td><td>Mature, GPU, everywhere</td><td>Very fast on large data, low memory</td><td>Best native categorical handling, good defaults</td></tr>
<tr><td>Key params</td><td>max_depth, eta, subsample, colsample_bytree</td><td>num_leaves, learning_rate, min_child_samples</td><td>depth, learning_rate, cat_features</td></tr></tbody></table><p>All three offer scikit-learn style classes (<code>XGBClassifier</code>, <code>LGBMClassifier</code>, <code>CatBoostClassifier</code>). scikit-learn's own <code>HistGradientBoostingClassifier</code> is a good dependency-free option.</p>` },
      { t: "Training with early stopping", body: `<p>Set many trees and a small learning rate, and let <b>early stopping</b> pick the number of trees by watching a validation set: training stops when the validation metric has not improved for N rounds. Then tune <code>num_leaves</code>/<code>max_depth</code>, row and column subsampling, and regularisation.</p>`, code: R`
import numpy as np
import lightgbm as lgb
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.metrics import roc_auc_score

X, y = make_classification(n_samples=5000, n_features=20, n_informative=8, weights=[0.85], random_state=0)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, random_state=0, stratify=y)
X_tr, X_va, y_tr, y_va = train_test_split(X_tr, y_tr, test_size=0.2, random_state=0, stratify=y_tr)

model = lgb.LGBMClassifier(n_estimators=2000, learning_rate=0.05, num_leaves=31,
                           subsample=0.8, subsample_freq=1, colsample_bytree=0.8, verbose=-1)
model.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], eval_metric="auc",
          callbacks=[lgb.early_stopping(50, verbose=False)])
print("trees used:", model.best_iteration_ < 2000)
print("test AUC:", round(roc_auc_score(y_te, model.predict_proba(X_te)[:, 1]), 3) > 0.9)
top = np.argsort(model.feature_importances_)[::-1][:3]
print("top features:", len(top))`, output: R`
trees used: True
test AUC: True
top features: 3` },
      { t: "Equivalent XGBoost code", code: { title: "Example (not run here)", py: R`
import xgboost as xgb
model = xgb.XGBClassifier(
    n_estimators=2000, learning_rate=0.05, max_depth=6,
    subsample=0.8, colsample_bytree=0.8,
    eval_metric="auc", early_stopping_rounds=50,
    tree_method="hist", device="cuda",        # or "cpu"
)
model.fit(X_tr, y_tr, eval_set=[(X_va, y_va)], verbose=False)
print(model.best_iteration)` } },
    ],
    pitfalls: ["Early stopping on the test set (it becomes part of training).", "Huge num_leaves on small data (overfitting).", "Target leakage through features computed with future information."],
    recall: [["What does each new tree fit in boosting?", "The residuals / negative gradient of the current ensemble's loss."], ["What does early stopping choose?", "The number of trees, using a validation set."], ["Which library grows trees leaf-wise?", "LightGBM."], ["Best for many categorical features?", "CatBoost."]],
  },
  {
    id: "pytorch-tensors", title: "PyTorch 1: tensors, devices and autograd",
    lead: "Tensors are NumPy arrays that can live on a GPU and remember how they were computed, so gradients come for free.",
    sections: [
      { t: "Tensors: NumPy-like, GPU-ready", body: `<p>A <code>torch.Tensor</code> has a shape, dtype and <b>device</b> (<code>cpu</code>, <code>cuda</code>, <code>mps</code> on Apple). Most NumPy knowledge transfers: indexing, broadcasting, reductions with <code>dim=</code> instead of <code>axis=</code>, <code>@</code> for matmul. Move data with <code>.to(device)</code>; operations require all tensors on the same device. Convert with <code>torch.from_numpy</code> (shares memory) and <code>.numpy()</code> (CPU only).</p>`, code: R`
import torch
import numpy as np
device = "cuda" if torch.cuda.is_available() else "cpu"
x = torch.tensor([[1., 2.], [3., 4.]])
print(x.shape, x.dtype, x.device)
y = torch.randn(2, 3, generator=torch.Generator().manual_seed(0))
print((x @ torch.ones(2, 3)).shape, x.sum(dim=0), x.mean())
print(x.to(device).device.type in ("cpu", "cuda"))
a = np.arange(3.0); t = torch.from_numpy(a); a[0] = 100
print(t)                               # shares memory with the NumPy array
print(torch.zeros(2, 2, dtype=torch.bfloat16).dtype, x.unsqueeze(0).shape, x.view(-1).shape)`, output: R`
torch.Size([2, 2]) torch.float32 cpu
torch.Size([2, 3]) tensor([4., 6.]) tensor(2.5000)
True
tensor([100.,   1.,   2.], dtype=torch.float64)
torch.bfloat16 torch.Size([1, 2, 2]) torch.Size([4])` },
      { t: "Autograd: automatic differentiation", body: `<p>If a tensor has <code>requires_grad=True</code>, PyTorch records every operation on it in a <b>computation graph</b>. Calling <code>.backward()</code> on a scalar result walks the graph backwards applying the chain rule and stores ∂result/∂x in <code>x.grad</code>. Gradients <b>accumulate</b> across backward calls, so you zero them each training step. Wrap inference in <code>torch.no_grad()</code> (or <code>torch.inference_mode()</code>) to skip graph building and save memory.</p>`,
        diagram: D.flow([{ t: "w, x", s: "leaf tensors", c: "acc" }, { t: "z = w * x", s: "MulBackward" }, { t: "loss = (z − y)²", s: "PowBackward", c: "vio" }, { t: "loss.backward()", s: "chain rule ←", c: "hi" }, { t: "w.grad", s: "∂loss/∂w", c: "alt" }]), caption: "The forward pass builds the graph; backward() fills .grad.", code: R`
import torch
w = torch.tensor(2.0, requires_grad=True)
x, y = torch.tensor(3.0), torch.tensor(10.0)
loss = (w * x - y) ** 2          # (6 - 10)^2 = 16
loss.backward()
print(loss.item(), w.grad.item())  # d/dw = 2 (wx - y) x = 2 * (-4) * 3 = -24

loss2 = (w * x - y) ** 2
loss2.backward()
print(w.grad.item())               # accumulated: -48
w.grad.zero_()

with torch.no_grad():
    w -= 0.01 * torch.tensor(-24.0)   # a manual gradient-descent step
print(round(w.item(), 2), w.requires_grad)`, output: R`
16.0 -24.0
-48.0
2.24 True` },
      { t: "Gradient descent by hand with autograd", code: R`
import torch
torch.manual_seed(0)
X = torch.linspace(-1, 1, 100).unsqueeze(1)
y = 3 * X + 0.5 + 0.1 * torch.randn_like(X)
w = torch.zeros(1, requires_grad=True); b = torch.zeros(1, requires_grad=True)
for step in range(300):
    loss = ((X * w + b - y) ** 2).mean()
    loss.backward()
    with torch.no_grad():
        w -= 0.1 * w.grad; b -= 0.1 * b.grad
        w.grad.zero_(); b.grad.zero_()
print(f"w={w.item():.2f} b={b.item():.2f} loss={loss.item():.4f}")`, output: R`
w=3.00 b=0.50 loss=0.0105` },
    ],
    pitfalls: ["Mixing devices (RuntimeError: expected all tensors to be on the same device).", "Forgetting to zero gradients so they accumulate.", "Storing loss tensors (with graphs) in a list instead of loss.item().", "Calling .numpy() on a CUDA tensor or one requiring grad (use .detach().cpu().numpy())."],
    recall: [["How do you move a tensor to the GPU?", "t.to(\"cuda\") (or .cuda())."], ["What does loss.backward() do?", "Computes gradients of loss with respect to all tensors requiring grad, storing them in .grad."], ["Why zero gradients each step?", "They accumulate across backward calls."], ["Context to disable graph building?", "torch.no_grad() or torch.inference_mode()."], ["Reduction argument name in PyTorch?", "dim (NumPy uses axis)."]],
  },
  {
    id: "pytorch-training", title: "PyTorch 2: modules, data loading and the training loop",
    lead: "nn.Module, Dataset and DataLoader, optimizers, the canonical loop, evaluation, checkpoints and mixed precision.",
    sections: [
      { t: "nn.Module: defining models", body: `<p>Models subclass <code>nn.Module</code>. Create layers in <code>__init__</code> (they register their parameters automatically) and describe the computation in <code>forward</code>. Call the model like a function, <code>model(x)</code>, which runs <code>forward</code> plus hooks. <code>model.parameters()</code> yields every trainable tensor; <code>model.train()</code> / <code>model.eval()</code> switch dropout and batch-norm behaviour.</p>`, code: R`
import torch
from torch import nn

class MLP(nn.Module):
    def __init__(self, d_in, d_hidden, n_classes, p_drop=0.1):
        super().__init__()
        self.net = nn.Sequential(
            nn.Linear(d_in, d_hidden), nn.GELU(), nn.Dropout(p_drop),
            nn.Linear(d_hidden, n_classes),
        )
    def forward(self, x):
        return self.net(x)              # logits, no softmax (the loss does it)

model = MLP(20, 64, 3)
print(model)
print(sum(p.numel() for p in model.parameters()), "parameters")
print(model(torch.randn(8, 20)).shape)`, output: R`
MLP(
  (net): Sequential(
    (0): Linear(in_features=20, out_features=64, bias=True)
    (1): GELU(approximate='none')
    (2): Dropout(p=0.1, inplace=False)
    (3): Linear(in_features=64, out_features=3, bias=True)
  )
)
1539 parameters
torch.Size([8, 3])` },
      { t: "Dataset and DataLoader", body: `<p>A <code>Dataset</code> implements <code>__len__</code> and <code>__getitem__(i)</code> (the data model from Core Python ch. 12). A <code>DataLoader</code> wraps it to produce shuffled <b>mini-batches</b>, stacking samples into tensors, and can load in parallel worker processes (<code>num_workers</code>) with <code>pin_memory=True</code> for faster GPU transfer. A custom <code>collate_fn</code> handles variable-length data such as padding token sequences.</p>`, code: R`
import torch
from torch.utils.data import Dataset, DataLoader

class ToyText(Dataset):
    def __init__(self, texts, labels, vocab):
        self.items = [([vocab.get(w, 1) for w in t.split()], l) for t, l in zip(texts, labels)]
    def __len__(self):
        return len(self.items)
    def __getitem__(self, i):
        ids, label = self.items[i]
        return torch.tensor(ids), torch.tensor(label)

def pad_collate(batch):
    seqs, labels = zip(*batch)
    padded = torch.nn.utils.rnn.pad_sequence(seqs, batch_first=True, padding_value=0)
    return padded, torch.stack(labels)

vocab = {"<pad>": 0, "<unk>": 1, "good": 2, "bad": 3, "very": 4, "movie": 5}
ds = ToyText(["very good movie", "bad", "good", "very very bad movie"], [1, 0, 1, 0], vocab)
dl = DataLoader(ds, batch_size=2, shuffle=False, collate_fn=pad_collate)
for x, y in dl:
    print(x.tolist(), y.tolist())`, output: R`
[[4, 2, 5], [3, 0, 0]] [1, 0]
[[2, 0, 0, 0], [4, 4, 3, 5]] [1, 0]` },
      { t: "The canonical training loop", body: `<p>Every PyTorch training loop has the same five steps per batch: <b>forward</b> (compute predictions), <b>loss</b>, <b>zero_grad</b>, <b>backward</b>, <b>optimizer.step</b>. Around that: loop over epochs, switch <code>train()</code>/<code>eval()</code>, evaluate on validation data under <code>no_grad</code>, adjust the learning rate with a scheduler, and save checkpoints. <code>AdamW</code> is the default optimizer for transformers; <code>CrossEntropyLoss</code> takes raw logits and integer class labels.</p>`,
        diagram: D.cycle(["forward: logits = model(x)", "loss = loss_fn(logits, y)", "optimizer.zero_grad()", "loss.backward()", "optimizer.step()"], "per batch", { label: "training step" }), caption: "Five lines that train every neural network, from an MLP to an LLM.", code: R`
import torch
from torch import nn
from torch.utils.data import TensorDataset, DataLoader, random_split
torch.manual_seed(0)

# synthetic 3-class data
X = torch.randn(3000, 20)
true_W = torch.randn(20, 3)
y = (X @ true_W + 0.5 * torch.randn(3000, 3)).argmax(dim=1)
train_ds, val_ds = random_split(TensorDataset(X, y), [2400, 600], generator=torch.Generator().manual_seed(0))
train_dl = DataLoader(train_ds, batch_size=64, shuffle=True)
val_dl = DataLoader(val_ds, batch_size=256)

device = "cuda" if torch.cuda.is_available() else "cpu"
model = nn.Sequential(nn.Linear(20, 64), nn.GELU(), nn.Linear(64, 3)).to(device)
opt = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=0.01)
sched = torch.optim.lr_scheduler.CosineAnnealingLR(opt, T_max=10)
loss_fn = nn.CrossEntropyLoss()

for epoch in range(10):
    model.train()
    for xb, yb in train_dl:
        xb, yb = xb.to(device), yb.to(device)
        logits = model(xb)                 # 1. forward
        loss = loss_fn(logits, yb)         # 2. loss
        opt.zero_grad()                    # 3. clear old gradients
        loss.backward()                    # 4. backprop
        opt.step()                         # 5. update weights
    sched.step()
    model.eval(); correct = 0
    with torch.no_grad():
        for xb, yb in val_dl:
            correct += (model(xb.to(device)).argmax(1) == yb.to(device)).sum().item()
    if epoch % 3 == 0 or epoch == 9:
        print(f"epoch {epoch}  train loss {loss.item():.3f}  val acc {correct / len(val_ds):.3f}")

torch.save({"model": model.state_dict(), "opt": opt.state_dict(), "epoch": epoch}, "ckpt.pt")
state = torch.load("ckpt.pt", weights_only=True)
print(list(state["model"].keys())[:2])`, output: R`
epoch 0  train loss 0.610  val acc 0.882
epoch 3  train loss 0.202  val acc 0.937
epoch 6  train loss 0.110  val acc 0.942
epoch 9  train loss 0.116  val acc 0.940
['0.weight', '0.bias']` },
      { t: "Mixed precision, gradient clipping and other essentials", body: `<p>On GPUs, train in <b>bfloat16 autocast</b>: matmuls run in bf16 (2× less memory traffic, tensor cores) while weights stay in fp32. <b>Gradient clipping</b> caps the gradient norm to avoid spikes. <b>Gradient accumulation</b> simulates a larger batch by stepping every N mini-batches. <code>torch.compile(model)</code> fuses operations for speed. For multi-GPU training use <b>DDP</b> or <b>FSDP</b>, usually through Hugging Face Accelerate or Lightning, which wrap this loop.</p>`, code: { title: "Example (not run here)", py: R`
model = torch.compile(model)                       # optional speed-up
accum = 4
for i, (xb, yb) in enumerate(train_dl):
    xb, yb = xb.cuda(non_blocking=True), yb.cuda(non_blocking=True)
    with torch.autocast("cuda", dtype=torch.bfloat16):
        loss = loss_fn(model(xb), yb) / accum
    loss.backward()
    if (i + 1) % accum == 0:
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
        opt.step(); opt.zero_grad(set_to_none=True); sched.step()` } },
    ],
    pitfalls: ["Forgetting model.eval() during validation (dropout stays on).", "Applying softmax before CrossEntropyLoss (it expects raw logits).", "Calling optimizer.step() before backward(), or never zeroing grads.", "Loading checkpoints with weights_only=False from untrusted sources (pickle code execution)."],
    why: [["Why does CrossEntropyLoss take logits?", "It combines log-softmax and negative log-likelihood in one numerically stable operation."], ["Why mini-batches?", "They give a noisy but cheap gradient estimate and use GPU parallelism; full-batch is too slow and single samples are too noisy."]],
    recall: [["Where do you define layers vs computation in nn.Module?", "Layers in __init__, computation in forward."], ["Five steps of a training step?", "forward, loss, zero_grad, backward, step."], ["What two methods does a Dataset need?", "__len__ and __getitem__."], ["Default optimizer for transformers?", "AdamW."], ["Save model weights?", "torch.save(model.state_dict(), path)."]],
  },
  {
    id: "tf-jax", title: "TensorFlow/Keras and JAX",
    lead: "Read and write the other two major frameworks: Keras's high-level API and JAX's functional, compiled style.",
    sections: [
      { t: "Keras 3: high-level and multi-backend", body: `<p>Keras is the high-level API that historically ran on TensorFlow; <b>Keras 3</b> runs the same code on TensorFlow, JAX or PyTorch backends. You define a model with <code>Sequential</code> or the functional API, <code>compile</code> it with an optimizer, loss and metrics, and call <code>fit</code>: the training loop from the previous chapter is built in. TensorFlow remains common in production at Google-scale companies, on mobile (<b>LiteRT</b>, formerly TFLite) and in older codebases; new research mostly uses PyTorch or JAX.</p>`, code: { title: "Example (not run here)", py: R`
import keras
from keras import layers

model = keras.Sequential([
    keras.Input(shape=(20,)),
    layers.Dense(64, activation="gelu"),
    layers.Dropout(0.1),
    layers.Dense(3),                                   # logits
])
model.compile(optimizer=keras.optimizers.AdamW(3e-3),
              loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True),
              metrics=["accuracy"])
history = model.fit(X_train, y_train, validation_split=0.2, epochs=10, batch_size=64,
                    callbacks=[keras.callbacks.EarlyStopping(patience=3, restore_best_weights=True)])
model.evaluate(X_test, y_test)
model.save("model.keras")` } },
      { t: "TensorFlow essentials: tf.data, GradientTape and tf.function", body: `<p><code>tf.data</code> builds fast input pipelines (map, shuffle, batch, prefetch). <code>tf.GradientTape</code> records operations for custom training steps (the equivalent of autograd). <code>@tf.function</code> traces Python into a graph for speed and export (SavedModel, TF Serving).</p>`, code: { title: "Example (not run here)", py: R`
import tensorflow as tf
ds = (tf.data.Dataset.from_tensor_slices((X, y))
        .shuffle(10_000).batch(64).prefetch(tf.data.AUTOTUNE))

@tf.function
def train_step(x, y):
    with tf.GradientTape() as tape:
        logits = model(x, training=True)
        loss = loss_fn(y, logits)
    grads = tape.gradient(loss, model.trainable_variables)
    optimizer.apply_gradients(zip(grads, model.trainable_variables))
    return loss` } },
      { t: "JAX: NumPy + grad + jit + vmap", body: `<p>JAX is NumPy with composable function transformations: <code>jax.grad(f)</code> returns a function computing the gradient of <code>f</code>; <code>jax.jit(f)</code> compiles <code>f</code> with XLA for CPU, GPU or <b>TPU</b>; <code>jax.vmap(f)</code> vectorises a per-example function over a batch. Functions must be <b>pure</b> (no side effects) and arrays are immutable; randomness uses explicit keys. Google DeepMind and many frontier labs train on TPUs with JAX; neural network libraries on top include <b>Flax</b> (NNX) and <b>Optax</b> for optimizers.</p>`, code: { title: "Example (not run here)", py: R`
import jax, jax.numpy as jnp

def loss(w, x, y):
    return jnp.mean((x @ w - y) ** 2)

grad_fn = jax.jit(jax.grad(loss))           # compiled gradient function
key = jax.random.key(0)
x = jax.random.normal(key, (100, 3)); w_true = jnp.array([1., -2., 0.5]); y = x @ w_true
w = jnp.zeros(3)
for _ in range(200):
    w = w - 0.1 * grad_fn(w, x, y)          # pure update: returns a new array
print(w)                                    # ≈ [ 1. -2.  0.5]

per_example = jax.vmap(lambda xi, yi: (xi @ w - yi) ** 2)   # batched without a loop
print(per_example(x, y).shape)              # (100,)` } },
      { t: "Choosing a framework", body: `<table class="mini-table"><thead><tr><th></th><th>PyTorch</th><th>TensorFlow/Keras</th><th>JAX</th></tr></thead><tbody>
<tr><td>Style</td><td>Eager, object-oriented, Pythonic</td><td>High-level fit(); graphs via tf.function</td><td>Functional, pure functions + transforms</td></tr>
<tr><td>Strength</td><td>Research and open models (Hugging Face), huge ecosystem</td><td>Production legacy, mobile/edge, Keras simplicity</td><td>TPUs, large-scale training, speed via XLA</td></tr>
<tr><td>Learn first?</td><td>Yes: default for AI engineering</td><td>Know how to read it</td><td>Learn if you target TPUs or research labs using it</td></tr></tbody></table>` },
    ],
    recall: [["What does Keras 3 add?", "One Keras API running on TensorFlow, JAX or PyTorch backends."], ["TensorFlow equivalent of autograd?", "tf.GradientTape."], ["Three core JAX transforms?", "grad, jit, vmap."], ["Why must JAX functions be pure?", "So they can be traced, compiled and transformed safely."]],
  }
);
})();
