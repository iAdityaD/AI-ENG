/* Calculus, deeper concept chapters (Milestone 5). Inserted around the existing chapters by id. */
(function () {
const R = String.raw;
const D = window.D;
const s = ATLAS.subj("calculus");
const insert = (afterId, ch) => {
  const i = afterId ? s.chapters.findIndex((c) => c.id === afterId) + 1 : 0;
  s.chapters.splice(i, 0, ch);
};

insert(null, {
  id: "calc-start", title: "Start here: functions, graphs, limits and rates of change",
  lead: "What a function is, how to read its graph, and how the idea of a limit turns 'average change' into 'instantaneous change'.",
  sections: [
    { t: "Functions and the ones ML uses", body: `<p>A <b>function</b> f maps each input x to exactly one output f(x). In ML, a model is a function from inputs to predictions, and a loss is a function from parameters to a number measuring error. Functions you will meet constantly:</p><table class="mini-table"><thead><tr><th>Function</th><th>Formula</th><th>Where</th></tr></thead><tbody>
<tr><td>Linear</td><td>f(x) = wx + b</td><td>Every layer before its activation</td></tr><tr><td>Quadratic</td><td>f(x) = x²</td><td>Squared error</td></tr>
<tr><td>Exponential</td><td>eˣ</td><td>Softmax, growth</td></tr><tr><td>Logarithm</td><td>ln x</td><td>Log-likelihood, cross-entropy</td></tr>
<tr><td>Sigmoid</td><td>1 / (1 + e⁻ˣ)</td><td>Probabilities, gates</td></tr><tr><td>ReLU / GELU</td><td>max(0, x) / x·Φ(x)</td><td>Hidden-layer activations</td></tr><tr><td>tanh</td><td>(eˣ − e⁻ˣ)/(eˣ + e⁻ˣ)</td><td>RNNs, some activations</td></tr></tbody></table>`, code: R`
import numpy as np
x = np.array([-2., -1., 0., 1., 2.])
print("relu   ", np.maximum(0, x))
print("sigmoid", np.round(1 / (1 + np.exp(-x)), 3))
print("tanh   ", np.round(np.tanh(x), 3))
print("exp    ", np.round(np.exp(x), 3))
print("log    ", np.round(np.log(np.array([0.01, 0.5, 1., np.e, 10.])), 3))`, output: R`
relu    [0. 0. 0. 1. 2.]
sigmoid [0.119 0.269 0.5   0.731 0.881]
tanh    [-0.964 -0.762  0.     0.762  0.964]
exp     [0.135 0.368 1.    2.718 7.389]
log     [-4.605 -0.693  0.     1.     2.303]` },
    { t: "Average rate of change: the slope of a secant", body: `<p>Between two points, the <b>average rate of change</b> is rise over run: (f(x+h) − f(x)) / h. For f(x) = x² between x = 1 and x = 3: (9 − 1)/(3 − 1) = 4. Geometrically it is the slope of the straight line (secant) through the two points on the graph.</p>` },
    { t: "Limits: shrinking h to zero", body: `<p>As h shrinks, the secant approaches the <b>tangent</b> line touching the curve at one point. The <b>limit</b> of the slope as h → 0 is the <b>derivative</b> f′(x): the instantaneous rate of change. For x² at x = 1: ((1+h)² − 1)/h = (2h + h²)/h = 2 + h → 2.</p><div class="eq">f′(x) = lim<sub>h→0</sub> (f(x + h) − f(x)) / h</div>`,
      diagram: D.flow([{ t: "h = 1", s: "slope 3" }, { t: "h = 0.1", s: "slope 2.1", c: "acc" }, { t: "h = 0.001", s: "slope 2.001", c: "vio" }, { t: "h → 0", s: "slope → 2 = f′(1)", c: "alt" }]), caption: "Secant slopes of x² at x = 1 converge to the tangent slope.", code: R`
f = lambda x: x ** 2
for h in [1, 0.1, 0.01, 0.001, 1e-6]:
    print(f"h={h:<8} slope={(f(1 + h) - f(1)) / h:.6f}")`, output: R`
h=1        slope=3.000000
h=0.1      slope=2.100000
h=0.01     slope=2.010000
h=0.001    slope=2.001000
h=1e-06    slope=2.000001` },
    { t: "What the derivative tells you", body: `<ul><li><b>Sign</b>: f′ &gt; 0 means f increases as x increases; f′ &lt; 0 means it decreases. Gradient descent moves x against the sign of the derivative.</li><li><b>Size</b>: |f′| says how sensitive the output is to the input. Huge derivatives cause exploding updates; tiny ones (sigmoid tails) cause vanishing gradients.</li><li><b>Zero</b>: f′ = 0 at minima, maxima and saddle points: where training can stall.</li><li><b>Local linear model</b>: near x, f(x + Δ) ≈ f(x) + f′(x)·Δ. Every gradient step trusts this approximation, which is why steps must be small.</li></ul>`, code: R`
f = lambda w: (w - 3) ** 2          # a loss with its minimum at w = 3
df = lambda w: 2 * (w - 3)
w = 0.0
for step in range(6):
    print(f"step {step}: w={w:.4f} loss={f(w):.4f} slope={df(w):.4f}")
    w -= 0.3 * df(w)                 # move against the slope`, output: R`
step 0: w=0.0000 loss=9.0000 slope=-6.0000
step 1: w=1.8000 loss=1.4400 slope=-2.4000
step 2: w=2.5200 loss=0.2304 slope=-0.9600
step 3: w=2.8080 loss=0.0369 slope=-0.3840
step 4: w=2.9232 loss=0.0059 slope=-0.1536
step 5: w=2.9693 loss=0.0009 slope=-0.0614` },
  ],
  recall: [["Definition of the derivative?", "lim h→0 of (f(x+h) − f(x))/h."], ["Geometric meaning of f′(x)?", "Slope of the tangent line at x."], ["What does f′(x) = 0 indicate?", "A stationary point: minimum, maximum or saddle."], ["Local linear approximation?", "f(x+Δ) ≈ f(x) + f′(x)Δ."]],
});

insert("derivatives", {
  id: "calc-rules", title: "Derivative rules, worked step by step",
  lead: "The handful of rules that let you differentiate any formula in ML, applied to the activation and loss functions you actually use.",
  sections: [
    { t: "The rules", body: `<table class="mini-table"><thead><tr><th>Rule</th><th>Formula</th><th>Example</th></tr></thead><tbody>
<tr><td>Constant</td><td>(c)′ = 0</td><td>(7)′ = 0</td></tr><tr><td>Power</td><td>(xⁿ)′ = n xⁿ⁻¹</td><td>(x³)′ = 3x²</td></tr>
<tr><td>Constant multiple</td><td>(c·f)′ = c·f′</td><td>(5x²)′ = 10x</td></tr><tr><td>Sum</td><td>(f + g)′ = f′ + g′</td><td>(x² + x)′ = 2x + 1</td></tr>
<tr><td>Product</td><td>(fg)′ = f′g + fg′</td><td>(x·eˣ)′ = eˣ + x eˣ</td></tr><tr><td>Quotient</td><td>(f/g)′ = (f′g − fg′)/g²</td><td>(1/x)′ = −1/x²</td></tr>
<tr><td>Exponential</td><td>(eˣ)′ = eˣ</td><td>it is its own derivative</td></tr><tr><td>Logarithm</td><td>(ln x)′ = 1/x</td><td>(ln p)′ = 1/p</td></tr>
<tr><td>Chain</td><td>(f(g(x)))′ = f′(g(x))·g′(x)</td><td>(e^(2x))′ = 2e^(2x)</td></tr></tbody></table>` },
    { t: "Worked: sigmoid", body: `<p>σ(x) = 1/(1 + e⁻ˣ) = (1 + e⁻ˣ)⁻¹. Chain rule with outer u⁻¹ and inner u = 1 + e⁻ˣ: σ′ = −(1 + e⁻ˣ)⁻² · (−e⁻ˣ) = e⁻ˣ/(1 + e⁻ˣ)². Rewrite: e⁻ˣ/(1+e⁻ˣ) = 1 − σ, so <b>σ′(x) = σ(x)(1 − σ(x))</b>. Its maximum is 0.25 at x = 0, and it is nearly 0 for large |x|: the origin of vanishing gradients in deep sigmoid networks.</p>`, code: R`
import numpy as np
sig = lambda x: 1 / (1 + np.exp(-x))
dsig = lambda x: sig(x) * (1 - sig(x))
num = lambda f, x, h=1e-6: (f(x + h) - f(x - h)) / (2 * h)     # numerical check
for x in [0.0, 2.0, 6.0]:
    print(x, round(dsig(x), 6), round(num(sig, x), 6))
print("after 10 sigmoid layers the gradient shrinks by up to", 0.25 ** 10)`, output: R`
0.0 0.25 0.25
2.0 0.104994 0.104994
6.0 0.002467 0.002467
after 10 sigmoid layers the gradient shrinks by up to 9.5367431640625e-07` },
    { t: "Worked: tanh, ReLU and GELU", body: `<p>tanh′(x) = 1 − tanh²(x) (max 1 at 0, better than sigmoid's 0.25). ReLU′(x) = 1 for x &gt; 0 and 0 for x &lt; 0 (undefined at 0; frameworks use 0): gradients pass through unchanged where active, which is why ReLU-family activations made deep networks trainable, but units stuck below zero get no gradient ("dead ReLU"). GELU(x) = x·Φ(x) is a smooth version, with derivative Φ(x) + x·φ(x).</p>`, code: R`
import numpy as np
from scipy.stats import norm
x = np.array([-2., -0.5, 0.5, 2.])
print("tanh'", np.round(1 - np.tanh(x) ** 2, 4))
print("relu'", (x > 0).astype(float))
gelu_grad = norm.cdf(x) + x * norm.pdf(x)
num = (( (x + 1e-6) * norm.cdf(x + 1e-6)) - ((x - 1e-6) * norm.cdf(x - 1e-6))) / 2e-6
print("gelu'", np.round(gelu_grad, 4), np.allclose(gelu_grad, num, atol=1e-6))`, output: R`
tanh' [0.0707 0.7864 0.7864 0.0707]
relu' [0. 0. 1. 1.]
gelu' [-0.0852  0.1325  0.8675  1.0852] True` },
    { t: "Worked: log loss for one example", body: `<p>Binary cross-entropy for a true label y ∈ {0, 1} and predicted probability p = σ(z): L = −[y ln p + (1 − y) ln(1 − p)]. dL/dp = −y/p + (1 − y)/(1 − p). Chain with dp/dz = p(1 − p): dL/dz = (−y(1 − p) + (1 − y)p) = <b>p − y</b>. The gradient with respect to the logit is just "prediction minus truth": simple, bounded, and the reason logistic regression and softmax classifiers train so well.</p>`, code: R`
import numpy as np
sig = lambda z: 1 / (1 + np.exp(-z))
L = lambda z, y: -(y * np.log(sig(z)) + (1 - y) * np.log(1 - sig(z)))
for z, y in [(2.0, 1), (2.0, 0), (-1.0, 1)]:
    analytic = sig(z) - y
    numeric = (L(z + 1e-6, y) - L(z - 1e-6, y)) / 2e-6
    print(z, y, round(analytic, 6), round(numeric, 6))`, output: R`
2.0 1 -0.119203 -0.119203
2.0 0 0.880797 0.880797
-1.0 1 -0.731059 -0.731059` },
  ],
  recall: [["Power rule?", "(xⁿ)′ = n xⁿ⁻¹."], ["Product rule?", "(fg)′ = f′g + fg′."], ["Derivative of sigmoid?", "σ(1 − σ)."], ["Derivative of tanh?", "1 − tanh²."], ["Gradient of binary cross-entropy w.r.t. the logit?", "p − y."]],
});

insert("chain-rule", {
  id: "calc-autodiff", title: "Three ways to differentiate, and building autograd from scratch",
  lead: "Numerical, symbolic and automatic differentiation compared, then a 40-line reverse-mode autograd engine that trains a neuron.",
  sections: [
    { t: "Numerical, symbolic, automatic", body: `<table class="mini-table"><thead><tr><th>Method</th><th>How</th><th>Pros / cons</th></tr></thead><tbody>
<tr><td>Numerical</td><td>(f(x+h) − f(x−h)) / 2h</td><td>Trivial to write; slow (one or two evaluations per parameter) and inexact. Use it to <b>check</b> gradients.</td></tr>
<tr><td>Symbolic</td><td>Algebra on formulas (SymPy, Mathematica)</td><td>Exact formulas; expressions blow up in size; cannot handle loops and ifs easily.</td></tr>
<tr><td>Automatic (reverse mode)</td><td>Record operations, apply the chain rule backward through the record</td><td>Exact to floating point, cost ≈ a small multiple of one forward pass for <b>all</b> parameters. Used by PyTorch, JAX, TensorFlow.</td></tr></tbody></table>`, code: R`
import sympy as sp
x = sp.symbols("x")
f = sp.log(1 + sp.exp(x)) * x ** 2
print(sp.diff(f, x))
print(sp.simplify(sp.diff(1 / (1 + sp.exp(-x)), x)))`, output: R`
x**2*exp(x)/(exp(x) + 1) + 2*x*log(exp(x) + 1)
1/(4*cosh(x/2)**2)` },
    { t: "Reverse mode on a graph", body: `<p>Forward pass: compute each node's value and remember how it was produced. Backward pass: start with d(out)/d(out) = 1 and visit nodes in reverse topological order; each node passes gradient to its inputs multiplied by its <b>local derivative</b> (for a + b both get 1; for a·b, a gets b and b gets a; for tanh(a), a gets 1 − tanh²). When a value feeds several nodes, its gradients <b>add up</b>.</p>`,
      diagram: D.flow([{ t: "x, w, b", s: "inputs", c: "acc" }, { t: "z = x·w + b", s: "local: ∂z/∂w = x" }, { t: "a = tanh(z)", s: "local: 1 − a²", c: "vio" }, { t: "L = (a − y)²", s: "local: 2(a − y)", c: "hi" }]), caption: "Backward: ∂L/∂w = 2(a − y) · (1 − a²) · x, multiplied right to left." },
    { t: "A tiny autograd engine", body: `<p>This is the same design as PyTorch's autograd, reduced to scalars: each <code>Value</code> stores its data, its gradient, its parents and a closure that pushes its gradient to the parents.</p>`, code: R`
import math

class Value:
    def __init__(self, data, parents=(), op=""):
        self.data, self.grad = data, 0.0
        self._parents, self._backward, self.op = parents, lambda: None, op
    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other), "+")
        def _bw():
            self.grad += out.grad; other.grad += out.grad
        out._backward = _bw
        return out
    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), "*")
        def _bw():
            self.grad += other.data * out.grad; other.grad += self.data * out.grad
        out._backward = _bw
        return out
    def tanh(self):
        t = math.tanh(self.data)
        out = Value(t, (self,), "tanh")
        def _bw():
            self.grad += (1 - t * t) * out.grad
        out._backward = _bw
        return out
    def __sub__(self, other): return self + (other * -1 if isinstance(other, Value) else -other)
    def __pow__(self, k):
        out = Value(self.data ** k, (self,), "pow")
        def _bw():
            self.grad += k * self.data ** (k - 1) * out.grad
        out._backward = _bw
        return out
    def backward(self):
        order, seen = [], set()
        def build(v):
            if v not in seen:
                seen.add(v)
                for p in v._parents: build(p)
                order.append(v)
        build(self)
        self.grad = 1.0
        for v in reversed(order):
            v._backward()

# one neuron learning y = tanh(2x - 1) from 4 points
data = [(-1.0, math.tanh(-3)), (0.0, math.tanh(-1)), (0.5, math.tanh(0)), (1.0, math.tanh(1))]
w, b = Value(0.1), Value(0.0)
for step in range(200):
    loss = Value(0.0)
    for x, y in data:
        pred = (w * x + b).tanh()
        loss = loss + (pred - y) ** 2
    w.grad = b.grad = 0.0
    loss.backward()
    w.data -= 0.1 * w.grad; b.data -= 0.1 * b.grad
print(f"w={w.data:.3f} b={b.data:.3f} loss={loss.data:.5f}")`, output: R`
w=1.971 b=-0.985 loss=0.00008`, tip: "Andrej Karpathy's micrograd builds this into a small neural-network library; reading it is the best way to demystify loss.backward()." },
    { t: "Gradient checking", body: `<p>When you write a custom layer or loss, compare your analytic or autograd gradient with a numerical one using central differences in float64. A relative error below about 1e-6 is a pass. PyTorch provides <code>torch.autograd.gradcheck</code> for this.</p>`, code: R`
import numpy as np
def loss(w, X, y):
    return np.mean((X @ w - y) ** 2)
def grad(w, X, y):
    return 2 * X.T @ (X @ w - y) / len(y)
rng = np.random.default_rng(0)
X, y, w = rng.normal(size=(10, 3)), rng.normal(size=10), rng.normal(size=3)
num = np.array([(loss(w + e, X, y) - loss(w - e, X, y)) / 2e-6 for e in np.eye(3) * 1e-6])
rel = np.linalg.norm(num - grad(w, X, y)) / np.linalg.norm(num + grad(w, X, y))
print(f"relative error {rel:.1e}", rel < 1e-6)`, output: R`
relative error 6.9e-11 True` },
  ],
  recall: [["Why reverse mode for neural networks?", "One backward pass gives gradients for all parameters at a cost similar to the forward pass."], ["What happens when a value is used twice in the graph?", "Its gradient contributions are summed."], ["Use of numerical gradients?", "Checking analytic/autograd gradients."], ["Local gradient of a·b with respect to a?", "b."]],
});

insert("partials", {
  id: "calc-matrix", title: "Matrix calculus for neural networks",
  lead: "Gradients with respect to vectors and matrices, the shape rule that makes them easy, and the backward pass of a linear layer derived by hand.",
  sections: [
    { t: "The shape rule", body: `<p>For a scalar loss L, the gradient ∂L/∂W always has <b>the same shape as W</b>. This rule, plus the chain rule, lets you derive most backward passes by matching shapes. Key results (x, b vectors; A, W matrices):</p><table class="mini-table"><thead><tr><th>Expression</th><th>Gradient</th></tr></thead><tbody>
<tr><td>∂(aᵀx)/∂x</td><td>a</td></tr><tr><td>∂(xᵀAx)/∂x</td><td>(A + Aᵀ)x  (= 2Ax if A symmetric)</td></tr>
<tr><td>∂‖x‖²/∂x</td><td>2x</td></tr><tr><td>∂‖Xw − y‖²/∂w</td><td>2Xᵀ(Xw − y)</td></tr></tbody></table>` },
    { t: "Backward pass of a linear layer", body: `<p>Forward: Y = XW + b with X of shape (N, D), W (D, M), b (M,), Y (N, M). Given the upstream gradient G = ∂L/∂Y of shape (N, M):</p><div class="eq">∂L/∂W = Xᵀ G  (D×M)   ·   ∂L/∂b = Σ over rows of G  (M)   ·   ∂L/∂X = G Wᵀ  (N×D)</div><p>Each formula is the only way to combine the available matrices into the right shape. Notice the weight gradient needs the stored input X: that is why training keeps activations in memory (and why activation checkpointing trades compute for memory).</p>`, code: R`
import numpy as np
import torch
rng = np.random.default_rng(0)
X, W, b = rng.normal(size=(4, 3)), rng.normal(size=(3, 2)), rng.normal(size=2)
G = rng.normal(size=(4, 2))                     # pretend upstream gradient dL/dY
dW, db, dX = X.T @ G, G.sum(axis=0), G @ W.T

Xt, Wt, bt = (torch.tensor(a, requires_grad=True) for a in (X, W, b))
Y = Xt @ Wt + bt
Y.backward(torch.tensor(G))                    # same upstream gradient
print(np.allclose(dW, Wt.grad.numpy()), np.allclose(db, bt.grad.numpy()), np.allclose(dX, Xt.grad.numpy()))
print(dW.shape, db.shape, dX.shape)`, output: R`
True True True
(3, 2) (2,) (4, 3)` },
    { t: "Jacobians and Hessians", body: `<p>For a vector function f: ℝⁿ → ℝᵐ, the <b>Jacobian</b> J (m × n) holds every ∂fᵢ/∂xⱼ. Reverse mode computes vector-Jacobian products vᵀJ without ever building J (that is what <code>backward(G)</code> did above). The <b>Hessian</b> H (n × n) holds second derivatives ∂²L/∂xᵢ∂xⱼ: it describes curvature. Its eigenvalues tell you whether a stationary point is a minimum (all positive) or a saddle (mixed), and the largest eigenvalue limits the stable learning rate (roughly lr &lt; 2/λ<sub>max</sub> for gradient descent).</p>`, code: R`
import torch
from torch.autograd.functional import jacobian, hessian
f = lambda x: torch.stack([x[0] ** 2 * x[1], torch.sin(x[1])])
x = torch.tensor([1.0, 2.0])
print(jacobian(f, x))
L = lambda w: (w[0] - 1) ** 2 + 10 * (w[1] + 2) ** 2 + w[0] * w[1]
H = hessian(L, torch.tensor([0.0, 0.0]))
print(H, torch.linalg.eigvalsh(H))`, output: R`
tensor([[ 4.0000,  1.0000],
        [ 0.0000, -0.4161]])
tensor([[ 2.,  1.],
        [ 1., 20.]]) tensor([ 1.9446, 20.0554])` },
  ],
  recall: [["Shape of ∂L/∂W?", "Same as W."], ["Weight gradient of Y = XW?", "Xᵀ G where G = ∂L/∂Y."], ["Gradient of ‖Xw − y‖² w.r.t. w?", "2Xᵀ(Xw − y)."], ["What do Hessian eigenvalues reveal?", "Curvature: minimum if all positive, saddle if mixed; the largest bounds the stable learning rate."]],
});

insert("taylor", {
  id: "calc-integrals", title: "Integrals, areas and expectations",
  lead: "Integration as accumulated area, why probabilities and expectations are integrals, and how Monte Carlo estimates them in ML.",
  sections: [
    { t: "The integral as area and accumulation", body: `<p>The definite integral ∫ₐᵇ f(x) dx is the signed area under f between a and b. Approximate it by summing thin rectangles (a <b>Riemann sum</b>); as the rectangles get thinner the sum converges to the integral. The <b>fundamental theorem of calculus</b> connects the two halves of calculus: integration undoes differentiation, so ∫ₐᵇ f′(x) dx = f(b) − f(a).</p><div class="eq">∫₀¹ x² dx = [x³/3]₀¹ = 1/3</div>`, code: R`
import numpy as np
from scipy.integrate import quad
f = lambda x: x ** 2
for n in [4, 100, 10_000]:
    xs = (np.arange(n) + 0.5) / n                  # midpoints
    print(n, round(f(xs).sum() / n, 6))
print(quad(f, 0, 1)[0])`, output: R`
4 0.328125
100 0.333325
10000 0.333333
0.33333333333333337` },
    { t: "Probabilities and expectations are integrals", body: `<p>For a continuous random variable with density p(x), probabilities are areas: P(a ≤ X ≤ b) = ∫ₐᵇ p(x) dx, and the total area is 1. The <b>expectation</b> E[f(X)] = ∫ f(x) p(x) dx is a probability-weighted average. Expected loss over the data distribution, the ELBO in VAEs, policy-gradient objectives in RL and diffusion training objectives are all expectations.</p>`, code: R`
import numpy as np
from scipy.integrate import quad
from scipy.stats import norm
print(round(quad(norm.pdf, -1.96, 1.96)[0], 4))                 # 95% of a standard normal
print(round(quad(lambda x: x ** 2 * norm.pdf(x), -np.inf, np.inf)[0], 4))   # E[X^2] = variance = 1`, output: R`
0.95
1.0` },
    { t: "Monte Carlo: estimating integrals by sampling", body: `<p>In high dimensions, grids are impossible, so we <b>sample</b>: E[f(X)] ≈ (1/N) Σ f(xᵢ) with xᵢ drawn from p. The error shrinks like 1/√N regardless of dimension. Every mini-batch loss is a Monte Carlo estimate of the expected loss, and its gradient is a noisy estimate of the true gradient: that is the "stochastic" in SGD.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
for n in [100, 10_000, 1_000_000]:
    x = rng.standard_normal(n)
    est = np.mean(x ** 2)
    print(n, round(est, 4), "error", round(abs(est - 1), 4))`, output: R`
100 0.9323 error 0.0677
10000 0.9959 error 0.0041
1000000 1.0014 error 0.0014` },
  ],
  recall: [["Fundamental theorem of calculus?", "∫ₐᵇ f′(x)dx = f(b) − f(a)."], ["E[f(X)] for a continuous variable?", "∫ f(x) p(x) dx."], ["Monte Carlo error rate?", "Proportional to 1/√N."], ["Why is a mini-batch loss a Monte Carlo estimate?", "It averages the loss over samples from the data distribution."]],
});
})();
