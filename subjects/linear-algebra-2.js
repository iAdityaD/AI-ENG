/* Linear algebra, deeper concept chapters (Milestone 5). Inserted around the existing chapters by id. */
(function () {
const R = String.raw;
const D = window.D;
const s = ATLAS.subj("linear-algebra");
const insert = (afterId, ch) => {
  const i = afterId ? s.chapters.findIndex((c) => c.id === afterId) + 1 : 0;
  s.chapters.splice(i, 0, ch);
};

insert(null, {
  id: "la-start", title: "Start here: scalars, vectors and matrices by hand",
  lead: "The vocabulary and notation of linear algebra, with every calculation worked out on paper and then checked in NumPy.",
  sections: [
    { t: "Scalars, vectors, matrices and tensors", body: `<p>A <b>scalar</b> is a single number (a learning rate, 0.001). A <b>vector</b> is an ordered list of numbers, written in bold lower case <b>v</b> = (3, 4); its <b>dimension</b> is how many numbers it has, and we write <b>v</b> ∈ ℝ² ("a vector of two real numbers"). A <b>matrix</b> is a rectangular grid, written in capitals; a matrix with m rows and n columns has <b>shape</b> m × n and its entry in row i, column j is A<sub>ij</sub>. A <b>tensor</b> generalises this to any number of axes: a batch of colour images is a 4-axis tensor (batch, channels, height, width).</p>
<p>In ML: a data point with 3 features is a vector in ℝ³; a dataset of 1,000 such points is a 1000 × 3 matrix (one row per sample); a weight layer mapping 3 inputs to 2 outputs is a 2 × 3 (or 3 × 2) matrix.</p>`,
      diagram: D.stack([{ t: "Scalar: 7  (0 axes)" }, { t: "Vector: [3, 4]  (1 axis)", c: "acc" }, { t: "Matrix: 2 × 3 grid  (2 axes)", c: "vio" }, { t: "Tensor: (batch, C, H, W)  (n axes)", c: "alt" }], { label: "ranks of arrays" }), caption: "Each step up adds one axis." },
    { t: "Vector addition and scaling, geometrically", body: `<p>Adding vectors adds matching components: (1, 2) + (3, 1) = (4, 3). Geometrically, place the second arrow at the tip of the first; the sum is the arrow from the start to the final tip. Multiplying by a scalar stretches the arrow: 2·(1, 2) = (2, 4); a negative scalar flips its direction. Every operation in linear algebra is built from these two moves.</p>`,
      diagram: D.raw(`<svg viewBox="0 0 360 220" role="img" aria-label="vector addition">
<path d="M40,190 L340,190 M40,190 L40,20" class="dg-arrow" style="opacity:.35"/>
<path d="M40,190 L90,130" class="dg-arrow" style="stroke:var(--accent);stroke-width:3"/><text x="76" y="168" class="dg-sub">a=(1,2)</text>
<path d="M90,130 L240,100" class="dg-arrow" style="stroke:var(--hl);stroke-width:3"/><text x="150" y="104" class="dg-sub">b=(3,1)</text>
<path d="M40,190 L240,100" class="dg-arrow" style="stroke:var(--good);stroke-width:3"/><text x="170" y="170" class="dg-sub">a+b=(4,3)</text>
</svg>`), caption: "Tip-to-tail: a + b reaches the same point as walking a then b.", code: R`
import numpy as np
a, b = np.array([1, 2]), np.array([3, 1])
print(a + b, 2 * a, -1 * b, a - b)
print(0.5 * a + 0.5 * b)        # the midpoint: a linear combination`, output: R`
[4 3] [2 4] [-3 -1] [-2  1]
[2.  1.5]` },
    { t: "The dot product by hand", body: `<p>Multiply matching components and add: (1, 2, 3) · (4, 5, 6) = 1·4 + 2·5 + 3·6 = 4 + 10 + 18 = 32. The length (L2 norm) of a vector is the square root of its dot product with itself: ‖(3, 4)‖ = √(9 + 16) = 5. The angle between vectors comes from cos θ = a·b / (‖a‖‖b‖).</p><div class="eq">a·b = a₁b₁ + a₂b₂ + … + aₙbₙ</div>`, code: R`
import numpy as np
a, b = np.array([1, 2, 3]), np.array([4, 5, 6])
print(a @ b, np.dot(a, b), sum(x * y for x, y in zip(a, b)))
v = np.array([3, 4])
print(np.sqrt(v @ v), np.linalg.norm(v))
cos = (a @ b) / (np.linalg.norm(a) * np.linalg.norm(b))
print(round(cos, 4), round(np.degrees(np.arccos(cos)), 1), "degrees")`, output: R`
32 32 32
5.0 5.0
0.9746 12.9 degrees` },
    { t: "Matrix times vector by hand", body: `<p>Each output component is the dot product of one <b>row</b> of the matrix with the vector. A 2 × 3 matrix times a 3-vector gives a 2-vector.</p>
<div class="eq">[1 2 0; 0 1 3] · (2, 1, 1) = (1·2 + 2·1 + 0·1,  0·2 + 1·1 + 3·1) = (4, 4)</div>
<p>Another view: the result is a <b>linear combination of the columns</b>, weighted by the vector's entries: 2·(1, 0) + 1·(2, 1) + 1·(0, 3) = (4, 4). Both views are the same computation; the column view explains span and rank later.</p>`, code: R`
import numpy as np
A = np.array([[1, 2, 0],
              [0, 1, 3]])
x = np.array([2, 1, 1])
print(A @ x)
print(np.array([A[i] @ x for i in range(2)]))            # row view
print(sum(x[j] * A[:, j] for j in range(3)))              # column view
print(A.shape, x.shape, (A @ x).shape)`, output: R`
[4 4]
[4 4]
[4 4]
(2, 3) (3,) (2,)` },
    { t: "Matrix times matrix by hand", body: `<p>For C = AB, entry C<sub>ij</sub> is row i of A dotted with column j of B. The inner sizes must match: (2 × 3)(3 × 2) → (2 × 2). Matrix multiplication is <b>not commutative</b>: AB and BA are usually different (or not even both defined). It <b>is associative</b>: (AB)C = A(BC), which is why a stack of linear layers collapses into one matrix.</p>
<div class="eq">[1 2; 3 4] · [5 6; 7 8] = [1·5+2·7  1·6+2·8; 3·5+4·7  3·6+4·8] = [19 22; 43 50]</div>`, code: R`
import numpy as np
A = np.array([[1, 2], [3, 4]]); B = np.array([[5, 6], [7, 8]])
print(A @ B)
print(B @ A)                                     # different: not commutative
C = np.array([[1, 0], [1, 1]])
print(np.array_equal((A @ B) @ C, A @ (B @ C)))  # associative
print(A * B)                                     # element-wise (Hadamard), NOT matmul`, output: R`
[[19 22]
 [43 50]]
[[23 34]
 [31 46]]
True
[[ 5 12]
 [21 32]]`, warn: "In NumPy and PyTorch, * is element-wise multiplication. Matrix multiplication is @." },
    { t: "Transpose", body: `<p>The <b>transpose</b> Aᵀ flips a matrix over its diagonal: rows become columns, shape m × n becomes n × m, and (Aᵀ)<sub>ij</sub> = A<sub>ji</sub>. Useful identities: (Aᵀ)ᵀ = A and (AB)ᵀ = BᵀAᵀ (order reverses). A dot product is a·b = aᵀb when vectors are treated as columns. In attention, QKᵀ computes every query-key dot product at once.</p>`, code: R`
import numpy as np
A = np.array([[1, 2, 3], [4, 5, 6]]); B = np.array([[1, 0], [0, 1], [1, 1]])
print(A.T, A.T.shape)
print(np.array_equal((A @ B).T, B.T @ A.T))
Q = np.array([[1., 0.], [0., 1.], [1., 1.]])      # 3 tokens, dim 2
print(Q @ Q.T)                                    # all pairwise dot products`, output: R`
[[1 4]
 [2 5]
 [3 6]] (3, 2)
True
[[1. 0. 1.]
 [0. 1. 1.]
 [1. 1. 2.]]` },
  ],
  pitfalls: ["Confusing * (element-wise) with @ (matrix multiply).", "Assuming AB = BA.", "Mixing up row and column vectors (shape (n,) vs (n,1) vs (1,n))."],
  recall: [["(1,2,3)·(4,5,6)?", "32."], ["Shape of (2×3)(3×4)?", "2×4."], ["Is matrix multiplication commutative?", "No (but it is associative)."], ["(AB)ᵀ = ?", "BᵀAᵀ."], ["Entry Cᵢⱼ of AB?", "Row i of A dotted with column j of B."]],
});

insert("matrices", {
  id: "la-special", title: "Special matrices and what they do",
  lead: "Identity, diagonal, symmetric, orthogonal, triangular and sparse matrices: recognise them, because each has a meaning and a fast algorithm.",
  sections: [
    { t: "Identity and diagonal matrices", body: `<p>The <b>identity</b> I has ones on the diagonal and zeros elsewhere; IA = AI = A, like multiplying by 1. A <b>diagonal</b> matrix scales each coordinate independently: diag(2, 3) stretches x by 2 and y by 3. Multiplying by a diagonal matrix is just element-wise scaling, which is why it is cheap. LayerNorm's learnable scale and feature standardisation are diagonal operations.</p>`, code: R`
import numpy as np
I = np.eye(3); A = np.arange(9.).reshape(3, 3)
print(np.array_equal(I @ A, A))
Dm = np.diag([2., 3.])
v = np.array([1., 1.])
print(Dm @ v, np.diag(Dm) * v)        # same thing, the second is O(n)`, output: R`
True
[2. 3.] [2. 3.]` },
    { t: "Symmetric matrices", body: `<p>A matrix is <b>symmetric</b> if A = Aᵀ. Covariance matrices, distance and similarity matrices (XXᵀ), Hessians and kernel matrices are all symmetric. Symmetric matrices have real eigenvalues and perpendicular eigenvectors (the spectral theorem), which is what makes PCA work.</p>`, code: R`
import numpy as np
X = np.random.default_rng(0).normal(size=(5, 3))
G = X.T @ X                                   # Gram matrix: always symmetric
print(np.allclose(G, G.T))
vals, vecs = np.linalg.eigh(G)               # eigh: for symmetric matrices
print(np.all(np.isreal(vals)), np.allclose(vecs.T @ vecs, np.eye(3)))`, output: R`
True
True True` },
    { t: "Orthogonal matrices: rotations and reflections", body: `<p>An <b>orthogonal</b> matrix Q has perpendicular unit-length columns, so QᵀQ = I and its inverse is just its transpose. It preserves lengths and angles: it only rotates or reflects. Orthogonal weight initialisation keeps signal magnitudes stable in deep networks, and rotary position embeddings (RoPE) rotate query and key vectors with 2 × 2 rotation blocks.</p>
<div class="eq">R(θ) = [cos θ  −sin θ; sin θ  cos θ]</div>`, code: R`
import numpy as np
t = np.pi / 2
Rm = np.array([[np.cos(t), -np.sin(t)], [np.sin(t), np.cos(t)]])
v = np.array([1., 0.])
print(np.round(Rm @ v, 6))                                   # rotated 90°
print(np.allclose(Rm.T @ Rm, np.eye(2)), np.allclose(np.linalg.inv(Rm), Rm.T))
print(np.linalg.norm(v), round(np.linalg.norm(Rm @ v), 6))    # length unchanged`, output: R`
[0. 1.]
True True
1.0 1.0` },
    { t: "Triangular and sparse matrices", body: `<p>A <b>lower triangular</b> matrix has zeros above the diagonal. Systems with triangular matrices are solved quickly by substitution, which is why solvers first factor A into triangular pieces (LU, Cholesky). The <b>causal mask</b> in a GPT-style transformer is lower triangular: token i may attend only to tokens 0…i. A <b>sparse</b> matrix is mostly zeros and is stored by listing only the non-zeros (see SciPy in the packages track).</p>`, code: R`
import numpy as np
n = 4
mask = np.tril(np.ones((n, n), dtype=bool))
print(mask.astype(int))
scores = np.zeros((n, n))
scores[~mask] = -np.inf                  # future positions get -inf before softmax
w = np.exp(scores) / np.exp(scores).sum(axis=1, keepdims=True)
print(np.round(w, 2))`, output: R`
[[1 0 0 0]
 [1 1 0 0]
 [1 1 1 0]
 [1 1 1 1]]
[[1.   0.   0.   0.  ]
 [0.5  0.5  0.   0.  ]
 [0.33 0.33 0.33 0.  ]
 [0.25 0.25 0.25 0.25]]` },
  ],
  recall: [["What does multiplying by I do?", "Nothing: IA = A."], ["Inverse of an orthogonal matrix?", "Its transpose."], ["Property of symmetric matrices used by PCA?", "Real eigenvalues and orthogonal eigenvectors."], ["Which matrix shape is a causal attention mask?", "Lower triangular."]],
});

insert("transformations", {
  id: "la-span", title: "Span, basis, dimension and change of basis",
  lead: "What a set of vectors can reach, the minimal coordinates needed to describe a space, and how embeddings live in subspaces.",
  sections: [
    { t: "Linear combinations and span", body: `<p>A <b>linear combination</b> of vectors v₁…vₖ is c₁v₁ + … + cₖvₖ for any scalars cᵢ. The <b>span</b> is the set of all such combinations: everything those vectors can reach. Two non-parallel vectors in ℝ³ span a plane through the origin; three "independent" ones span all of ℝ³. The outputs Ax of a matrix are exactly the span of its columns (its <b>column space</b>).</p>`,
      diagram: D.flow([{ t: "1 vector", s: "spans a line", c: "acc" }, { t: "2 independent", s: "span a plane", c: "vio" }, { t: "3 independent", s: "span 3-D space", c: "alt" }]), caption: "Each independent vector adds one dimension to the span." },
    { t: "Linear independence, tested in code", body: `<p>Vectors are <b>linearly independent</b> if no one of them is a combination of the others; equivalently, the only way to combine them into the zero vector is with all coefficients 0. Test it by stacking them as columns and computing the rank: independent ⇔ rank equals the number of vectors.</p>`, code: R`
import numpy as np
v1, v2, v3 = np.array([1., 0., 1.]), np.array([0., 1., 1.]), np.array([1., 1., 2.])
M = np.column_stack([v1, v2, v3])
print(np.linalg.matrix_rank(M))                 # 2: v3 = v1 + v2, dependent
print(np.allclose(v1 + v2, v3))
M2 = np.column_stack([v1, v2, np.array([0., 0., 1.])])
print(np.linalg.matrix_rank(M2))                # 3: independent, they span R^3`, output: R`
2
True
3` },
    { t: "Basis and dimension", body: `<p>A <b>basis</b> of a space is a set of independent vectors that spans it. Every vector then has <b>unique coordinates</b> in that basis. The number of basis vectors is the <b>dimension</b>. The standard basis of ℝ³ is e₁ = (1,0,0), e₂ = (0,1,0), e₃ = (0,0,1), but any 3 independent vectors work. An embedding of size 768 has coordinates in some basis of a 768-dimensional space; meaningful directions (sentiment, tense, language) are generally not aligned with single coordinates.</p>` },
    { t: "Change of basis", body: `<p>If the columns of B are a new basis, the coordinates c of a vector x in that basis satisfy Bc = x, so c = B⁻¹x. For an orthonormal basis (orthogonal B), c = Bᵀx: just dot products with each basis vector. PCA is exactly a change to the orthonormal basis of principal directions; whitening and many interpretability methods (finding feature directions) are changes of basis too.</p>`, code: R`
import numpy as np
x = np.array([3., 1.])
B = np.array([[1., 1.], [1., -1.]]) / np.sqrt(2)    # orthonormal basis rotated 45°
c = B.T @ x                                         # coordinates in the new basis
print(np.round(c, 4))
print(np.allclose(B @ c, x))                        # convert back
Bn = np.array([[2., 0.], [1., 1.]])                 # non-orthogonal basis
c2 = np.linalg.solve(Bn, x)
print(c2, np.allclose(Bn @ c2, x))`, output: R`
[2.8284 1.4142]
True
[ 1.5 -0.5] True` },
    { t: "Subspaces in ML", body: `<ul><li><b>Low-rank structure</b>: real data (images, embeddings) concentrates near low-dimensional subspaces, so PCA and SVD can compress it.</li><li><b>LoRA</b> restricts weight updates to a rank-r subspace.</li><li><b>Null space</b> of a matrix: directions it sends to zero; inputs that differ only along the null space produce identical outputs.</li><li><b>Linear probes</b> test whether a concept is linearly recoverable from hidden states (a direction in activation space).</li></ul>` },
  ],
  recall: [["What is the span of a set of vectors?", "All their linear combinations."], ["How do you test independence numerically?", "Stack as columns; independent iff rank = number of vectors."], ["Define a basis.", "An independent set that spans the space."], ["Coordinates of x in an orthonormal basis B?", "Bᵀx."]],
});

insert("la-span", {
  id: "la-det", title: "Determinants: volume and invertibility",
  lead: "One number that tells you how a matrix scales area or volume, and whether it can be inverted.",
  sections: [
    { t: "What the determinant means", body: `<p>For a square matrix, det(A) is the factor by which A scales areas (2-D) or volumes (n-D). |det| = 2 means areas double; det = 0 means space is squashed into a lower dimension (a plane onto a line), information is lost, and A has <b>no inverse</b>. A negative determinant means orientation flips (a reflection).</p>
<div class="eq">det [a b; c d] = ad − bc</div>`,
      diagram: D.flow([{ t: "unit square", s: "area 1" }, { t: "apply A", s: "parallelogram", c: "acc" }, { t: "area = |det A|", c: "alt" }]), caption: "det(A) = 0 ⇔ the square collapses to a line ⇔ A is singular." , code: R`
import numpy as np
print(np.linalg.det(np.array([[2., 0.], [0., 3.]])))        # stretches area by 6
print(round(np.linalg.det(np.array([[1., 2.], [2., 4.]])), 10))  # 0: columns parallel
print(np.linalg.det(np.array([[0., 1.], [1., 0.]])))        # -1: a reflection
A, B = np.array([[1., 2.], [3., 4.]]), np.array([[0., 1.], [5., 2.]])
print(np.isclose(np.linalg.det(A @ B), np.linalg.det(A) * np.linalg.det(B)))`, output: R`
6.0
0.0
-1.0
True` },
    { t: "Where determinants appear in ML", body: `<ul><li><b>Gaussian densities</b>: the multivariate normal has det(Σ) in its normalising constant; log det Σ appears in log-likelihoods.</li><li><b>Normalising flows</b> need log |det J| of each invertible layer's Jacobian, so they use layers with cheap determinants (triangular Jacobians).</li><li><b>Singularity checks</b>: in practice use the condition number or rank instead; determinants under- or overflow for large matrices (use <code>np.linalg.slogdet</code>).</li></ul>`, code: R`
import numpy as np
A = np.eye(2000) * 0.5
print(np.linalg.det(A))                    # underflows to 0.0 although A is invertible
sign, logdet = np.linalg.slogdet(A)
print(sign, round(logdet, 2))              # 2000 * log(0.5)`, output: R`
0.0
1.0 -1386.29` },
  ],
  recall: [["det of [a b; c d]?", "ad − bc."], ["What does det(A) = 0 mean?", "A squashes space to a lower dimension; it is not invertible."], ["det(AB)?", "det(A)·det(B)."], ["Stable way to compute a large determinant?", "slogdet (sign and log of the absolute value)."]],
});

insert("rank", {
  id: "la-solve", title: "Solving linear systems: elimination, LU and conditioning",
  lead: "How Ax = b is actually solved, why some systems are numerically fragile, and what that means for training.",
  sections: [
    { t: "Gaussian elimination by hand", body: `<p>To solve x + 2y = 5 and 3x + 4y = 6: subtract 3 × (row 1) from row 2 to eliminate x: (4 − 6)y = 6 − 15, so −2y = −9 and y = 4.5. Substitute back: x = 5 − 2(4.5) = −4. Elimination turns A into an upper-triangular matrix; <b>back substitution</b> then solves from the last equation upward. Recording the elimination steps gives the <b>LU factorisation</b> A = LU (lower × upper), which lets you solve for many right-hand sides cheaply.</p>`, code: R`
import numpy as np
from scipy.linalg import lu, lu_factor, lu_solve
A = np.array([[1., 2.], [3., 4.]]); b = np.array([5., 6.])
print(np.linalg.solve(A, b))
P, L, U = lu(A)                              # SciPy pivots rows for stability, so L and U differ from the hand version
print(np.round(L, 3)); print(np.round(U, 3))
fac = lu_factor(A)                          # factor once...
for rhs in ([5., 6.], [1., 0.]):
    print(lu_solve(fac, np.array(rhs)))     # ...solve many times`, output: R`
[-4.   4.5]
[[1.    0.   ]
 [0.333 1.   ]]
[[3.    4.   ]
 [0.    0.667]]
[-4.   4.5]
[-2.   1.5]` },
    { t: "Over- and under-determined systems", body: `<p>With more equations than unknowns (tall A, like a dataset with more rows than features) there is usually no exact solution; <b>least squares</b> finds the x minimising ‖Ax − b‖², which is linear regression. With fewer equations than unknowns (wide A) there are infinitely many solutions; the <b>minimum-norm</b> solution (from the pseudo-inverse) is the smallest one, and regularisation picks a preferred one.</p>`, code: R`
import numpy as np
A = np.array([[1., 1.], [1., 2.], [1., 3.]]); b = np.array([1., 2., 2.])
x, res, rank, sv = np.linalg.lstsq(A, b, rcond=None)
print(np.round(x, 4), np.round(res, 4))          # best-fit line: intercept, slope
W = np.array([[1., 2., 3.]]); c = np.array([6.])
xmin = np.linalg.pinv(W) @ c
print(np.round(xmin, 4), W @ xmin)               # smallest x with W x = c`, output: R`
[0.6667 0.5   ] [0.1667]
[0.4286 0.8571 1.2857] [6.]` },
    { t: "Conditioning: when small errors explode", body: `<p>The <b>condition number</b> κ(A) = σ<sub>max</sub>/σ<sub>min</sub> (ratio of largest to smallest singular value) measures sensitivity: a relative error ε in b can become an error of about κ·ε in x. κ near 1 is well-conditioned; κ = 10¹² in float64 means you may lose about 12 of 16 significant digits. In ML, ill-conditioning shows up as highly correlated features (unstable regression weights), loss surfaces that are steep in one direction and flat in another (slow gradient descent, which is why normalisation and Adam help), and float16 overflow. Ridge regularisation adds λI, which raises σ<sub>min</sub> and improves conditioning.</p>`, code: R`
import numpy as np
A = np.array([[1., 1.], [1., 1.0001]])
b = np.array([2., 2.0001]); b2 = b + np.array([0., 0.0001])
print(round(np.linalg.cond(A)))
print(np.linalg.solve(A, b), np.round(np.linalg.solve(A, b2), 4))   # tiny change in b, big change in x
lam = 0.01
print(round(np.linalg.cond(A + lam * np.eye(2))))                    # ridge improves conditioning`, output: R`
40002
[1. 1.] [-0.  2.]
200` },
  ],
  pitfalls: ["Computing inv(A) @ b instead of solve(A, b).", "Ignoring huge condition numbers (silently inaccurate results).", "Expecting an exact solution from a tall system."],
  recall: [["What does LU factorisation give you?", "A = LU, so many right-hand sides can be solved cheaply by triangular substitution."], ["Least squares minimises?", "‖Ax − b‖²."], ["Condition number?", "σmax/σmin: how much input errors are amplified."], ["How does ridge help conditioning?", "Adding λI increases the smallest singular value."]],
});

insert("eigen", {
  id: "la-proj", title: "Orthogonality, projections and the geometry of least squares",
  lead: "Projecting onto a subspace is the operation behind regression, PCA, Gram-Schmidt and attention outputs.",
  sections: [
    { t: "Projecting onto a vector", body: `<p>The projection of b onto the direction of a is the closest point to b on the line through a: proj = (a·b / a·a) a. The leftover b − proj is perpendicular to a. If a is a unit vector, proj = (a·b) a: the dot product is the coordinate along a.</p>`,
      diagram: D.raw(`<svg viewBox="0 0 360 200" role="img" aria-label="projection"><path d="M30,170 L330,170" class="dg-arrow" style="stroke:var(--accent);stroke-width:2"/><text x="300" y="190" class="dg-sub">a</text>
<path d="M30,170 L220,50" class="dg-arrow" style="stroke-width:2.5"/><text x="200" y="44" class="dg-sub">b</text>
<path d="M30,170 L220,170" style="stroke:var(--good);stroke-width:4" fill="none"/><text x="110" y="160" class="dg-sub">proj of b on a</text>
<path d="M220,50 L220,170" style="stroke-dasharray:5 4;stroke:var(--text-muted)" fill="none"/><text x="226" y="115" class="dg-sub">error ⟂ a</text></svg>`), caption: "The error vector is perpendicular to the line: that is what 'closest' means.", code: R`
import numpy as np
a, b = np.array([4., 0.]), np.array([3., 3.])
proj = (a @ b) / (a @ a) * a
err = b - proj
print(proj, err, a @ err)          # error is orthogonal to a`, output: R`
[3. 0.] [0. 3.] 0.0` },
    { t: "Projecting onto a subspace: least squares", body: `<p>For a matrix A whose columns span a subspace, the projection of b is A x̂ where x̂ solves the <b>normal equations</b> AᵀA x̂ = Aᵀb. The residual b − A x̂ is orthogonal to every column of A. This is exactly linear regression: the fitted values are the projection of the targets onto the span of the feature columns.</p><div class="eq">x̂ = (AᵀA)⁻¹Aᵀb   ·   P = A(AᵀA)⁻¹Aᵀ   ·   P² = P</div>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
A = np.column_stack([np.ones(20), rng.uniform(0, 10, 20)])
b = 2 + 0.5 * A[:, 1] + rng.normal(0, 0.3, 20)
xhat = np.linalg.solve(A.T @ A, A.T @ b)
resid = b - A @ xhat
print(np.round(xhat, 3), np.allclose(A.T @ resid, 0))
P = A @ np.linalg.inv(A.T @ A) @ A.T
print(np.allclose(P @ P, P), np.allclose(P @ b, A @ xhat))`, output: R`
[2.109 0.482] True
True True` },
    { t: "Gram–Schmidt and QR", body: `<p>Gram–Schmidt turns any independent set into an <b>orthonormal</b> basis: take each vector, subtract its projections onto the previous basis vectors, and normalise. Done on a matrix's columns, this is the <b>QR factorisation</b> A = QR (Q orthonormal, R upper triangular), which is the numerically stable way to solve least squares.</p>`, code: R`
import numpy as np
def gram_schmidt(V):
    Q = []
    for v in V.T:
        w = v - sum((q @ v) * q for q in Q)
        Q.append(w / np.linalg.norm(w))
    return np.column_stack(Q)

A = np.array([[1., 1.], [1., 0.], [0., 1.]])
Q = gram_schmidt(A)
print(np.round(Q.T @ Q, 6))
Qn, Rn = np.linalg.qr(A)
print(np.allclose(np.abs(Qn), np.abs(Q)), np.round(Rn, 4))`, output: R`
[[1. 0.]
 [0. 1.]]
True [[-1.4142 -0.7071]
 [ 0.      1.2247]]` },
  ],
  recall: [["Projection of b onto a?", "(a·b / a·a) a."], ["Normal equations?", "AᵀA x̂ = Aᵀb."], ["Property of the residual in least squares?", "Orthogonal to every column of A."], ["What does QR give?", "A = QR with Q orthonormal and R upper triangular."]],
});

insert("pca", {
  id: "la-posdef", title: "Quadratic forms, positive definite matrices and covariance",
  lead: "The bowl-shaped functions that optimisation, Gaussians and second-order methods are built on.",
  sections: [
    { t: "Quadratic forms", body: `<p>For a symmetric matrix A, the function f(x) = xᵀAx is a <b>quadratic form</b>. In 2-D with A = [a b; b c] it is ax² + 2bxy + cy². Its shape depends on A's eigenvalues: all positive gives a bowl (a unique minimum), mixed signs give a saddle, and a zero eigenvalue gives a flat valley. Near a minimum, every smooth loss looks like a quadratic form whose matrix is the <b>Hessian</b>.</p>` },
    { t: "Positive (semi-)definite matrices", body: `<p>A symmetric A is <b>positive definite</b> (PD) if xᵀAx &gt; 0 for every non-zero x, equivalently all eigenvalues are positive. <b>Positive semi-definite</b> (PSD) allows ≥ 0. Covariance matrices and Gram matrices XᵀX are always PSD. PD matrices have a <b>Cholesky</b> factorisation A = LLᵀ, used to sample correlated Gaussians and to solve systems twice as fast as LU.</p>`, code: R`
import numpy as np
A = np.array([[2., 0.5], [0.5, 1.]])
print(np.linalg.eigvalsh(A))                     # all > 0 → positive definite
x = np.array([1., -3.]); print(x @ A @ x)
S = np.array([[1., 2.], [2., 1.]])
print(np.linalg.eigvalsh(S))                     # one negative → indefinite (saddle)
L = np.linalg.cholesky(A)
print(np.allclose(L @ L.T, A))
try:
    np.linalg.cholesky(S)
except np.linalg.LinAlgError as e:
    print("LinAlgError:", e)`, output: R`
[0.79289322 2.20710678]
8.0
[-1.  3.]
True
LinAlgError: Matrix is not positive definite` },
    { t: "Covariance matrices and correlated sampling", body: `<p>The covariance matrix Σ of centred data X (n × d) is XᵀX/(n − 1). Diagonal entries are variances; off-diagonals are covariances. Its eigenvectors are the principal directions (PCA) and eigenvalues the variance along them. To sample from N(μ, Σ): draw z ~ N(0, I) and return μ + Lz where Σ = LLᵀ. The Mahalanobis distance √((x−μ)ᵀΣ⁻¹(x−μ)) measures distance in units of the data's spread, useful for anomaly and out-of-distribution detection.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
Sigma = np.array([[1.0, 0.8], [0.8, 1.0]]); mu = np.array([0., 0.])
L = np.linalg.cholesky(Sigma)
Z = rng.standard_normal((50_000, 2))
X = mu + Z @ L.T
print(np.round(np.cov(X, rowvar=False), 2))
inv = np.linalg.inv(Sigma)
maha = lambda x: float(np.sqrt((x - mu) @ inv @ (x - mu)))
print(round(maha(np.array([1., 1.])), 3), round(maha(np.array([1., -1.])), 3))`, output: R`
[[1.  0.8]
 [0.8 1. ]]
1.054 3.162`, tip: "(1, 1) follows the correlation and is 'near'; (1, −1) goes against it and is far, though both have the same Euclidean length." },
  ],
  recall: [["Definition of positive definite?", "xᵀAx > 0 for all non-zero x (all eigenvalues positive)."], ["Are covariance matrices PSD?", "Yes, always."], ["Factorisation for PD matrices?", "Cholesky: A = LLᵀ."], ["Sample from N(μ, Σ)?", "μ + Lz with z ~ N(0, I) and Σ = LLᵀ."], ["What does Mahalanobis distance account for?", "The data's covariance (spread and correlation)."]],
});
})();
