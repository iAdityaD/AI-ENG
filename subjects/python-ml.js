/* Subject: Python AI & ML packages, part 1 (NumPy, pandas, Polars, Matplotlib, SciPy). Later parts in python-ml-2.js and python-ml-3.js. */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "python-ml", title: "Python AI & ML packages", icon: "Pkg", group: "Foundations",
  blurb: "The libraries an AI engineer uses every day, taught concept by concept with runnable examples: NumPy, pandas, Polars, Matplotlib, SciPy, scikit-learn, XGBoost/LightGBM, PyTorch, TensorFlow/Keras, JAX, Hugging Face (transformers, datasets, PEFT, TRL), LLM SDKs, LangChain/LangGraph, LlamaIndex, FastAPI, vLLM, Streamlit/Gradio, MLflow, Optuna, Ray, spaCy and OpenCV.",
  whyLearn: "Knowing Python is not enough; AI work happens through these libraries. Each has its own mental model (arrays and broadcasting, DataFrames, the estimator API, tensors and autograd, the Hugging Face model hub). Learn the model once and the documentation becomes easy to read.",
  outcomes: ["Think in arrays: shapes, broadcasting, vectorised maths with NumPy", "Clean, join, group and reshape tabular data with pandas and Polars", "Plot results clearly with Matplotlib", "Train, evaluate and tune classical models with scikit-learn and gradient boosting", "Write PyTorch training loops and read TensorFlow/Keras and JAX code", "Load, fine-tune and serve models with Hugging Face, LLM SDKs, FastAPI and vLLM", "Build LLM apps with LangGraph or LlamaIndex and track experiments with MLflow and Optuna"],
  chapters: [
  {
    id: "numpy-basics", title: "NumPy 1: arrays, dtypes, shapes and indexing",
    lead: "The n-dimensional array underlies every numeric library in Python, including pandas, scikit-learn and the PyTorch tensor API.",
    sections: [
      { t: "What an ndarray is and why it is fast", body: `<p>A NumPy <code>ndarray</code> is a block of memory holding many values of <b>one type</b> (the <b>dtype</b>), plus metadata: its <b>shape</b> (size along each axis) and <b>strides</b> (bytes to step along each axis). Because the values are raw, typed and contiguous, operations run in compiled C loops (often using SIMD instructions) instead of the Python interpreter, which is 10–100× faster than Python lists. A Python list, by contrast, is an array of pointers to separate boxed objects.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 620 170" role="img" aria-label="list vs ndarray memory">
<text x="10" y="24" class="dg-sub" text-anchor="start">Python list: pointers to boxed objects</text>
<rect x="10" y="36" width="44" height="30" class="dg-box"/><rect x="54" y="36" width="44" height="30" class="dg-box"/><rect x="98" y="36" width="44" height="30" class="dg-box"/>
<rect x="190" y="30" width="70" height="26" rx="6" class="dg-box vio"/><text x="225" y="43" class="dg-sub" text-anchor="middle" dominant-baseline="middle">float 1.0</text>
<rect x="280" y="62" width="70" height="26" rx="6" class="dg-box vio"/><text x="315" y="75" class="dg-sub" text-anchor="middle" dominant-baseline="middle">float 2.0</text>
<rect x="370" y="30" width="70" height="26" rx="6" class="dg-box vio"/><text x="405" y="43" class="dg-sub" text-anchor="middle" dominant-baseline="middle">float 3.0</text>
<path d="M32,51 L188,43 M76,51 L278,75 M120,51 L368,43" class="dg-arrow"/>
<text x="10" y="118" class="dg-sub" text-anchor="start">ndarray float64: one contiguous typed buffer</text>
<rect x="10" y="128" width="80" height="30" class="dg-box acc"/><text x="50" y="143" class="dg-sub" text-anchor="middle" dominant-baseline="middle">1.0</text>
<rect x="90" y="128" width="80" height="30" class="dg-box acc"/><text x="130" y="143" class="dg-sub" text-anchor="middle" dominant-baseline="middle">2.0</text>
<rect x="170" y="128" width="80" height="30" class="dg-box acc"/><text x="210" y="143" class="dg-sub" text-anchor="middle" dominant-baseline="middle">3.0</text>
<text x="270" y="143" class="dg-sub" text-anchor="start" dominant-baseline="middle">8 bytes each, stride 8</text></svg>`), caption: "Contiguous typed memory is what makes vectorised operations fast and lets GPUs and C libraries share the data." },
      { t: "Creating arrays", syntax: R`
import numpy as np
np.array([1, 2, 3])                 # from a list
np.zeros((2, 3)); np.ones(4); np.full((2, 2), 7.0)
np.arange(0, 10, 2)                 # like range
np.linspace(0, 1, 5)                # 5 evenly spaced points
np.eye(3)                           # identity matrix
rng = np.random.default_rng(0)      # modern random API
rng.normal(0, 1, size=(2, 3)); rng.integers(0, 10, 5)`, code: R`
import numpy as np
a = np.array([[1, 2, 3], [4, 5, 6]])
print(a)
print("shape", a.shape, "ndim", a.ndim, "size", a.size, "dtype", a.dtype)
print(np.linspace(0, 1, 5))
rng = np.random.default_rng(42)
print(rng.integers(0, 10, size=5))
print(np.zeros((2, 2), dtype=np.float32).dtype, np.arange(6).reshape(2, 3).tolist())`, output: R`
[[1 2 3]
 [4 5 6]]
shape (2, 3) ndim 2 size 6 dtype int64
[0.   0.25 0.5  0.75 1.  ]
[0 7 6 4 4]
float32 [[0, 1, 2], [3, 4, 5]]` },
      { t: "dtypes and memory", body: `<p>The dtype decides precision and memory. Common ones: <code>int64</code>, <code>int32</code>, <code>int8</code>/<code>uint8</code> (images, quantised weights), <code>float64</code> (NumPy default), <code>float32</code> (deep learning default), <code>float16</code>/<code>bfloat16</code> (mixed precision; bfloat16 lives in PyTorch/JAX), <code>bool</code>. Memory = number of elements × bytes per element, which is how you estimate model sizes: 7 billion parameters × 2 bytes (bf16) ≈ 14 GB. Convert with <code>.astype()</code>; watch for overflow in small integer types.</p>`, code: R`
import numpy as np
x = np.ones((1000, 1000))
print(x.dtype, x.nbytes / 1e6, "MB")
print(x.astype(np.float16).nbytes / 1e6, "MB")
small = np.array([250, 10], dtype=np.uint8)
print(small + 10)                          # wraps around: overflow!
print(np.array([1, 2]) / 2, np.array([1, 2]) // 2)
params = 7e9
for name, b in [("fp32", 4), ("bf16", 2), ("int8", 1), ("int4", 0.5)]:
    print(f"7B model in {name}: {params * b / 1e9:.1f} GB")`, output: R`
float64 8.0 MB
2.0 MB
[ 4 20]
[0.5 1. ] [0 1]
7B model in fp32: 28.0 GB
7B model in bf16: 14.0 GB
7B model in int8: 7.0 GB
7B model in int4: 3.5 GB` },
      { t: "Indexing and slicing", body: `<p>Index each axis separated by commas: <code>a[row, col]</code>. Slices <code>start:stop:step</code> work per axis, <code>:</code> means "all", and <code>...</code> means "all remaining axes". <b>Basic slicing returns a view</b>: no data is copied, and writing to the view changes the original. Use <code>.copy()</code> when you need independence.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 520 190" role="img" aria-label="2D slicing"><g>
${[0,1,2].map(r => [0,1,2,3].map(c => `<rect x="${60 + c * 60}" y="${30 + r * 46}" width="56" height="42" rx="6" class="dg-box ${r === 1 ? "acc" : ""} ${c === 2 ? "alt" : ""}"/><text x="${88 + c * 60}" y="${51 + r * 46}" class="dg-text" text-anchor="middle" dominant-baseline="middle">${r * 4 + c}</text>`).join("")).join("")}
<text x="40" y="99" class="dg-sub" text-anchor="end">a[1]</text><text x="208" y="20" class="dg-sub" text-anchor="middle">a[:, 2]</text>
<text x="320" y="70" class="dg-sub" text-anchor="start">a = np.arange(12).reshape(3, 4)</text>
<text x="320" y="96" class="dg-sub" text-anchor="start">blue: row 1 → [4 5 6 7]</text><text x="320" y="122" class="dg-sub" text-anchor="start">green: column 2 → [2 6 10]</text></g></svg>`), caption: "Axis 0 runs down the rows, axis 1 across the columns.", code: R`
import numpy as np
a = np.arange(12).reshape(3, 4)
print(a)
print(a[1], a[:, 2], a[1, 2], a[-1, -1])
print(a[:2, 1:3])
print(a[::2, ::-1])
view = a[0]
view[:] = 99                  # writes through to a
print(a[0])
safe = a[1].copy(); safe[:] = 0
print(a[1])`, output: R`
[[ 0  1  2  3]
 [ 4  5  6  7]
 [ 8  9 10 11]]
[4 5 6 7] [ 2  6 10] 6 11
[[1 2]
 [5 6]]
[[ 3  2  1  0]
 [11 10  9  8]]
[99 99 99 99]
[4 5 6 7]` },
      { t: "Boolean masks and fancy indexing", body: `<p>A comparison produces a boolean array of the same shape; using it as an index selects the matching elements (a <b>mask</b>). Combine masks with <code>&amp;</code>, <code>|</code>, <code>~</code> (with parentheses). Indexing with an integer array or list (<b>fancy indexing</b>) picks arbitrary elements in any order. Both return <b>copies</b>. <code>np.where(cond, a, b)</code> chooses element-wise.</p>`, code: R`
import numpy as np
scores = np.array([0.91, 0.35, 0.78, 0.12, 0.66])
mask = scores > 0.5
print(mask, scores[mask], mask.sum())
print(scores[(scores > 0.3) & (scores < 0.8)])
labels = np.where(scores >= 0.5, "pos", "neg")
print(labels)
top2 = np.argsort(scores)[::-1][:2]           # indices of the two best
print(top2, scores[top2])
scores[scores < 0.2] = 0.0                    # assign through a mask
print(scores)`, output: R`
[ True False  True False  True] [0.91 0.78 0.66] 3
[0.35 0.78 0.66]
['pos' 'neg' 'pos' 'neg' 'pos']
[0 2] [0.91 0.78]
[0.91 0.35 0.78 0.   0.66]` },
      { t: "Reshaping, axes and stacking", body: `<p><code>reshape</code> changes the shape without changing data (sizes must match; <code>-1</code> means "infer"). <code>.T</code> transposes, <code>np.newaxis</code> / <code>None</code> or <code>expand_dims</code> add an axis of size 1, <code>squeeze</code> removes them. <code>concatenate</code> joins along an existing axis; <code>stack</code> creates a new one. These operations are exactly what you do to tensors in deep learning (batch, sequence, hidden dimensions).</p>`, code: R`
import numpy as np
x = np.arange(6)
print(x.reshape(2, 3).shape, x.reshape(-1, 2).shape, x.reshape(2, 3).T.shape)
v = np.array([1, 2, 3])
print(v[:, None].shape, v[None, :].shape, np.expand_dims(v, 0).shape)
a, b = np.zeros((2, 3)), np.ones((2, 3))
print(np.concatenate([a, b], axis=0).shape, np.concatenate([a, b], axis=1).shape)
print(np.stack([a, b]).shape)        # new leading axis, like batching
batch = np.zeros((32, 128, 768))     # (batch, tokens, hidden)
print(batch.reshape(32, 128, 12, 64).shape)   # split hidden into 12 heads of 64`, output: R`
(2, 3) (3, 2) (3, 2)
(3, 1) (1, 3) (1, 3)
(4, 3) (2, 6)
(2, 2, 3)
(32, 128, 12, 64)` },
    ],
    pitfalls: ["Modifying a slice and unintentionally changing the original (views).", "Integer overflow in small dtypes.", "Using and/or instead of & | with masks (and forgetting parentheses).", "Confusing axis 0 (rows) and axis 1 (columns)."],
    why: [["Why does a slice return a view?", "Copying would be slow and memory-hungry for big arrays; a view only needs new shape and stride metadata pointing into the same buffer."], ["Why does deep learning use float32/bf16 instead of float64?", "Half the memory and much faster GPU math, with enough precision for training."]],
    recall: [["Three key attributes of an ndarray?", "shape, dtype (and strides)."], ["Bytes for 1M float32 values?", "4 MB."], ["Does a[1:3] copy?", "No, basic slices are views."], ["Select elements greater than 0.5?", "a[a > 0.5]."], ["What does reshape(-1, 2) mean?", "Two columns, infer the number of rows."]],
  },
  {
    id: "numpy-compute", title: "NumPy 2: vectorisation, broadcasting and linear algebra",
    lead: "Compute on whole arrays at once: ufuncs, reductions along axes, broadcasting rules, and the matrix maths behind neural networks.",
    sections: [
      { t: "Vectorised operations and ufuncs", body: `<p>Arithmetic and maths functions (<b>ufuncs</b>: <code>np.exp</code>, <code>np.log</code>, <code>np.sqrt</code>, <code>np.maximum</code>...) apply element-wise to whole arrays in C. Replace Python loops with these expressions.</p>`, code: R`
import numpy as np
x = np.array([-2.0, -0.5, 0.0, 1.5, 3.0])
relu = np.maximum(0, x)
sigmoid = 1 / (1 + np.exp(-x))
print(relu)
print(np.round(sigmoid, 3))
print(np.clip(x, -1, 1), np.abs(x).max())`, output: R`
[0.  0.  0.  1.5 3. ]
[0.119 0.378 0.5   0.818 0.953]
[-1.  -0.5  0.   1.   1. ] 3.0` },
      { t: "Reductions along an axis", body: `<p>Reductions (<code>sum</code>, <code>mean</code>, <code>std</code>, <code>max</code>, <code>argmax</code>...) collapse an axis. <code>axis=0</code> collapses the rows (one result per column); <code>axis=1</code> collapses the columns (one result per row). <code>keepdims=True</code> keeps the collapsed axis as size 1 so the result still broadcasts against the original.</p>`,
        diagram: D.flow([{ t: "X shape (3, 4)", s: "3 samples × 4 features" }, { t: "X.mean(axis=0)", s: "shape (4,) per feature", c: "acc" }, { t: "X.mean(axis=1)", s: "shape (3,) per sample", c: "alt" }]), caption: "The axis you pass is the axis that disappears.", code: R`
import numpy as np
X = np.array([[1., 2., 3., 4.],
              [2., 4., 6., 8.],
              [0., 1., 0., 1.]])
print(X.sum(), X.mean(axis=0), X.mean(axis=1))
print(X.max(axis=1), X.argmax(axis=1))
print(X.mean(axis=1, keepdims=True).shape)
logits = np.array([[2.0, 1.0, 0.1], [0.5, 2.5, 0.0]])
preds = logits.argmax(axis=1)
print(preds, (preds == np.array([0, 1])).mean())`, output: R`
32.0 [1.         2.33333333 3.         4.33333333] [2.5 5.  0.5]
[4. 8. 1.] [3 3 1]
(3, 1)
[0 1] 1.0` },
      { t: "Broadcasting", body: `<p><b>Broadcasting</b> lets NumPy combine arrays of different shapes without copying. Compare shapes from the <b>right</b>: two dimensions are compatible if they are equal or one of them is 1; missing leading dimensions count as 1. Size-1 dimensions are stretched virtually. It is how you subtract a per-feature mean from every row, add a bias to every sample, or compute all pairwise distances in one expression.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 560 150" role="img" aria-label="broadcasting rule">
<text x="20" y="30" class="dg-text" text-anchor="start">X      (3, 4)</text>
<text x="20" y="58" class="dg-text" text-anchor="start">mean      (4,)  → treated as (1, 4) → stretched to (3, 4)</text>
<text x="20" y="86" class="dg-text" text-anchor="start">X - mean  (3, 4)  ✓</text>
<text x="20" y="122" class="dg-sub" text-anchor="start">(3, 4) + (3,) ✗  rightmost dims 4 vs 3 differ → reshape to (3, 1) first</text></svg>`), caption: "Align shapes on the right; each pair must be equal or contain a 1.", code: R`
import numpy as np
X = np.array([[1., 200.], [2., 400.], [3., 600.]])
mu, sigma = X.mean(axis=0), X.std(axis=0)
Z = (X - mu) / sigma                        # (3,2) with (2,) → standardise each column
print(np.round(Z, 3))
row_means = X.mean(axis=1, keepdims=True)   # (3,1) broadcasts across columns
print(X - row_means)
A = np.array([[0., 0.], [3., 4.], [6., 8.]])
diff = A[:, None, :] - A[None, :, :]         # (3,1,2) - (1,3,2) → (3,3,2)
dists = np.sqrt((diff ** 2).sum(axis=-1))
print(dists)
try:
    X + np.array([1, 2, 3])
except ValueError as e:
    print("ValueError:", e)`, output: R`
[[-1.225 -1.225]
 [ 0.     0.   ]
 [ 1.225  1.225]]
[[ -99.5   99.5]
 [-199.   199. ]
 [-298.5  298.5]]
[[ 0.  5. 10.]
 [ 5.  0.  5.]
 [10.  5.  0.]]
ValueError: operands could not be broadcast together with shapes (3,2) (3,)` },
      { t: "Linear algebra: the operations inside every model", body: `<p><code>@</code> (or <code>np.matmul</code>) is matrix multiplication: shapes <code>(m, k) @ (k, n) → (m, n)</code>; inner dimensions must match, and leading dimensions are treated as batch dimensions. A dense neural layer is <code>X @ W + b</code>. <code>np.linalg</code> provides <code>norm</code>, <code>inv</code>, <code>solve</code> (prefer it to inverting), <code>eig</code>, <code>svd</code>, <code>lstsq</code>. <code>np.einsum</code> writes any product with index notation, which is how attention is often expressed.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
X = rng.normal(size=(4, 3))          # 4 samples, 3 features
W = rng.normal(size=(3, 2)); b = np.zeros(2)
H = np.maximum(0, X @ W + b)         # a dense layer + ReLU
print(H.shape)

emb = np.array([[1.0, 0.0], [0.8, 0.6], [0.0, 1.0]])
unit = emb / np.linalg.norm(emb, axis=1, keepdims=True)
print(np.round(unit @ unit.T, 2))   # cosine similarity matrix

A = np.array([[3., 1.], [1., 2.]]); y = np.array([9., 8.])
print(np.linalg.solve(A, y))        # solves A x = y

Q = rng.normal(size=(2, 5, 8)); K = rng.normal(size=(2, 5, 8))   # (batch, tokens, dim)
scores = np.einsum("btd,bsd->bts", Q, K) / np.sqrt(8)
print(scores.shape, np.allclose(scores, Q @ K.transpose(0, 2, 1) / np.sqrt(8)))`, output: R`
(4, 2)
[[1.  0.8 0. ]
 [0.8 1.  0.6]
 [0.  0.6 1. ]]
[2. 3.]
(2, 5, 5) True` },
      { t: "A complete example: softmax and logistic regression from scratch", body: `<p>Everything combined: vectorised maths, broadcasting, reductions and matrix multiplication. Note the numerically stable softmax (subtract the row max before <code>exp</code>).</p>`, code: R`
import numpy as np
rng = np.random.default_rng(1)

def softmax(z):
    z = z - z.max(axis=1, keepdims=True)       # stability
    e = np.exp(z)
    return e / e.sum(axis=1, keepdims=True)

# two Gaussian blobs → binary classification
X = np.vstack([rng.normal(-1, 0.7, (100, 2)), rng.normal(1, 0.7, (100, 2))])
y = np.array([0] * 100 + [1] * 100)
W = np.zeros((2, 2)); b = np.zeros(2)
Y = np.eye(2)[y]                                # one-hot
for step in range(200):
    P = softmax(X @ W + b)
    grad = (P - Y) / len(X)                     # d loss / d logits
    W -= 0.5 * X.T @ grad
    b -= 0.5 * grad.sum(axis=0)
loss = -np.log(P[np.arange(len(y)), y]).mean()
acc = (P.argmax(axis=1) == y).mean()
print(f"loss {loss:.3f}  accuracy {acc:.2f}")`, output: R`
loss 0.016  accuracy 1.00` },
    ],
    pitfalls: ["Python loops over array elements.", "Shape bugs that broadcast silently into the wrong shape, e.g. (n,) vs (n,1) giving (n,n).", "exp overflow in softmax without subtracting the max.", "Using np.linalg.inv to solve systems."],
    why: [["Why does broadcasting compare shapes from the right?", "Trailing axes are the 'inner' data (features); leading axes are batches, so a per-feature vector naturally applies to every batch item."], ["Why is (n,) - (n,1) dangerous?", "It broadcasts to (n,n) instead of raising, silently producing a matrix."]],
    recall: [["Which axis does X.mean(axis=0) remove?", "Axis 0, giving one value per column."], ["Broadcasting rule?", "Align right; each dim must be equal or 1."], ["Shape of (32, 10, 64) @ (64, 16)?", "(32, 10, 16)."], ["Why subtract the max in softmax?", "To avoid overflow in exp without changing the result."], ["Normalised vectors' dot product equals?", "Cosine similarity."]],
  },
  {
    id: "pandas", title: "pandas: DataFrames for tabular data",
    lead: "Load, inspect, clean, transform, group, join and reshape tables: the daily work before any model is trained.",
    sections: [
      { t: "Series and DataFrame", body: `<p>A <b>Series</b> is a 1-D labelled array (values plus an <b>index</b>). A <b>DataFrame</b> is a table: a dict of Series sharing one index, each column with its own dtype. pandas 3 (2026) uses copy-on-write by default (modifying a derived frame never changes the original) and a dedicated string dtype.</p>`, code: R`
import pandas as pd
df = pd.DataFrame({
    "model": ["small", "medium", "large", "small", "large"],
    "task":  ["qa", "qa", "qa", "summ", "summ"],
    "score": [0.71, 0.80, 0.88, 0.64, 0.83],
    "latency_ms": [120, 340, 910, 140, 980],
})
print(df)
print(df.shape, list(df.columns))
print(df.dtypes.astype(str).to_dict())
print(df["score"].mean(), type(df["score"]).__name__)`, output: R`
    model  task  score  latency_ms
0   small    qa   0.71         120
1  medium    qa   0.80         340
2   large    qa   0.88         910
3   small  summ   0.64         140
4   large  summ   0.83         980
(5, 4) ['model', 'task', 'score', 'latency_ms']
{'model': 'str', 'task': 'str', 'score': 'float64', 'latency_ms': 'int64'}
0.772 Series` },
      { t: "Reading, writing and inspecting", syntax: R`
df = pd.read_csv("data.csv")              # also read_parquet, read_json(lines=True), read_sql, read_excel
df.to_parquet("data.parquet")             # Parquet: typed, compressed, fast; prefer it to CSV
df.head(); df.tail(3); df.sample(5)
df.info(); df.describe(); df["col"].value_counts(); df.isna().sum()`, code: R`
import pandas as pd, io
csv = io.StringIO("id,text,label,len\n1,great movie,pos,11\n2,,neg,\n3,boring plot,neg,11\n4,loved it,pos,8\n")
df = pd.read_csv(csv)
print(df.head(2))
print(df.isna().sum().to_dict())
print(df["label"].value_counts().to_dict())
print(df.describe().loc[["mean", "max"], "len"].to_dict())`, output: R`
   id         text label   len
0   1  great movie   pos  11.0
1   2          NaN   neg   NaN
{'id': 0, 'text': 1, 'label': 0, 'len': 1}
{'pos': 2, 'neg': 2}
{'mean': 10.0, 'max': 11.0}` },
      { t: "Selecting rows and columns", body: `<p>Columns: <code>df["col"]</code> (Series) or <code>df[["a", "b"]]</code> (DataFrame). Rows by condition: <code>df[mask]</code> or <code>df.query("...")</code>. Label-based selection: <code>df.loc[rows, cols]</code>. Position-based: <code>df.iloc[i, j]</code>. Always use <code>.loc</code> to assign to a subset.</p>`, code: R`
import pandas as pd
df = pd.DataFrame({"model": ["small", "medium", "large", "small", "large"],
                   "task": ["qa", "qa", "qa", "summ", "summ"],
                   "score": [0.71, 0.80, 0.88, 0.64, 0.83],
                   "latency_ms": [120, 340, 910, 140, 980]})
print(df[["model", "score"]].head(2))
fast_good = df[(df["score"] > 0.7) & (df["latency_ms"] < 500)]
print(fast_good["model"].tolist())
print(df.query("task == 'summ' and score > 0.7")["model"].tolist())
print(df.loc[0, "score"], df.iloc[-1, 0])
df.loc[df["latency_ms"] > 900, "tier"] = "slow"
print(df["tier"].tolist())`, output: R`
    model  score
0   small   0.71
1  medium   0.80
['small', 'medium']
['large']
0.71 large
[nan, nan, 'slow', nan, 'slow']` },
      { t: "Cleaning and transforming", body: `<p>Typical steps: drop or fill missing values, fix dtypes, normalise text with the <code>.str</code> accessor, parse dates with <code>pd.to_datetime</code> and the <code>.dt</code> accessor, create columns with vectorised expressions (or <code>assign</code>), map categories, remove duplicates. Avoid <code>apply</code> with Python functions on big data when a vectorised method exists.</p>`, code: R`
import pandas as pd
raw = pd.DataFrame({
    "text": ["  Great Movie!", "boring", None, "boring", "LOVED it "],
    "label": ["pos", "neg", "neg", "neg", "pos"],
    "date": ["2026-01-03", "2026-01-05", "2026-02-10", "2026-01-05", "2026-03-01"],
})
df = (raw.dropna(subset=["text"])
         .drop_duplicates()
         .assign(text=lambda d: d["text"].str.strip().str.lower(),
                 n_words=lambda d: d["text"].str.split().str.len(),
                 y=lambda d: d["label"].map({"neg": 0, "pos": 1}),
                 date=lambda d: pd.to_datetime(d["date"]))
         .reset_index(drop=True))
print(df)
print(df["date"].dt.month.tolist())`, output: R`
           text label       date  n_words  y
0  great movie!   pos 2026-01-03        2  1
1        boring   neg 2026-01-05        1  0
2      loved it   pos 2026-03-01        2  1
[1, 1, 3]` },
      { t: "groupby: split, apply, combine", body: `<p><code>groupby</code> splits rows into groups by key columns, applies an aggregation to each group, and combines the results. Named aggregation (<code>agg(new=("col", "func"))</code>) gives clean column names. <code>transform</code> returns a result aligned to the original rows (e.g. each row's group mean).</p>`,
        diagram: D.flow([{ t: "split", s: "by model", c: "acc" }, { t: "apply", s: "mean, max, count", c: "vio" }, { t: "combine", s: "one row per group", c: "alt" }]), caption: "The split-apply-combine pattern.", code: R`
import pandas as pd
df = pd.DataFrame({"model": ["small", "medium", "large", "small", "large"],
                   "task": ["qa", "qa", "qa", "summ", "summ"],
                   "score": [0.71, 0.80, 0.88, 0.64, 0.83],
                   "latency_ms": [120, 340, 910, 140, 980]})
summary = (df.groupby("model")
             .agg(mean_score=("score", "mean"), p_latency=("latency_ms", "max"), runs=("task", "count"))
             .sort_values("mean_score", ascending=False))
print(summary)
df["vs_task_mean"] = (df["score"] - df.groupby("task")["score"].transform("mean")).round(3)
print(df[["model", "task", "vs_task_mean"]])`, output: R`
        mean_score  p_latency  runs
model                              
large        0.855        980     2
medium       0.800        340     1
small        0.675        140     2
    model  task  vs_task_mean
0   small    qa        -0.087
1  medium    qa         0.003
2   large    qa         0.083
3   small  summ        -0.095
4   large  summ         0.095` },
      { t: "Joining and reshaping", body: `<p><code>merge</code> joins tables on keys like SQL (<code>how="left"|"inner"|"outer"</code>); check row counts afterwards because duplicate keys multiply rows. <code>concat</code> stacks frames. <code>pivot_table</code> turns long data into a wide matrix; <code>melt</code> does the reverse.</p>`, code: R`
import pandas as pd
runs = pd.DataFrame({"model": ["small", "large", "small", "large"], "task": ["qa", "qa", "summ", "summ"], "score": [0.71, 0.88, 0.64, 0.83]})
prices = pd.DataFrame({"model": ["small", "large"], "usd_per_m": [0.10, 3.00]})
joined = runs.merge(prices, on="model", how="left", validate="many_to_one")
print(joined)
wide = runs.pivot_table(index="model", columns="task", values="score")
print(wide)
print(wide.reset_index().melt(id_vars="model", value_name="score").shape)`, output: R`
   model  task  score  usd_per_m
0  small    qa   0.71        0.1
1  large    qa   0.88        3.0
2  small  summ   0.64        0.1
3  large  summ   0.83        3.0
task     qa  summ
model            
large  0.88  0.83
small  0.71  0.64
(4, 3)` },
    ],
    pitfalls: ["Chained assignment df[df.x > 0]['y'] = 1 (does nothing under copy-on-write); use df.loc[mask, 'y'] = 1.", "Row-wise apply with Python functions on millions of rows.", "Merging on keys with duplicates and silently multiplying rows (use validate=).", "Saving big data as CSV and losing dtypes; use Parquet."],
    why: [["Why does pandas have an index?", "Labels let rows align automatically in arithmetic and joins; it is powerful but surprising, so reset_index when you do not need it."], ["Why Parquet over CSV?", "It stores types, compresses well, and lets readers load only the columns they need."]],
    recall: [["Label-based vs position-based selection?", ".loc vs .iloc."], ["Combine conditions in a mask?", "(a) & (b), (a) | (b), ~a with parentheses."], ["Group statistic aligned to original rows?", "groupby(...).transform(...)."], ["SQL-style join?", "df.merge(other, on=..., how=...)."], ["Long to wide?", "pivot_table."]],
  },
  {
    id: "polars", title: "Polars: fast DataFrames with expressions",
    lead: "A Rust-powered DataFrame library with a lazy query engine, multi-core by default, increasingly the choice for large data.",
    sections: [
      { t: "Why Polars and how it differs", body: `<p>Polars is written in Rust on Apache Arrow memory. It uses all CPU cores, has no index, and is built around <b>expressions</b>: <code>pl.col("score").mean()</code> describes a computation that the engine optimises and runs in parallel. In <b>lazy</b> mode (<code>scan_parquet</code>, <code>.lazy()</code>) it builds a query plan, pushes filters and column selection down to the file reader, and only executes on <code>.collect()</code>, so it can process data larger than memory. Typical speed-ups over pandas are several times to tens of times.</p>`,
        diagram: D.flow([{ t: "scan_parquet", s: "lazy, reads nothing" }, { t: "filter / select / group_by", s: "builds a plan", c: "acc" }, { t: "optimizer", s: "pushdown, parallel", c: "vio" }, { t: "collect()", s: "executes", c: "alt" }]), caption: "Lazy execution lets Polars optimise the whole query before touching the data." },
      { t: "Expressions: select, with_columns, filter, group_by", code: R`
import polars as pl
df = pl.DataFrame({"model": ["small", "medium", "large", "small", "large"],
                   "task": ["qa", "qa", "qa", "summ", "summ"],
                   "score": [0.71, 0.80, 0.88, 0.64, 0.83],
                   "latency_ms": [120, 340, 910, 140, 980]})
out = (df.filter(pl.col("score") > 0.65)
         .with_columns((pl.col("latency_ms") / 1000).alias("latency_s"),
                       (pl.col("score") / pl.col("latency_ms") * 1000).round(2).alias("score_per_s"))
         .group_by("model")
         .agg(pl.col("score").mean().alias("mean_score"), pl.len().alias("runs"))
         .sort("mean_score", descending=True))
print(out)`, output: R`
shape: (3, 3)
┌────────┬────────────┬──────┐
│ model  ┆ mean_score ┆ runs │
│ ---    ┆ ---        ┆ ---  │
│ str    ┆ f64        ┆ u32  │
╞════════╪════════════╪══════╡
│ large  ┆ 0.855      ┆ 2    │
│ medium ┆ 0.8        ┆ 1    │
│ small  ┆ 0.71       ┆ 1    │
└────────┴────────────┴──────┘` },
      { t: "Lazy queries and interop", code: R`
import polars as pl
pl.DataFrame({"user": [1, 1, 2, 3, 3, 3], "tokens": [100, 250, 80, 40, 60, 900]}).write_parquet("usage.parquet")
q = (pl.scan_parquet("usage.parquet")
       .filter(pl.col("tokens") > 50)
       .group_by("user").agg(pl.col("tokens").sum().alias("total"))
       .sort("user"))
print(q.collect())
pdf = q.collect().to_pandas()           # hand off to pandas / scikit-learn
print(type(pdf).__name__, q.collect()["total"].to_numpy())`, output: R`
shape: (3, 2)
┌──────┬───────┐
│ user ┆ total │
│ ---  ┆ ---   │
│ i64  ┆ i64   │
╞══════╪═══════╡
│ 1    ┆ 350   │
│ 2    ┆ 80    │
│ 3    ┆ 960   │
└──────┴───────┘
DataFrame [350  80 960]`, tip: "Use pandas for small data and when a library needs it; use Polars (lazy) for large files, heavy group-bys and pipelines. Both read and write Parquet and convert to each other cheaply via Arrow." },
    ],
    pitfalls: ["Writing pandas-style row loops or map_elements with Python functions; express it with pl.col expressions.", "Calling collect() repeatedly on the same lazy query (it re-executes); collect once and reuse."],
    recall: [["What language is Polars written in?", "Rust (on Apache Arrow)."], ["What triggers execution of a lazy query?", ".collect()."], ["Add a computed column?", "with_columns(expr.alias(\"name\"))."], ["Does Polars have an index?", "No."]],
  },
  {
    id: "matplotlib", title: "Matplotlib: plotting results",
    lead: "Figures and axes, the plots you need for ML (curves, histograms, scatter, confusion matrices), and how to make them readable.",
    sections: [
      { t: "Figure and Axes: the object-oriented API", body: `<p>A <b>Figure</b> is the whole image; an <b>Axes</b> is one plot inside it with its own x/y axes. Create both with <code>fig, ax = plt.subplots()</code> and call methods on <code>ax</code> (<code>ax.plot</code>, <code>ax.set_xlabel</code>). Prefer this to the global <code>plt.plot</code> style once you have more than one plot. Save with <code>fig.savefig("plot.png", dpi=150, bbox_inches="tight")</code>. Seaborn adds statistical plots on top; Plotly makes interactive charts for notebooks and dashboards.</p>`, code: R`
import numpy as np
import matplotlib
matplotlib.use("Agg")                    # render without a screen
import matplotlib.pyplot as plt

steps = np.arange(1, 101)
train = 2.5 * steps ** -0.4
val = 2.5 * steps ** -0.35 + 0.05

fig, axes = plt.subplots(1, 2, figsize=(10, 4))
ax = axes[0]
ax.plot(steps, train, label="train")
ax.plot(steps, val, label="validation")
ax.set(xlabel="step", ylabel="loss", title="Learning curves")
ax.legend(); ax.grid(alpha=0.3)

rng = np.random.default_rng(0)
axes[1].hist(rng.normal(0, 1, 2000), bins=40)
axes[1].set(title="Weight distribution", xlabel="value")
fig.tight_layout()
fig.savefig("curves.png", dpi=120)
print(len(axes), axes[0].get_title(), [l.get_label() for l in ax.get_lines()])`, output: R`
2 Learning curves ['train', 'validation']` },
      { t: "The plots you will use most", body: `<table class="mini-table"><thead><tr><th>Question</th><th>Plot</th><th>Call</th></tr></thead><tbody>
<tr><td>Is training converging? Overfitting?</td><td>Line: train vs validation loss</td><td>ax.plot</td></tr>
<tr><td>How are values distributed?</td><td>Histogram</td><td>ax.hist</td></tr>
<tr><td>Are two variables related? Do clusters separate?</td><td>Scatter (e.g. 2-D embedding projection)</td><td>ax.scatter(c=labels)</td></tr>
<tr><td>Which classes get confused?</td><td>Confusion matrix heatmap</td><td>ax.imshow + ax.text / sklearn ConfusionMatrixDisplay</td></tr>
<tr><td>Compare models or categories</td><td>Bar chart</td><td>ax.bar / ax.barh</td></tr>
<tr><td>Threshold trade-off</td><td>ROC / precision-recall curve</td><td>sklearn RocCurveDisplay</td></tr></tbody></table>`, tip: "Label axes with units, start bar charts at zero, use log scale for losses and learning rates, and never put two different units on one y-axis: make two plots." },
    ],
    recall: [["Create a figure with one Axes?", "fig, ax = plt.subplots()."], ["Save a figure?", "fig.savefig(\"name.png\", dpi=150, bbox_inches=\"tight\")."], ["Plot to detect overfitting?", "Train vs validation loss curves."]],
  },
  {
    id: "scipy", title: "SciPy: statistics, optimisation and sparse matrices",
    lead: "Scientific algorithms on top of NumPy that ML code reaches for: hypothesis tests, distributions, optimizers, sparse data and distances.",
    sections: [
      { t: "scipy.stats: distributions and tests", body: `<p>Every distribution has <code>pdf</code>/<code>pmf</code>, <code>cdf</code>, <code>ppf</code> (inverse cdf), <code>rvs</code> (samples) and <code>fit</code>. Tests return a statistic and a p-value: <code>ttest_ind</code> (are two means different?), <code>mannwhitneyu</code> (non-parametric), <code>chi2_contingency</code>, <code>pearsonr</code>/<code>spearmanr</code>. Use them to tell whether model A really beats model B.</p>`, code: R`
import numpy as np
from scipy import stats
print(round(stats.norm.cdf(1.96), 4), round(stats.norm.ppf(0.975), 3))
rng = np.random.default_rng(0)
a = rng.normal(0.80, 0.05, 50)          # per-question scores of model A
b = rng.normal(0.83, 0.05, 50)          # model B
t, p = stats.ttest_ind(a, b)
print(f"t={t:.2f} p={p:.4f} significant={p < 0.05}")
rho, p2 = stats.spearmanr([1, 2, 3, 4, 5], [2, 1, 4, 3, 5])
print(round(rho, 2))
lo, hi = stats.t.interval(0.95, len(a) - 1, loc=a.mean(), scale=stats.sem(a))
print(f"95% CI for A: [{lo:.3f}, {hi:.3f}]")`, output: R`
0.975 1.96
t=-2.60 p=0.0108 significant=True
0.8
95% CI for A: [0.793, 0.820]` },
      { t: "scipy.optimize: minimise and fit", code: R`
import numpy as np
from scipy.optimize import minimize, curve_fit

f = lambda w: (w[0] - 3) ** 2 + 10 * (w[1] + 1) ** 2
res = minimize(f, x0=[0, 0], method="BFGS")
print(np.round(res.x, 3), res.success)

# fit a scaling law  loss = a * N^-b + c
N = np.array([1e6, 1e7, 1e8, 1e9, 1e10])
loss = 30 * N ** -0.2 + 1.7
law = lambda n, a, b, c: a * n ** -b + c
(a, b, c), _ = curve_fit(law, N, loss, p0=[10, 0.1, 1])
print(round(a, 1), round(b, 3), round(c, 2))`, output: R`
[ 3. -1.] True
30.0 0.2 1.7` },
      { t: "Sparse matrices and distances", body: `<p>Bag-of-words, TF-IDF, one-hot features and graph adjacency matrices are mostly zeros. <code>scipy.sparse</code> (CSR format) stores only non-zeros, so a 1M × 100k matrix with 0.01% filled fits in memory; scikit-learn accepts it directly. <code>scipy.spatial.distance</code> computes pairwise distances, and <code>scipy.spatial.KDTree</code> does fast nearest-neighbour search in low dimensions.</p>`, code: R`
import numpy as np
from scipy import sparse
from scipy.spatial.distance import cdist
dense = np.zeros((1000, 5000)); dense[np.arange(1000), np.arange(1000) * 3 % 5000] = 1
S = sparse.csr_matrix(dense)
print(S.nnz, f"{dense.nbytes / 1e6:.0f} MB dense vs {(S.data.nbytes + S.indices.nbytes + S.indptr.nbytes) / 1e3:.0f} KB sparse")
print(np.round(cdist([[0, 0]], [[3, 4], [1, 0]], metric="euclidean"), 2))
print(np.round(cdist([[1, 0]], [[1, 1]], metric="cosine"), 3))`, output: R`
1000 40 MB dense vs 16 KB sparse
[[5. 1.]]
[[0.293]]` },
    ],
    pitfalls: ["Running many tests and reporting only the significant one (multiple comparisons).", "Converting a sparse matrix to dense by accident (.toarray()) and running out of memory."],
    recall: [["Inverse CDF method name?", "ppf."], ["Test whether two models' mean scores differ?", "scipy.stats.ttest_ind (or a paired test / bootstrap)."], ["Fit parameters of a curve?", "scipy.optimize.curve_fit."], ["Format for sparse ML features?", "CSR (scipy.sparse.csr_matrix)."]],
  },
  ],
  cheats: [
    ["NumPy", "ndarray: shape/dtype · views vs copies · masks · reshape/None/stack · axis= reductions · broadcasting (right-aligned) · @ · einsum · default_rng"],
    ["pandas", "read_parquet/csv · loc/iloc · masks/query · assign · .str/.dt · groupby.agg/transform · merge(validate) · pivot_table/melt"],
    ["Polars", "pl.col expressions · select/with_columns/filter/group_by.agg · scan_parquet → lazy → collect"],
    ["Matplotlib", "fig, ax = plt.subplots() · ax.plot/hist/scatter/imshow · ax.set(...) · fig.savefig"],
    ["SciPy", "stats (dists, ttest, CI) · optimize (minimize, curve_fit) · sparse CSR · spatial distances"],
  ],
  projects: [["Eval analysis notebook", "Load model-evaluation results from JSONL into pandas or Polars, compute per-task means with confidence intervals, test whether the best model is significantly better, and plot score vs latency and cost."]],
  resources: [["NumPy user guide", "https://numpy.org/doc/stable/user/"], ["pandas user guide", "https://pandas.pydata.org/docs/user_guide/"], ["Polars user guide", "https://docs.pola.rs/"], ["Matplotlib tutorials", "https://matplotlib.org/stable/tutorials/"], ["SciPy user guide", "https://docs.scipy.org/doc/scipy/tutorial/"], ["Python Data Science Handbook (free)", "https://jakevdp.github.io/PythonDataScienceHandbook/"]],
});
})();
