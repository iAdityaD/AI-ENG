/* Subject: Linear algebra */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "linear-algebra", title: "Linear algebra", icon: "Ax", group: "Foundations",
  blurb: "Vectors, matrices and the operations on them. Every embedding is a vector, every layer is a matrix multiply, and every attention score is a dot product.",
  whyLearn: "A neural network is a chain of matrix multiplications with non-linearities between them. Embeddings, attention, LoRA, PCA, quantisation and even GPU performance all come down to linear algebra. If you can track shapes and read <code>QKᵀ</code>, you can read most model code.",
  outcomes: ["Picture vectors as arrows and as data points, and compute dot products, norms and cosine similarity", "Multiply matrices and predict output shapes instantly", "Explain a matrix as a transformation of space", "Understand rank, linear independence and why low-rank matrices power LoRA", "Use eigenvalues, SVD and PCA to compress and analyse data", "Read tensor shapes in attention and batched model code"],
  chapters: [
  {
    id: "vectors", title: "Vectors, dot products and norms",
    lead: "A vector is an ordered list of numbers. Geometrically it is an arrow; in ML it is a data point or an embedding.",
    body: `<p>A vector <b>v</b> ∈ ℝⁿ has n components. A word embedding might be a vector in ℝ¹⁰²⁴; a 28×28 image flattened is a vector in ℝ⁷⁸⁴. Vectors add component by component and scale by multiplying every component.</p>
<div class="eq">a · b = Σᵢ aᵢbᵢ = ‖a‖ ‖b‖ cos θ</div>
<p>The <b>dot product</b> measures alignment. Positive means pointing the same way, zero means perpendicular (orthogonal, unrelated), negative means opposite. Its second form links algebra to geometry through the angle θ.</p>
<div class="eq">‖a‖₂ = √(Σ aᵢ²)  ·  ‖a‖₁ = Σ |aᵢ|  ·  cos θ = a·b / (‖a‖ ‖b‖)</div>
<p>The <b>L2 norm</b> is length; the <b>L1 norm</b> is Manhattan distance. <b>Cosine similarity</b> divides out the lengths so only direction matters, which is why semantic search uses it: a long document and a short query about the same topic point in the same direction even though their raw vectors have different lengths. If embeddings are normalised to length 1, cosine similarity equals the plain dot product, which is cheaper.</p>
<p><b>Distances</b> used in ML: Euclidean (L2), Manhattan (L1), cosine distance (1 − cos θ), and inner product. Vector databases let you pick one when you build an index, and it must match how the embedding model was trained.</p>`,
    code: { title: "Semantic similarity by hand", py: R`
import numpy as np
# toy 4-d "embeddings": [royalty, gender(+male), animal, food]
E = {
    "king":  np.array([0.9,  0.8, 0.0, 0.0]),
    "queen": np.array([0.9, -0.8, 0.0, 0.0]),
    "man":   np.array([0.1,  0.8, 0.0, 0.0]),
    "woman": np.array([0.1, -0.8, 0.0, 0.0]),
    "pizza": np.array([0.0,  0.0, 0.0, 1.0]),
}
cos = lambda a, b: a @ b / (np.linalg.norm(a) * np.linalg.norm(b))
print("king·queen", round(cos(E["king"], E["queen"]), 3))
print("king·pizza", round(cos(E["king"], E["pizza"]), 3))     # 0: orthogonal, unrelated

target = E["king"] - E["man"] + E["woman"]                    # vector arithmetic
best = max(E, key=lambda w: cos(E[w], target) if w != "king" else -1)
print("king - man + woman =", best)                            # queen
`, rs: R`
fn dot(a: &[f32], b: &[f32]) -> f32 { a.iter().zip(b).map(|(x, y)| x * y).sum() }
fn norm(a: &[f32]) -> f32 { dot(a, a).sqrt() }
fn cosine(a: &[f32], b: &[f32]) -> f32 { dot(a, b) / (norm(a) * norm(b)) }

fn main() {
    let king = [0.9, 0.8, 0.0, 0.0];
    let queen = [0.9, -0.8, 0.0, 0.0];
    let pizza = [0.0, 0.0, 0.0, 1.0];
    println!("king-queen {:.3}", cosine(&king, &queen));
    println!("king-pizza {:.3}", cosine(&king, &pizza));
}
` },
    scenario: `<p>Your RAG system returns long, rambling documents ahead of short precise ones. You discover the index uses raw inner product on un-normalised embeddings, so longer documents (larger norms) score higher. Normalising every vector to unit length, or switching the index metric to cosine, fixes ranking immediately.</p>`,
    why: [["Why does a dot product of zero mean 'unrelated'?", "<p>cos 90° = 0. Orthogonal vectors share no component in any common direction. In a well-trained embedding space, unrelated concepts end up roughly orthogonal, which high-dimensional spaces make easy: random vectors in ℝ¹⁰⁰⁰ are almost orthogonal.</p>"],
          ["Why scale attention scores by 1/√d?", "<p>If q and k have d independent components with variance 1, their dot product has variance d. Large d gives huge scores, softmax saturates to one-hot and gradients vanish. Dividing by √d keeps the variance at 1.</p>"]],
    recall: [["Two formulas for the dot product?", "Σ aᵢbᵢ and ‖a‖‖b‖cos θ."], ["When does cosine similarity equal the dot product?", "When both vectors are normalised to unit length."], ["L1 vs L2 norm?", "L1 = sum of absolute values; L2 = square root of sum of squares (Euclidean length)."]],
    next: ["word2vec"],
  },
  {
    id: "matrices", title: "Matrices and matrix multiplication",
    lead: "A matrix is a grid of numbers. Multiplying by it is the single most important operation in deep learning.",
    body: `<p>A matrix A with shape (m, n) has m rows and n columns. Matrix–vector multiplication <b>Ax</b> takes x ∈ ℝⁿ and produces y ∈ ℝᵐ: each output yᵢ is the dot product of row i with x.</p>
<div class="eq">(m × n) · (n × p) → (m × p)    Cᵢⱼ = Σₖ Aᵢₖ Bₖⱼ<small>inner dimensions must match</small></div>
<p>Three ways to see <b>C = AB</b>: (1) every entry is a dot product of a row of A with a column of B; (2) every column of C is A applied to a column of B; (3) C is a sum of outer products (column k of A times row k of B). View 3 is the one that explains low-rank adaptation.</p>
<p><b>A dense layer</b> is <code>y = W x + b</code>, with W of shape (out, in). With a batch, X has shape (batch, in) and you compute <code>X Wᵀ + b</code>; the bias broadcasts over the batch. A Transformer's feed-forward block is two of these with an activation between.</p>
<p><b>Properties:</b> associative (AB)C = A(BC); distributive; <b>not commutative</b> (AB ≠ BA in general). Transpose: (AB)ᵀ = BᵀAᵀ. Identity I leaves vectors unchanged.</p>
<p><b>Cost:</b> multiplying (m×n)(n×p) takes about 2mnp floating-point operations (multiply + add). This is why FLOP counts for a Transformer are ≈ 2 × parameters per token for a forward pass.</p>`,
    code: { title: "Shapes of a dense layer and of attention", py: R`
import numpy as np
rng = np.random.default_rng(0)
batch, seq, d_model, d_ff = 2, 5, 16, 64

X = rng.normal(size=(batch, seq, d_model))       # token representations
W1 = rng.normal(size=(d_model, d_ff)) * 0.1
W2 = rng.normal(size=(d_ff, d_model)) * 0.1
H = np.maximum(X @ W1, 0)                         # (2,5,16)@(16,64) -> (2,5,64), ReLU
Y = H @ W2                                        # -> (2,5,16)
print("FFN out", Y.shape)

Wq, Wk, Wv = (rng.normal(size=(d_model, d_model)) * 0.1 for _ in range(3))
Q, K, V = X @ Wq, X @ Wk, X @ Wv                   # each (2,5,16)
scores = Q @ K.transpose(0, 2, 1) / np.sqrt(d_model)   # (2,5,16)@(2,16,5) -> (2,5,5)
print("attention scores", scores.shape)            # one score per (query token, key token)

flops = 2 * batch * seq * d_model * d_ff
print(f"first FFN matmul ≈ {flops:,} FLOPs")
`, rs: R`
// naive matmul to see the triple loop that GPUs parallelise
fn matmul(a: &[f32], b: &[f32], m: usize, n: usize, p: usize) -> Vec<f32> {
    let mut c = vec![0.0; m * p];
    for i in 0..m {
        for k in 0..n {
            let aik = a[i * n + k];              // reuse across the inner loop (cache-friendly order)
            for j in 0..p { c[i * p + j] += aik * b[k * p + j]; }
        }
    }
    c
}
fn main() {
    let a = vec![1.0, 2.0, 3.0, 4.0, 5.0, 6.0];   // 2x3
    let b = vec![7.0, 8.0, 9.0, 10.0, 11.0, 12.0]; // 3x2
    println!("{:?}", matmul(&a, &b, 2, 3, 2));    // [58, 64, 139, 154]
}
` },
    pitfalls: ["Mixing up (out, in) vs (in, out) weight layouts between frameworks (PyTorch <code>nn.Linear</code> stores (out, in)).", "Using <code>*</code> (element-wise) when you meant <code>@</code> (matrix multiply).", "Assuming AB = BA."],
    why: [["Why is matrix multiplication the bottleneck GPUs are built for?", "<p>It is O(n³) arithmetic on O(n²) data, so each number loaded from memory is reused many times. That high arithmetic intensity lets thousands of cores and tensor cores stay busy, unlike element-wise operations that are memory-bound.</p>"]],
    recall: [["Shape of (m×n)(n×p)?", "(m×p)."], ["Roughly how many FLOPs for (m×n)(n×p)?", "2mnp."], ["(AB)ᵀ = ?", "BᵀAᵀ."]],
    next: ["backprop", "transformer"],
  },
  {
    id: "transformations", title: "Matrices as transformations of space",
    lead: "A matrix moves every point in space: it rotates, stretches, shears, projects. Seeing this makes deep learning intuitive.",
    body: `<p>The columns of A tell you where the basis vectors land. In 2-D, if A = [[a, b], [c, d]], then (1,0) goes to (a, c) and (0,1) goes to (b, d); every other point follows linearly. Examples:</p>
<table class="mini-table"><tbody><tr><td>Scale</td><td>[[2,0],[0,0.5]]</td><td>stretch x, squash y</td></tr><tr><td>Rotate θ</td><td>[[cos θ, −sin θ],[sin θ, cos θ]]</td><td>keeps lengths (orthogonal matrix)</td></tr><tr><td>Shear</td><td>[[1,1],[0,1]]</td><td>slants squares into parallelograms</td></tr><tr><td>Project onto x</td><td>[[1,0],[0,0]]</td><td>flattens; loses information</td></tr></tbody></table>
<p><b>Composition</b> is multiplication: applying B then A is the single matrix AB. That is why stacking linear layers without an activation collapses into one linear layer, and why non-linearities are essential.</p>
<p>The <b>determinant</b> measures how much a transformation scales area (2-D) or volume. det = 0 means space is flattened into a lower dimension, so the transformation cannot be undone (no inverse).</p>
<p><b>Rotary position embeddings (RoPE)</b>, used in almost every modern LLM, rotate pairs of query and key dimensions by an angle proportional to the token position. Because rotations preserve lengths and the dot product of two rotated vectors depends only on the difference in angles, attention scores depend on relative position.</p>`,
    code: { title: "Composition and why activations matter", py: R`
import numpy as np
theta = np.pi / 4
Rot = np.array([[np.cos(theta), -np.sin(theta)], [np.sin(theta), np.cos(theta)]])
Scale = np.diag([2.0, 0.5])
p = np.array([1.0, 0.0])
print("rotate then scale:", Scale @ (Rot @ p), " == ", (Scale @ Rot) @ p)
print("det(Rot)=", round(np.linalg.det(Rot), 3), " det(Scale)=", np.linalg.det(Scale))

# two linear layers == one linear layer
W1, W2 = np.random.randn(8, 4), np.random.randn(3, 8)
x = np.random.randn(4)
print(np.allclose(W2 @ (W1 @ x), (W2 @ W1) @ x))     # True: depth bought nothing
relu = lambda z: np.maximum(z, 0)
print(np.allclose(W2 @ relu(W1 @ x), (W2 @ W1) @ x))  # False: now it is non-linear

# RoPE in 2-D: dot product depends only on the position difference
def rope(v, pos, freq=0.3):
    a = pos * freq
    return np.array([[np.cos(a), -np.sin(a)], [np.sin(a), np.cos(a)]]) @ v
q, k = np.array([1.0, 0.5]), np.array([0.2, 1.0])
print(round(rope(q, 5) @ rope(k, 3), 6), round(rope(q, 12) @ rope(k, 10), 6))  # equal: both gap 2
` },
    why: [["Why does a zero determinant mean no inverse?", "<p>The transformation squashes some direction to zero, so different inputs map to the same output. You cannot tell which input you started from, so no function can undo it.</p>"]],
    recall: [["What do the columns of a matrix tell you?", "Where each basis vector lands after the transformation."], ["What does the determinant measure?", "The factor by which the transformation scales area/volume (sign indicates orientation flip)."], ["Why does RoPE use rotations?", "Rotations preserve norms and make the q·k score depend only on relative position."]],
  },
  {
    id: "rank", title: "Linear independence, rank, inverses and solving systems",
    lead: "Rank tells you how much information a matrix really carries. Low rank is the trick behind LoRA and model compression.",
    body: `<p>Vectors are <b>linearly independent</b> if none can be written as a combination of the others. The <b>span</b> is everything you can reach by combining them. A <b>basis</b> is an independent set that spans the space; its size is the <b>dimension</b>.</p>
<p>The <b>rank</b> of a matrix is the number of independent columns (equivalently, rows): the dimension of its output space. A 4096×4096 matrix of rank 8 can be written as <b>B·A</b> with B of shape (4096×8) and A of shape (8×4096): 65,536 numbers instead of 16.8 million.</p>
<div class="eq">ΔW (d×d) ≈ B (d×r) · A (r×d),  r ≪ d<small>LoRA: train only A and B</small></div>
<p><b>Solving Ax = b.</b> If A is square and full rank, x = A⁻¹b exists and is unique. In practice you never compute the inverse explicitly; you call a solver (<code>np.linalg.solve</code>), which is faster and more numerically stable. If A is tall (more equations than unknowns, like regression data), you solve in the <b>least-squares</b> sense: minimise ‖Ax − b‖², whose solution satisfies the <b>normal equations</b> AᵀAx = Aᵀb.</p>
<p><b>Null space:</b> all x with Ax = 0. If it is non-trivial, the solution is not unique, which is why ridge regularisation (adding λI) is used to pick one.</p>`,
    code: { title: "Least squares for linear regression, and a LoRA-sized update", py: R`
import numpy as np
rng = np.random.default_rng(0)
# house price ≈ w0 + w1*size + w2*rooms
n = 200
size, rooms = rng.uniform(40, 200, n), rng.integers(1, 6, n)
price = 50 + 3.0 * size + 20 * rooms + rng.normal(0, 15, n)
A = np.column_stack([np.ones(n), size, rooms])            # (200, 3) tall matrix
w, *_ = np.linalg.lstsq(A, price, rcond=None)
print("learned weights", w.round(2))                        # ~[50, 3, 20]

d, r = 4096, 8
full = d * d
lora = d * r + r * d
print(f"full update {full:,} params, LoRA rank {r}: {lora:,} ({lora / full:.2%})")

B, Amat = rng.normal(size=(64, 4)), rng.normal(size=(4, 64))
print("rank of B@A:", np.linalg.matrix_rank(B @ Amat))      # 4
` },
    why: [["Why does LoRA work if it restricts updates to low rank?", "<p>Empirically, the weight change needed to adapt a pretrained model to a new task has low 'intrinsic dimension': most of the useful change lives in a few directions. A rank-8 or rank-16 update captures most of what full fine-tuning would, at a fraction of the memory.</p>"],
          ["Why avoid computing A⁻¹ explicitly?", "<p>It costs more operations than a direct solve and amplifies rounding errors when A is ill-conditioned. Solvers use factorisations (LU, QR, Cholesky) that are both faster and more accurate.</p>"]],
    recall: [["Define rank.", "Number of linearly independent columns (= rows) of a matrix."], ["Parameters in a rank-r factorisation of a d×d matrix?", "2dr."], ["Normal equations?", "AᵀA x = Aᵀ b."]],
    next: ["lora"],
  },
  {
    id: "eigen", title: "Eigenvalues, eigenvectors and SVD",
    lead: "Decompositions reveal the directions a matrix cares about most. SVD is the Swiss army knife of data science.",
    body: `<p>An <b>eigenvector</b> v of a square matrix A is a direction that A only stretches: <b>Av = λv</b>. The <b>eigenvalue</b> λ is the stretch factor. Symmetric matrices (like covariance matrices) have real eigenvalues and orthogonal eigenvectors.</p>
<p>Why it matters: repeatedly applying A (as in an RNN through time, or PageRank) is dominated by the largest eigenvalue. If |λ_max| &gt; 1, values explode; if &lt; 1, they vanish. That is the vanishing/exploding gradient problem in one sentence.</p>
<div class="eq">A = U Σ Vᵀ<small>U, V orthogonal; Σ diagonal with singular values σ₁ ≥ σ₂ ≥ … ≥ 0</small></div>
<p>The <b>singular value decomposition</b> works for any matrix (any shape). It says every linear map is a rotation (Vᵀ), a scaling along axes (Σ), and another rotation (U). Keeping only the top k singular values gives the <b>best rank-k approximation</b> (Eckart–Young theorem). Uses: compression, denoising, recommender systems, latent semantic analysis, analysing which directions in a weight matrix matter, and initialising LoRA variants (PiSSA).</p>`,
    code: { title: "Compress a matrix with truncated SVD", py: R`
import numpy as np
rng = np.random.default_rng(0)
# a matrix that is "really" rank 5 plus noise, like many weight matrices
true = rng.normal(size=(300, 5)) @ rng.normal(size=(5, 200))
M = true + 0.1 * rng.normal(size=(300, 200))

U, S, Vt = np.linalg.svd(M, full_matrices=False)
print("top singular values:", S[:8].round(1))         # sharp drop after 5

for k in (1, 5, 20):
    Mk = U[:, :k] @ np.diag(S[:k]) @ Vt[:k]
    err = np.linalg.norm(M - Mk) / np.linalg.norm(M)
    stored = k * (300 + 200 + 1)
    print(f"rank {k:2d}: relative error {err:.3f}, stores {stored:,} numbers vs {300*200:,}")

C = np.array([[2.0, 1.0], [1.0, 2.0]])
vals, vecs = np.linalg.eigh(C)                         # symmetric -> eigh
print("eigenvalues", vals, "eigenvectors\n", vecs.round(3))
` },
    why: [["Why does the RNN gradient vanish or explode?", "<p>Backprop through T time steps multiplies by the recurrent Jacobian T times. That product behaves like λ_max^T: below 1 it shrinks to zero, above 1 it blows up. LSTMs and residual connections create paths where the effective factor stays near 1.</p>"]],
    recall: [["Definition of an eigenvector?", "A non-zero v with Av = λv."], ["What is SVD?", "A = UΣVᵀ: rotation, axis scaling by singular values, rotation."], ["Best rank-k approximation?", "Keep the top k singular values and vectors (Eckart–Young)."]],
    next: ["lstm"],
  },
  {
    id: "pca", title: "PCA and projections",
    lead: "Principal component analysis finds the directions of greatest variance, so you can see and compress high-dimensional data.",
    body: `<p>Steps: (1) centre the data (subtract the mean of each feature); (2) compute the covariance matrix C = XᵀX/(n−1); (3) its eigenvectors are the <b>principal components</b>, eigenvalues are the variance along each; (4) project onto the top k. In practice you take the SVD of the centred X directly: the rows of Vᵀ are the components and σ²/(n−1) are the variances.</p>
<p><b>Projection</b> of x onto a unit vector u is (x·u)u; onto a subspace with orthonormal basis columns U it is UUᵀx. PCA is the projection that keeps the most variance, equivalently loses the least squared reconstruction error.</p>
<p>Uses: visualising embeddings in 2-D, compressing features before a classical model, removing correlated features, and spotting outliers. For non-linear structure use t-SNE or UMAP for visualisation, but remember they distort distances.</p>`,
    code: { title: "PCA from scratch vs scikit-learn", py: R`
import numpy as np
from sklearn.decomposition import PCA
from sklearn.datasets import load_digits

X = load_digits().data                 # (1797, 64) 8x8 images
Xc = X - X.mean(axis=0)
U, S, Vt = np.linalg.svd(Xc, full_matrices=False)
explained = S**2 / np.sum(S**2)
print("variance explained by top 10:", explained[:10].sum().round(3))
Z = Xc @ Vt[:2].T                       # 2-D coordinates for plotting

Z_sk = PCA(n_components=2).fit_transform(X)
print(np.allclose(np.abs(Z), np.abs(Z_sk)))   # same up to sign
` },
    recall: [["First step of PCA?", "Centre each feature (subtract the mean)."], ["What are principal components?", "Eigenvectors of the covariance matrix (right singular vectors of centred X), ordered by variance."], ["Projection of x onto unit vector u?", "(x·u)u."]],
  },
  {
    id: "tensors", title: "Tensors, batching and einsum",
    lead: "Deep learning code is matrix algebra with extra axes. Master shapes and you can read any model.",
    body: `<p>A <b>tensor</b> here just means an n-dimensional array. Conventional axis orders:</p>
<table class="mini-table"><tbody><tr><td>Images (PyTorch)</td><td>(batch, channels, height, width)</td></tr><tr><td>Images (TensorFlow)</td><td>(batch, height, width, channels)</td></tr><tr><td>Text after embedding</td><td>(batch, seq_len, d_model)</td></tr><tr><td>Multi-head attention</td><td>(batch, heads, seq_len, d_head)</td></tr><tr><td>Attention scores</td><td>(batch, heads, seq_q, seq_k)</td></tr></tbody></table>
<p><b>Batched matmul</b> treats leading axes as a batch: (b, h, n, d) @ (b, h, d, m) → (b, h, n, m). <b>reshape/view</b> reinterprets the same data with a new shape; <b>transpose/permute</b> reorders axes.</p>
<p><b>einsum</b> names every axis with a letter and states the output: <code>"bhqd,bhkd->bhqk"</code> is the attention score computation. Letters that disappear are summed over. It is the clearest way to write tensor algebra and works the same in NumPy, PyTorch, JAX and TensorFlow.</p>`,
    code: { title: "Split heads and compute attention with einsum", py: R`
import numpy as np
b, n, d_model, h = 2, 6, 32, 4
d_head = d_model // h
x = np.random.randn(b, n, d_model)
Wq = np.random.randn(d_model, d_model) / np.sqrt(d_model)

q = x @ Wq                                    # (b, n, d_model)
q = q.reshape(b, n, h, d_head).transpose(0, 2, 1, 3)    # (b, h, n, d_head)
k = q.copy()                                  # pretend keys = queries for brevity

scores = np.einsum("bhqd,bhkd->bhqk", q, k) / np.sqrt(d_head)
same = q @ k.transpose(0, 1, 3, 2) / np.sqrt(d_head)
print(scores.shape, np.allclose(scores, same))  # (2, 4, 6, 6) True

merged = q.transpose(0, 2, 1, 3).reshape(b, n, d_model)    # heads back together
print(merged.shape)
` },
    why: [["Why split d_model into several heads instead of one big head?", "<p>Each head has its own projections and so can attend to a different relationship (syntax, coreference, position) at the same total cost. One head would average all those patterns into one attention map.</p>"]],
    recall: [["PyTorch vs TensorFlow image layout?", "NCHW vs NHWC."], ["einsum for batched matmul (b,n,d)×(b,d,m)?", "<code>\"bnd,bdm->bnm\"</code>"], ["Shape of multi-head attention scores?", "(batch, heads, seq_q, seq_k)."]],
    next: ["transformer"],
  },
  ],
  cheats: [
    ["Dot product", "a·b = Σaᵢbᵢ = ‖a‖‖b‖cos θ"],
    ["Cosine similarity", "a·b / (‖a‖‖b‖); equals a·b for unit vectors"],
    ["Matmul shape", "(m×n)(n×p) → (m×p); cost ≈ 2mnp FLOPs"],
    ["Transpose rule", "(AB)ᵀ = BᵀAᵀ; matmul is not commutative"],
    ["Determinant", "volume scale; 0 ⇒ singular, no inverse"],
    ["Rank", "# independent columns; rank-r d×d needs 2dr numbers (LoRA)"],
    ["Least squares", "min ‖Ax−b‖² ⇒ AᵀAx = Aᵀb; use lstsq/solve, not inv"],
    ["Eigen", "Av = λv; |λ|>1 explodes, <1 vanishes under repetition"],
    ["SVD", "A = UΣVᵀ; truncate to top-k = best rank-k approximation"],
    ["PCA", "centre → SVD → project onto top components"],
    ["Attention shapes", "QKᵀ: (b,h,n,d)(b,h,d,n) → (b,h,n,n); scale 1/√d"],
  ],
  projects: [["Embedding explorer", "Embed 2,000 sentences, reduce with PCA to 2-D and plot coloured by topic; then compare with UMAP."], ["SVD image compression", "Compress a grayscale photo at ranks 5, 20, 50 and plot error vs storage."], ["Attention by hand", "Implement multi-head attention with only NumPy and einsum; verify against <code>torch.nn.MultiheadAttention</code>."]],
  resources: [["3Blue1Brown: Essence of linear algebra", "https://www.3blue1brown.com/topics/linear-algebra", "watch first"], ["MIT 18.06 (Gilbert Strang)", "https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/"], ["Mathematics for Machine Learning (free book)", "https://mml-book.github.io/"], ["Einsum is all you need (Rocktäschel)", "https://rockt.ai/2018/04/30/einsum"]],
});
})();
