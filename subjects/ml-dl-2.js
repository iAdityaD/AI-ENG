/* Machine learning and deep learning, deeper concept chapters (Milestone 5). */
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
const insertML = mk("machine-learning");
const insertDL = mk("deep-learning");

insertML(null, {
  id: "ml-start", title: "Start here: what machine learning is",
  lead: "Learning a function from examples instead of writing rules: the kinds of learning, the vocabulary, and a first model trained end to end.",
  sections: [
    { t: "Rules vs learning", body: `<p>Traditional programming: you write the rules, the program applies them to data. Machine learning: you provide <b>examples</b> (inputs and, usually, the desired outputs) and an algorithm searches for a function that maps inputs to outputs well, including on examples it has not seen. You choose the <b>model family</b> (lines, trees, neural networks), the <b>loss</b> (how wrong a prediction is), and the <b>optimiser</b> (how to search); the data decides the parameters.</p>`,
      diagram: D.flow([{ t: "examples (x, y)", s: "training data" }, { t: "model f(x; θ)", s: "family + parameters", c: "acc" }, { t: "loss(f(x), y)", s: "how wrong", c: "hi" }, { t: "optimiser", s: "adjust θ", c: "vio" }, { t: "f generalises", s: "to new x", c: "alt" }]), caption: "Learning is optimisation of a loss over examples, judged on unseen data." },
    { t: "Kinds of learning", body: `<table class="mini-table"><thead><tr><th>Kind</th><th>Data</th><th>Examples</th></tr></thead><tbody>
<tr><td>Supervised: regression</td><td>Inputs with numeric targets</td><td>Price, demand, latency prediction</td></tr>
<tr><td>Supervised: classification</td><td>Inputs with category labels</td><td>Spam, fraud, intent, sentiment</td></tr>
<tr><td>Unsupervised</td><td>Inputs only</td><td>Clustering customers, topic discovery, anomaly detection</td></tr>
<tr><td>Self-supervised</td><td>Labels created from the data itself</td><td>Next-token prediction (LLM pre-training), masked image modelling</td></tr>
<tr><td>Reinforcement learning</td><td>Actions and rewards from an environment</td><td>Game play, robotics, RLHF / RL on verifiable rewards for LLMs</td></tr></tbody></table>` },
    { t: "Vocabulary", body: `<ul><li><b>Features</b> (X): the input columns. <b>Label/target</b> (y): what to predict. A row is a <b>sample</b> or example.</li><li><b>Parameters</b>: learned from data (weights). <b>Hyperparameters</b>: chosen by you (learning rate, tree depth).</li><li><b>Training set</b> fits parameters; <b>validation set</b> chooses hyperparameters and models; <b>test set</b> estimates final performance once, at the end.</li><li><b>Generalisation</b>: performance on new data from the same distribution. <b>Overfitting</b>: great on training data, worse on new data.</li><li><b>Inference</b>: using the trained model to predict.</li></ul>` },
    { t: "A first model, end to end", body: `<p>The whole workflow in a few lines: load data, split, train, evaluate on held-out data, and compare with a trivial <b>baseline</b> (always do this: a model is only useful if it beats the obvious guess).</p>`, code: R`
from sklearn.datasets import load_wine
from sklearn.model_selection import train_test_split
from sklearn.dummy import DummyClassifier
from sklearn.tree import DecisionTreeClassifier
from sklearn.metrics import accuracy_score

X, y = load_wine(return_X_y=True)
print("samples, features:", X.shape, "classes:", sorted(set(y.tolist())))
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)

baseline = DummyClassifier(strategy="most_frequent").fit(X_tr, y_tr)
tree = DecisionTreeClassifier(max_depth=3, random_state=0).fit(X_tr, y_tr)
print("baseline accuracy:", round(accuracy_score(y_te, baseline.predict(X_te)), 3))
print("tree     accuracy:", round(accuracy_score(y_te, tree.predict(X_te)), 3))
print("train    accuracy:", round(accuracy_score(y_tr, tree.predict(X_tr)), 3))`, output: R`
samples, features: (178, 13) classes: [0, 1, 2]
baseline accuracy: 0.389
tree     accuracy: 0.963
train    accuracy: 0.984` },
  ],
  recall: [["Parameter vs hyperparameter?", "Parameters are learned; hyperparameters are set by you."], ["Purpose of the validation set?", "Choosing hyperparameters and models."], ["When do you use the test set?", "Once, at the end, for the final estimate."], ["What kind of learning is LLM pre-training?", "Self-supervised (next-token prediction)."], ["Why train a baseline?", "To know whether the model beats a trivial guess."]],
});

insertML("linear", {
  id: "ml-biasvar", title: "Overfitting, underfitting and the bias–variance trade-off",
  lead: "Why a model that is too simple and a model that is too flexible both fail, how to see it in learning curves, and what to do about it.",
  sections: [
    { t: "Underfitting and overfitting", body: `<p>A model <b>underfits</b> when it is too simple to capture the pattern: high error on training and validation data (<b>high bias</b>). It <b>overfits</b> when it is so flexible that it memorises noise: low training error, high validation error (<b>high variance</b>). Expected error on new data = bias² + variance + irreducible noise. Making a model more flexible lowers bias and raises variance; the goal is the sweet spot.</p>`,
      diagram: D.flow([{ t: "too simple", s: "high bias: underfit", c: "hi" }, { t: "just right", s: "low validation error", c: "alt" }, { t: "too flexible", s: "high variance: overfit", c: "hi" }]), caption: "Model complexity on one axis; validation error is U-shaped along it.", code: R`
import numpy as np
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.linear_model import LinearRegression
from sklearn.pipeline import make_pipeline
from sklearn.metrics import mean_squared_error
rng = np.random.default_rng(0)
x = np.sort(rng.uniform(-3, 3, 40)); y = np.sin(x) + rng.normal(0, 0.3, 40)
xv = np.sort(rng.uniform(-3, 3, 200)); yv = np.sin(xv) + rng.normal(0, 0.3, 200)
for degree in [1, 3, 5, 15]:
    m = make_pipeline(PolynomialFeatures(degree), StandardScaler(), LinearRegression()).fit(x[:, None], y)
    tr = mean_squared_error(y, m.predict(x[:, None])); va = mean_squared_error(yv, m.predict(xv[:, None]))
    print(f"degree {degree:>2}: train MSE {tr:.3f}  validation MSE {va:.3f}")`, output: R`
degree  1: train MSE 0.250  validation MSE 0.301
degree  3: train MSE 0.108  validation MSE 0.109
degree  5: train MSE 0.089  validation MSE 0.132
degree 15: train MSE 0.062  validation MSE 0.147` },
    { t: "Learning curves", body: `<p>Plot training and validation scores against the number of training examples. <b>High bias</b>: both curves converge to a poor score; more data will not help, so use a richer model or better features. <b>High variance</b>: a large gap between them that narrows as data grows; more data, regularisation or a simpler model helps.</p>`, code: R`
import numpy as np
from sklearn.datasets import load_digits
from sklearn.model_selection import learning_curve
from sklearn.tree import DecisionTreeClassifier
X, y = load_digits(return_X_y=True)
sizes, tr, va = learning_curve(DecisionTreeClassifier(random_state=0), X, y, cv=5,
                               train_sizes=[0.1, 0.3, 0.6, 1.0])
for n, a, b in zip(sizes, tr.mean(axis=1), va.mean(axis=1)):
    print(f"n={n:>4}  train {a:.3f}  validation {b:.3f}  gap {a - b:.3f}")`, output: R`
n= 143  train 1.000  validation 0.524  gap 0.476
n= 431  train 1.000  validation 0.663  gap 0.337
n= 862  train 1.000  validation 0.731  gap 0.269
n=1437  train 1.000  validation 0.786  gap 0.214` },
    { t: "Regularisation: controlling flexibility", body: `<p><b>Regularisation</b> adds a penalty for complexity. <b>L2 (ridge)</b> adds λ‖w‖², shrinking all weights smoothly; <b>L1 (lasso)</b> adds λ‖w‖₁ and drives some weights exactly to zero (feature selection). For trees: limit depth, minimum samples per leaf. For neural networks: weight decay, dropout, early stopping, data augmentation. Tune λ with cross-validation.</p>`, code: R`
import numpy as np
from sklearn.linear_model import Ridge, Lasso
from sklearn.preprocessing import PolynomialFeatures, StandardScaler
from sklearn.pipeline import make_pipeline
from sklearn.metrics import mean_squared_error
rng = np.random.default_rng(0)
x = np.sort(rng.uniform(-3, 3, 40)); y = np.sin(x) + rng.normal(0, 0.3, 40)
xv = np.sort(rng.uniform(-3, 3, 200)); yv = np.sin(xv) + rng.normal(0, 0.3, 200)
for name, reg in [("ridge a=0.001", Ridge(alpha=0.001)), ("ridge a=1", Ridge(alpha=1.0)), ("lasso a=0.01", Lasso(alpha=0.01, max_iter=50_000))]:
    m = make_pipeline(PolynomialFeatures(15), StandardScaler(), reg).fit(x[:, None], y)
    coef = m[-1].coef_
    print(f"{name:<14} val MSE {mean_squared_error(yv, m.predict(xv[:, None])):.3f}  |w| {np.abs(coef).sum():8.2f}  zeros {int((np.abs(coef) < 1e-6).sum())}")`, output: R`
ridge a=0.001  val MSE 0.127  |w|    40.72  zeros 1
ridge a=1      val MSE 0.133  |w|     3.08  zeros 1
lasso a=0.01   val MSE 0.121  |w|     2.61  zeros 12` },
  ],
  recall: [["Symptoms of high bias?", "Poor training and validation scores."], ["Symptoms of high variance?", "Good training score, much worse validation score."], ["Does more data fix high bias?", "No; use a richer model or better features."], ["L1 vs L2 effect on weights?", "L1 zeroes some weights; L2 shrinks all smoothly."]],
});

insertML("trees", {
  id: "ml-tree-scratch", title: "Decision trees from scratch: impurity and splits",
  lead: "How a tree chooses its questions: Gini impurity, entropy and information gain computed by hand, then a working tree in 40 lines.",
  sections: [
    { t: "Impurity measures", body: `<p>A node is <b>pure</b> if all its samples share one class. For class proportions pₖ in a node: <b>Gini impurity</b> = 1 − Σ pₖ² (chance two random samples disagree); <b>entropy</b> = −Σ pₖ log₂ pₖ (bits of uncertainty). A 50/50 node has Gini 0.5 and entropy 1; a pure node has 0 for both. A split's quality is the drop in weighted impurity: the <b>information gain</b>.</p>`, code: R`
import numpy as np
def gini(labels):
    _, c = np.unique(labels, return_counts=True); p = c / c.sum()
    return 1 - (p ** 2).sum()
def entropy(labels):
    _, c = np.unique(labels, return_counts=True); p = c / c.sum()
    return -(p * np.log2(p)).sum()
for node in [[0, 0, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1]]:
    print(node, round(gini(node), 3), round(entropy(node), 3) + 0.0)
parent = [0] * 5 + [1] * 5
left, right = [0, 0, 0, 0, 1], [0, 1, 1, 1, 1]
gain = gini(parent) - (len(left) * gini(left) + len(right) * gini(right)) / len(parent)
print("Gini gain of the split:", round(gain, 3))`, output: R`
[0, 0, 1, 1] 0.5 1.0
[0, 0, 0, 1] 0.375 0.811
[1, 1, 1, 1] 0.0 0.0
Gini gain of the split: 0.18` },
    { t: "Building a tree recursively", body: `<p>At each node, try every feature and every threshold, keep the split with the largest impurity decrease, and recurse into both children until a stopping rule (max depth, minimum samples, purity). Predict the majority class of the leaf. That greedy search is all a decision tree is; random forests average many trees trained on bootstrap samples with random feature subsets, and boosting adds trees that fix previous errors.</p>`,
      diagram: D.flow([{ t: "node", s: "all samples" }, { t: "best split", s: "feature ≤ threshold?", c: "acc" }, { t: "left / right", s: "recurse", c: "vio" }, { t: "leaf", s: "majority class", c: "alt" }]), caption: "Greedy recursive partitioning.", code: R`
import numpy as np
from sklearn.datasets import load_iris
from sklearn.model_selection import train_test_split

def gini(y):
    p = np.bincount(y) / len(y); return 1 - (p ** 2).sum()

def best_split(X, y):
    best = (None, None, 0.0)
    for f in range(X.shape[1]):
        for t in np.unique(X[:, f]):
            l = X[:, f] <= t
            if l.all() or (~l).all():
                continue
            gain = gini(y) - (l.sum() * gini(y[l]) + (~l).sum() * gini(y[~l])) / len(y)
            if gain > best[2]:
                best = (f, t, gain)
    return best

def build(X, y, depth=0, max_depth=3):
    f, t, gain = best_split(X, y)
    if depth == max_depth or f is None:
        return int(np.bincount(y).argmax())
    l = X[:, f] <= t
    return (f, t, build(X[l], y[l], depth + 1, max_depth), build(X[~l], y[~l], depth + 1, max_depth))

def predict(node, x):
    while isinstance(node, tuple):
        f, t, left, right = node
        node = left if x[f] <= t else right
    return node

X, y = load_iris(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.3, random_state=0, stratify=y)
tree = build(X_tr, y_tr)
print("root split: feature", tree[0], "<=", tree[1])
print("test accuracy:", round(np.mean([predict(tree, x) == t for x, t in zip(X_te, y_te)]), 3))`, output: R`
root split: feature 2 <= 1.7
test accuracy: 0.911` },
  ],
  recall: [["Gini impurity?", "1 − Σ pₖ²."], ["Entropy of a 50/50 node?", "1 bit."], ["How does a tree pick a split?", "The feature and threshold with the largest impurity decrease."], ["Random forest = ?", "Many trees on bootstrap samples with random feature subsets, averaged."]],
});

insertML("unsupervised", {
  id: "ml-kmeans-scratch", title: "k-means from scratch and choosing k",
  lead: "The two-step loop behind the most used clustering algorithm, its failure modes, and how to pick the number of clusters.",
  sections: [
    { t: "The algorithm", body: `<p>k-means partitions points into k clusters by minimising the sum of squared distances to each cluster's centre (<b>inertia</b>). Start with k centres (k-means++ spreads them out), then repeat: (1) <b>assign</b> each point to its nearest centre, (2) <b>update</b> each centre to the mean of its points, until assignments stop changing. Each step can only lower inertia, so it converges, but possibly to a local optimum: run it several times.</p>`,
      diagram: D.cycle(["assign to nearest centre", "move centre to mean", "check change"], "k-means", { label: "k-means loop" }), caption: "Assign, update, repeat.", code: R`
import numpy as np
rng = np.random.default_rng(0)
X = np.vstack([rng.normal(c, 0.5, (50, 2)) for c in ([0, 0], [4, 0], [2, 3])])

def kmeans(X, k, iters=100, seed=0):
    r = np.random.default_rng(seed)
    C = X[r.choice(len(X), k, replace=False)]
    for it in range(iters):
        labels = np.argmin(((X[:, None, :] - C[None]) ** 2).sum(-1), axis=1)
        newC = np.array([X[labels == j].mean(axis=0) for j in range(k)])
        if np.allclose(newC, C):
            break
        C = newC
    inertia = ((X - C[labels]) ** 2).sum()
    return labels, C, inertia, it

labels, C, inertia, it = kmeans(X, 3)
print("converged after", it, "iterations; inertia", round(inertia, 1))
print(np.round(C[np.argsort(C[:, 0])], 2))`, output: R`
converged after 3 iterations; inertia 75.6
[[-0.01  0.09]
 [ 1.82  3.04]
 [ 3.94  0.01]]` },
    { t: "Choosing k: elbow and silhouette", body: `<p>Inertia always falls as k grows, so look for the <b>elbow</b> where improvements flatten. The <b>silhouette score</b> (−1 to 1) compares how close each point is to its own cluster versus the nearest other one; pick the k that maximises it. Limitations: k-means assumes roughly round, similarly sized clusters and needs scaled features; use DBSCAN/HDBSCAN for odd shapes and noise, and Gaussian mixtures for soft assignments. Clustering embeddings with k-means is a fast way to discover topics in a document collection.</p>`, code: R`
import numpy as np
from sklearn.cluster import KMeans
from sklearn.metrics import silhouette_score
rng = np.random.default_rng(0)
X = np.vstack([rng.normal(c, 0.5, (50, 2)) for c in ([0, 0], [4, 0], [2, 3])])
for k in range(2, 7):
    km = KMeans(n_clusters=k, n_init=10, random_state=0).fit(X)
    print(k, round(km.inertia_, 1), round(silhouette_score(X, km.labels_), 3))`, output: R`
2 376.9 0.536
3 75.6 0.737
4 64.4 0.602
5 54.9 0.482
6 46.2 0.344` },
  ],
  recall: [["Two steps of k-means?", "Assign points to nearest centre; move centres to the mean of their points."], ["What does k-means minimise?", "Inertia: sum of squared distances to assigned centres."], ["Why run k-means several times?", "It can converge to a local optimum."], ["Metric to choose k?", "Silhouette score (or the elbow in inertia)."]],
});

insertDL("mlp", {
  id: "dl-mlp-scratch", title: "A neural network from scratch in NumPy",
  lead: "Forward pass, loss, backpropagation and gradient descent for a two-layer network, written out explicitly, solving a problem no linear model can.",
  sections: [
    { t: "The problem: a non-linear boundary", body: `<p>Two interleaving half-moons cannot be separated by a straight line, so logistic regression fails. A hidden layer with a non-linear activation bends the input space until the classes become separable. We will write every step ourselves: shapes, forward pass, softmax cross-entropy, backward pass with the chain rule, and parameter updates.</p>`,
      diagram: D.flow([{ t: "X (N×2)", s: "input" }, { t: "H = tanh(XW₁ + b₁)", s: "(N×16)", c: "acc" }, { t: "Z = HW₂ + b₂", s: "logits (N×2)", c: "vio" }, { t: "softmax + CE", s: "loss", c: "hi" }]), caption: "Forward pass; the backward pass runs the same chain in reverse." },
    { t: "The full implementation", body: `<p>Backward pass, derived with the chain rule and the matrix-calculus shape rule: dZ = (P − Y)/N; dW₂ = HᵀdZ; db₂ = Σ dZ; dH = dZ W₂ᵀ; through tanh: dA = dH ⊙ (1 − H²); dW₁ = XᵀdA; db₁ = Σ dA.</p>`, code: R`
import numpy as np
from sklearn.datasets import make_moons
from sklearn.linear_model import LogisticRegression

X, y = make_moons(n_samples=400, noise=0.15, random_state=0)
print("logistic regression accuracy:", round(LogisticRegression().fit(X, y).score(X, y), 3))

rng = np.random.default_rng(0)
N, D_in, H_dim, C = len(X), 2, 16, 2
W1 = rng.normal(0, 1 / np.sqrt(D_in), (D_in, H_dim)); b1 = np.zeros(H_dim)
W2 = rng.normal(0, 1 / np.sqrt(H_dim), (H_dim, C)); b2 = np.zeros(C)
Y = np.eye(C)[y]
lr = 0.5
for step in range(2001):
    # forward
    H = np.tanh(X @ W1 + b1)
    Z = H @ W2 + b2
    Z = Z - Z.max(axis=1, keepdims=True)
    P = np.exp(Z) / np.exp(Z).sum(axis=1, keepdims=True)
    loss = -np.log(P[np.arange(N), y]).mean()
    # backward
    dZ = (P - Y) / N
    dW2, db2 = H.T @ dZ, dZ.sum(axis=0)
    dA = (dZ @ W2.T) * (1 - H ** 2)
    dW1, db1 = X.T @ dA, dA.sum(axis=0)
    # update
    W1 -= lr * dW1; b1 -= lr * db1; W2 -= lr * dW2; b2 -= lr * db2
    if step % 500 == 0:
        print(f"step {step:>4}  loss {loss:.4f}  accuracy {(P.argmax(1) == y).mean():.3f}")`, output: R`
logistic regression accuracy: 0.877
step    0  loss 0.5866  accuracy 0.795
step  500  loss 0.0717  accuracy 0.975
step 1000  loss 0.0498  accuracy 0.980
step 1500  loss 0.0426  accuracy 0.985
step 2000  loss 0.0391  accuracy 0.988`, tip: "Replace the manual backward pass with PyTorch autograd and the numbers match: that is all loss.backward() is doing." },
  ],
  recall: [["Gradient of softmax cross-entropy w.r.t. logits (batch mean)?", "(P − Y)/N."], ["Backprop through tanh?", "Multiply by 1 − tanh² element-wise."], ["Why can't logistic regression solve moons?", "Its decision boundary is a straight line."], ["Why initialise weights with scale 1/√fan_in?", "To keep activation variance stable across layers."]],
});

insertDL("init-norm", {
  id: "dl-losses-acts", title: "Loss functions and activation functions in depth",
  lead: "Which loss for which task, how they relate to probability, and how activation choice affects gradients.",
  sections: [
    { t: "Loss functions and when to use them", body: `<table class="mini-table"><thead><tr><th>Task</th><th>Output layer</th><th>Loss (PyTorch)</th></tr></thead><tbody>
<tr><td>Regression</td><td>Linear</td><td>MSELoss (Gaussian noise), L1Loss (robust to outliers), HuberLoss (both)</td></tr>
<tr><td>Binary / multi-label classification</td><td>One logit per label</td><td>BCEWithLogitsLoss (sigmoid + BCE, stable)</td></tr>
<tr><td>Multi-class classification</td><td>One logit per class</td><td>CrossEntropyLoss (log-softmax + NLL), optional label_smoothing</td></tr>
<tr><td>Language modelling</td><td>Vocabulary logits per position</td><td>CrossEntropyLoss over tokens (ignore_index for padding)</td></tr>
<tr><td>Embeddings / retrieval</td><td>Vectors</td><td>Contrastive (InfoNCE), triplet, cosine embedding loss</td></tr>
<tr><td>Imbalanced classes</td><td>Logits</td><td>Class weights or focal loss</td></tr></tbody></table><p>Each standard loss is a negative log-likelihood under an assumed noise model: MSE assumes Gaussian errors, cross-entropy assumes a categorical distribution. That is why minimising them is maximum likelihood estimation.</p>`, code: R`
import torch
from torch import nn
logits = torch.tensor([[2.0, 0.5, -1.0], [0.1, 0.2, 3.0]])
target = torch.tensor([0, 2])
print(round(nn.CrossEntropyLoss()(logits, target).item(), 4))
manual = -torch.log_softmax(logits, dim=1)[torch.arange(2), target].mean()
print(round(manual.item(), 4))
print(round(nn.CrossEntropyLoss(label_smoothing=0.1)(logits, target).item(), 4))
pred, true = torch.tensor([2.0, 0.0, 10.0]), torch.tensor([1.0, 0.0, 0.0])
print("MSE", round(nn.MSELoss()(pred, true).item(), 3), " L1", round(nn.L1Loss()(pred, true).item(), 3), " Huber", round(nn.HuberLoss()(pred, true).item(), 3))
bce = nn.BCEWithLogitsLoss()(torch.tensor([3.0, -2.0]), torch.tensor([1.0, 0.0]))
print("BCE with logits", round(bce.item(), 4))`, output: R`
0.1755
0.1755
0.3455
MSE 33.667  L1 3.667  Huber 3.333
BCE with logits 0.0878` },
    { t: "Activation functions and their gradients", body: `<p>Without non-linear activations, stacked layers collapse into one linear map. Choices: <b>ReLU</b> (cheap, gradient 1 when active, can die), <b>Leaky ReLU</b> (small slope for negatives), <b>GELU</b> and <b>SiLU/Swish</b> (smooth; standard in transformers), <b>SwiGLU</b> (a gated variant used in Llama-style MLPs), <b>sigmoid</b> and <b>tanh</b> (saturate; used for gates and outputs). Watch the gradient: saturating activations shrink gradients layer after layer.</p>`, code: R`
import torch
x = torch.linspace(-4, 4, 9, requires_grad=True)
for name, fn in [("relu", torch.relu), ("gelu", torch.nn.functional.gelu), ("silu", torch.nn.functional.silu), ("sigmoid", torch.sigmoid), ("tanh", torch.tanh)]:
    y = fn(x)
    g, = torch.autograd.grad(y.sum(), x)
    print(f"{name:<8} grad at -4,0,4: {g[0].item():.3f} {g[4].item():.3f} {g[8].item():.3f}")`, output: R`
relu     grad at -4,0,4: 0.000 0.000 1.000
gelu     grad at -4,0,4: -0.001 0.500 1.001
silu     grad at -4,0,4: -0.053 0.500 1.053
sigmoid  grad at -4,0,4: 0.018 0.250 0.018
tanh     grad at -4,0,4: 0.001 1.000 0.001` },
  ],
  recall: [["Loss for multi-class classification?", "Cross-entropy on logits."], ["Why BCEWithLogitsLoss instead of sigmoid + BCELoss?", "Numerical stability."], ["MSE corresponds to which noise model?", "Gaussian."], ["Activation used in Llama-style MLPs?", "SwiGLU."], ["Why do sigmoid networks suffer vanishing gradients?", "Sigmoid's gradient is at most 0.25 and near 0 when saturated."]],
});

insertDL("attention", {
  id: "dl-gpt-scratch", title: "Build a tiny GPT from scratch in PyTorch",
  lead: "Tokenisation, embeddings, causal self-attention, transformer blocks, training and sampling: a complete character-level language model you can read in one sitting.",
  sections: [
    { t: "The architecture", body: `<p>A GPT is a stack of identical blocks on top of token and position embeddings. Each block: LayerNorm → causal multi-head self-attention → residual add, then LayerNorm → MLP → residual add. A final LayerNorm and a linear layer produce logits over the vocabulary for every position; training minimises next-token cross-entropy. Production models add RoPE positions, RMSNorm, SwiGLU, grouped-query attention, a KV cache and billions of parameters, but the skeleton is this.</p>`,
      diagram: D.stack([{ t: "tokens → token + position embeddings" }, { t: "Block × N: LN → causal attention → +", c: "acc" }, { t: "Block × N: LN → MLP → +", c: "vio" }, { t: "LN → linear → logits over vocab", c: "alt" }, { t: "cross-entropy vs next token", c: "hi" }], { label: "GPT", repeat: [1, 2, "× N"] }), caption: "Read bottom to top: the decoder-only transformer." },
    { t: "The complete model and training loop", code: R`
import torch, torch.nn as nn, torch.nn.functional as F
torch.manual_seed(0)
text = ("to be or not to be that is the question. " * 40 +
        "whether tis nobler in the mind to suffer. " * 40)
chars = sorted(set(text)); stoi = {c: i for i, c in enumerate(chars)}
encode = lambda s: [stoi[c] for c in s]; decode = lambda ids: "".join(chars[i] for i in ids)
data = torch.tensor(encode(text))
V, T, C, H, L = len(chars), 32, 64, 4, 2           # vocab, context, width, heads, layers

class CausalSelfAttention(nn.Module):
    def __init__(self):
        super().__init__()
        self.qkv, self.proj = nn.Linear(C, 3 * C), nn.Linear(C, C)
    def forward(self, x):
        B, Tn, _ = x.shape
        q, k, v = self.qkv(x).split(C, dim=2)
        q, k, v = (t.view(B, Tn, H, C // H).transpose(1, 2) for t in (q, k, v))   # (B, H, T, d)
        y = F.scaled_dot_product_attention(q, k, v, is_causal=True)            # softmax(QKᵀ/√d + mask) V
        return self.proj(y.transpose(1, 2).reshape(B, Tn, C))

class Block(nn.Module):
    def __init__(self):
        super().__init__()
        self.ln1, self.attn, self.ln2 = nn.LayerNorm(C), CausalSelfAttention(), nn.LayerNorm(C)
        self.mlp = nn.Sequential(nn.Linear(C, 4 * C), nn.GELU(), nn.Linear(4 * C, C))
    def forward(self, x):
        x = x + self.attn(self.ln1(x))          # residual connections
        return x + self.mlp(self.ln2(x))

class TinyGPT(nn.Module):
    def __init__(self):
        super().__init__()
        self.tok, self.pos = nn.Embedding(V, C), nn.Embedding(T, C)
        self.blocks = nn.Sequential(*[Block() for _ in range(L)])
        self.ln, self.head = nn.LayerNorm(C), nn.Linear(C, V)
    def forward(self, idx, targets=None):
        x = self.tok(idx) + self.pos(torch.arange(idx.shape[1]))
        logits = self.head(self.ln(self.blocks(x)))
        loss = None if targets is None else F.cross_entropy(logits.view(-1, V), targets.view(-1))
        return logits, loss
    @torch.no_grad()
    def generate(self, idx, n, temperature=0.8):
        for _ in range(n):
            logits, _ = self(idx[:, -T:])
            probs = F.softmax(logits[:, -1] / temperature, dim=-1)
            idx = torch.cat([idx, torch.multinomial(probs, 1)], dim=1)
        return idx

model = TinyGPT()
print(sum(p.numel() for p in model.parameters()), "parameters, vocab", V)
opt = torch.optim.AdamW(model.parameters(), lr=3e-3)
def batch(bs=32):
    ix = torch.randint(len(data) - T - 1, (bs,))
    return torch.stack([data[i:i + T] for i in ix]), torch.stack([data[i + 1:i + T + 1] for i in ix])
for step in range(301):
    xb, yb = batch()
    _, loss = model(xb, yb)
    opt.zero_grad(); loss.backward(); opt.step()
    if step % 100 == 0:
        print(f"step {step}  loss {loss.item():.3f}")
print(repr(decode(model.generate(torch.tensor([encode("to be")]), 40)[0].tolist())))`, output: R`
104595 parameters, vocab 19
step 0  loss 3.246
step 100  loss 0.107
step 200  loss 0.081
step 300  loss 0.062
'to be or not to be that is the question. to b'` },
    { t: "Reading the code", body: `<ul><li><b>Targets are inputs shifted by one</b>: for every position the model predicts the next character, so one sequence of length T gives T training examples.</li><li><b>Causal masking</b> (is_causal=True) stops position t from attending to later positions, so the model cannot cheat.</li><li><b>Multi-head</b>: the width C is split into H heads of size C/H that attend independently, then are concatenated and projected.</li><li><b>Residual connections and pre-LayerNorm</b> keep gradients flowing through deep stacks.</li><li>The loss starts near ln(V) (uniform guessing) and falls as the model learns spelling and then words.</li><li>To scale this up: a subword tokenizer, more layers and width, longer context, a learning-rate schedule, mixed precision and much more data. Andrej Karpathy's nanoGPT follows exactly this structure.</li></ul>` },
  ],
  recall: [["Order inside a pre-LN transformer block?", "LN → attention → residual add; LN → MLP → residual add."], ["What are the training targets in a GPT?", "The input sequence shifted left by one token."], ["What does the causal mask prevent?", "Attending to future positions."], ["Initial loss of an untrained LM?", "About ln(vocab size)."], ["What is multi-head attention?", "Several attention operations on slices of the width, concatenated and projected."]],
});
})();
