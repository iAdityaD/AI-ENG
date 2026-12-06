/* Subject: Calculus for machine learning */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "calculus", title: "Calculus", icon: "∂", group: "Foundations",
  blurb: "Derivatives tell a model which way to change each weight. The chain rule, applied backwards through a network, is backpropagation.",
  whyLearn: "Training is 'compute the loss, compute how the loss changes with every weight, nudge the weights'. That middle step is calculus. You need it to understand why some architectures train and others do not, to debug exploding losses, and to read papers that introduce new layers or losses.",
  outcomes: ["Explain a derivative as a slope and as a local linear approximation", "Differentiate common functions and compositions with the chain rule", "Compute gradients and Jacobians for vector functions", "Derive the gradient of softmax + cross-entropy yourself", "Build a tiny automatic differentiation engine", "Use Taylor expansions to reason about optimisation"],
  chapters: [
  {
    id: "derivatives", title: "Derivatives: slopes and local linear models",
    lead: "The derivative answers: if I nudge the input a tiny bit, how much does the output move?",
    body: `<div class="eq">f′(x) = lim_{h→0} (f(x+h) − f(x)) / h</div>
<p>Geometrically it is the slope of the tangent line. Practically it is a <b>local linear model</b>: near x, f(x + Δ) ≈ f(x) + f′(x)Δ. Gradient descent relies entirely on this approximation being good for small steps.</p>
<table class="mini-table"><thead><tr><th>f(x)</th><th>f′(x)</th><th>Where you meet it</th></tr></thead><tbody>
<tr><td>xⁿ</td><td>n xⁿ⁻¹</td><td>squared error (x²)</td></tr>
<tr><td>eˣ</td><td>eˣ</td><td>softmax</td></tr>
<tr><td>ln x</td><td>1/x</td><td>log-likelihood, cross-entropy</td></tr>
<tr><td>σ(x) = 1/(1+e⁻ˣ)</td><td>σ(x)(1 − σ(x))</td><td>logistic regression, gates</td></tr>
<tr><td>tanh x</td><td>1 − tanh² x</td><td>RNNs</td></tr>
<tr><td>ReLU = max(0, x)</td><td>1 if x&gt;0 else 0</td><td>most hidden layers</td></tr></tbody></table>
<p><b>Rules:</b> sum (f+g)′ = f′+g′; product (fg)′ = f′g + fg′; quotient; and the chain rule (next chapter).</p>
<p><b>Numerical derivative:</b> (f(x+h) − f(x−h)) / 2h with h ≈ 1e-5. Too slow for training millions of weights, but perfect for <b>gradient checking</b> your analytic or hand-written backward pass.</p>`,
    code: { title: "Analytic vs numerical derivatives (gradient checking)", py: R`
import numpy as np
sigmoid = lambda x: 1 / (1 + np.exp(-x))
d_sigmoid = lambda x: sigmoid(x) * (1 - sigmoid(x))

def numeric(f, x, h=1e-5):
    return (f(x + h) - f(x - h)) / (2 * h)          # central difference: error O(h^2)

for x in (-3.0, 0.0, 2.0):
    print(f"x={x:+.1f}  analytic {d_sigmoid(x):.6f}  numeric {numeric(sigmoid, x):.6f}")
# note how small sigmoid' gets at |x|=3: the seed of vanishing gradients (max is 0.25)
`, rs: R`
fn sigmoid(x: f64) -> f64 { 1.0 / (1.0 + (-x).exp()) }
fn numeric<F: Fn(f64) -> f64>(f: F, x: f64) -> f64 { let h = 1e-5; (f(x + h) - f(x - h)) / (2.0 * h) }
fn main() {
    for x in [-3.0, 0.0, 2.0] {
        let analytic = sigmoid(x) * (1.0 - sigmoid(x));
        println!("x={x:+.1} analytic {analytic:.6} numeric {:.6}", numeric(sigmoid, x));
    }
}
` },
    why: [["Why did ReLU replace sigmoid in hidden layers?", "<p>Sigmoid's derivative is at most 0.25 and near zero for large |x|. Multiplying many of those through deep networks shrinks gradients to nothing. ReLU's derivative is exactly 1 for positive inputs, so gradients pass through unchanged, and it is cheaper to compute.</p>"]],
    recall: [["Derivative of σ(x)?", "σ(x)(1−σ(x))."], ["Derivative of ln x?", "1/x."], ["Why central difference instead of forward difference?", "Error is O(h²) instead of O(h)."]],
  },
  {
    id: "chain-rule", title: "The chain rule and computational graphs",
    lead: "Neural networks are deep compositions of functions. The chain rule multiplies local derivatives along the path.",
    body: `<div class="eq">If y = f(g(x)), then dy/dx = f′(g(x)) · g′(x) = (dy/dg)(dg/dx)</div>
<p>Draw the computation as a <b>graph</b>: each node is an operation with inputs and an output. Each node only needs to know its own <b>local derivative</b>. To get the derivative of the final output with respect to any input, multiply the local derivatives along the path, and <b>sum over paths</b> when a value is used more than once.</p>
<p>Example: L = (wx + b − y)². Let u = wx + b, e = u − y, L = e². Then ∂L/∂e = 2e, ∂e/∂u = 1, ∂u/∂w = x. So ∂L/∂w = 2e · 1 · x = 2(wx + b − y)x.</p>
<p><b>Forward mode</b> pushes derivatives from inputs to outputs (efficient when few inputs). <b>Reverse mode</b> pulls them from the output back to inputs (efficient when one scalar output and millions of inputs). Training has one scalar loss and billions of weights, so deep learning uses reverse mode, which is <b>backpropagation</b>.</p>`,
    code: { title: "A 40-line autograd engine (reverse mode)", py: R`
import math

class Value:
    def __init__(self, data, parents=(), op=""):
        self.data, self.grad, self._parents, self._op = data, 0.0, parents, op
        self._backward = lambda: None
    def __add__(self, o):
        o = o if isinstance(o, Value) else Value(o)
        out = Value(self.data + o.data, (self, o), "+")
        def bw(): self.grad += out.grad; o.grad += out.grad        # local derivative 1
        out._backward = bw; return out
    def __mul__(self, o):
        o = o if isinstance(o, Value) else Value(o)
        out = Value(self.data * o.data, (self, o), "*")
        def bw(): self.grad += o.data * out.grad; o.grad += self.data * out.grad
        out._backward = bw; return out
    def __sub__(self, o): return self + (o * -1 if isinstance(o, Value) else -o)
    def __pow__(self, k):
        out = Value(self.data ** k, (self,), f"**{k}")
        def bw(): self.grad += k * self.data ** (k - 1) * out.grad
        out._backward = bw; return out
    def tanh(self):
        t = math.tanh(self.data); out = Value(t, (self,), "tanh")
        def bw(): self.grad += (1 - t * t) * out.grad
        out._backward = bw; return out
    def backward(self):
        order, seen = [], set()
        def topo(v):
            if v not in seen:
                seen.add(v); [topo(p) for p in v._parents]; order.append(v)
        topo(self); self.grad = 1.0
        for v in reversed(order): v._backward()   # += handles values used on several paths

w, b, x, y = Value(0.5), Value(0.1), Value(2.0), Value(1.5)
L = ((w * x + b).tanh() - y) ** 2
L.backward()
print(f"L={L.data:.4f}  dL/dw={w.grad:.4f}  dL/db={b.grad:.4f}")
` },
    why: [["Why must gradients be accumulated with += rather than assigned?", "<p>If a value feeds into several operations, the total derivative is the sum over all paths (multivariable chain rule). Assigning would keep only the last path. This is also why you call <code>optimizer.zero_grad()</code> in PyTorch: gradients accumulate across backward calls.</p>"],
          ["Why is reverse mode the right choice for training?", "<p>Reverse mode costs about one extra forward pass per output to get gradients for all inputs. With one scalar loss and N parameters, that is O(1) passes; forward mode would need N passes.</p>"]],
    recall: [["Chain rule for y = f(g(x))?", "f′(g(x))·g′(x)."], ["What happens when a node is used twice?", "Its gradient is the sum of contributions from both paths."], ["Reverse mode autodiff is also called?", "Backpropagation."]],
    next: ["backprop"],
  },
  {
    id: "partials", title: "Partial derivatives, gradients and Jacobians",
    lead: "With many inputs, the derivative becomes a vector (the gradient) or a matrix (the Jacobian).",
    body: `<p>For f(x₁, …, xₙ) → ℝ, the <b>partial derivative</b> ∂f/∂xᵢ holds every other variable fixed. Stack them and you get the <b>gradient</b>:</p>
<div class="eq">∇f = (∂f/∂x₁, …, ∂f/∂xₙ)</div>
<p>The gradient points in the direction of <b>steepest ascent</b>, and its length is the rate of increase in that direction. Gradient descent moves the opposite way: x ← x − η∇f.</p>
<p>For a vector-valued function f: ℝⁿ → ℝᵐ, the <b>Jacobian</b> J is the m×n matrix of all partials Jᵢⱼ = ∂fᵢ/∂xⱼ. Backprop never builds full Jacobians (too big); it computes <b>vector–Jacobian products</b> vᵀJ directly. For a linear layer y = Wx: ∂L/∂x = Wᵀ(∂L/∂y) and ∂L/∂W = (∂L/∂y) xᵀ.</p>
<p>The <b>Hessian</b> H is the matrix of second derivatives. It describes curvature: how the gradient changes. It is too large to form for big models, but it explains why some directions need small steps (high curvature) and others tolerate large ones, which motivates Adam and other adaptive optimisers.</p>`,
    code: { title: "Gradients of a linear layer, checked numerically", py: R`
import numpy as np
rng = np.random.default_rng(0)
W, x = rng.normal(size=(3, 4)), rng.normal(size=4)
target = rng.normal(size=3)
loss = lambda W: 0.5 * np.sum((W @ x - target) ** 2)

y = W @ x
dL_dy = y - target                      # (3,)
dL_dW = np.outer(dL_dy, x)              # (3,4) = dL/dy · xᵀ
dL_dx = W.T @ dL_dy                     # (4,)  = Wᵀ · dL/dy

num = np.zeros_like(W); h = 1e-6
for i in range(3):
    for j in range(4):
        E = np.zeros_like(W); E[i, j] = h
        num[i, j] = (loss(W + E) - loss(W - E)) / (2 * h)
print("max error:", np.abs(num - dL_dW).max())   # ~1e-10
` },
    recall: [["Direction of the gradient?", "Steepest ascent; descent goes the opposite way."], ["Backprop for y = Wx: ∂L/∂W and ∂L/∂x?", "∂L/∂W = (∂L/∂y)xᵀ; ∂L/∂x = Wᵀ(∂L/∂y)."], ["What does the Hessian describe?", "Curvature (second derivatives)."]],
  },
  {
    id: "softmax-ce", title: "Softmax, cross-entropy and their famous gradient",
    lead: "Every classifier and every LLM ends with softmax and cross-entropy. Their combined gradient is beautifully simple.",
    body: `<div class="eq">pᵢ = softmax(z)ᵢ = e^{zᵢ} / Σⱼ e^{zⱼ}     L = −Σᵢ yᵢ log pᵢ = −log p_correct</div>
<p><b>Softmax</b> turns logits into probabilities. <b>Cross-entropy</b> with a one-hot target y is just minus the log probability of the correct class (or next token). Put them together and differentiate with respect to the logits:</p>
<div class="eq">∂L/∂zᵢ = pᵢ − yᵢ<small>predicted minus true</small></div>
<p>Derivation sketch: L = −z_c + log Σⱼ e^{zⱼ}. The derivative of the log-sum-exp with respect to zᵢ is e^{zᵢ}/Σ e^{zⱼ} = pᵢ. The first term contributes −1 only for i = c. So the gradient is p − y.</p>
<p>Interpretation: push down every wrong class in proportion to how much probability it got; push up the right class by how much probability it was missing. This is also why frameworks provide a fused <code>cross_entropy(logits, target)</code>: computing softmax then log separately is numerically unstable, while log-sum-exp with the max subtracted is stable.</p>`,
    code: { title: "Derive, implement and verify", py: R`
import numpy as np
def log_softmax(z):
    m = z.max(axis=-1, keepdims=True)
    return z - m - np.log(np.exp(z - m).sum(axis=-1, keepdims=True))

def ce_and_grad(z, target):
    lp = log_softmax(z)
    loss = -lp[np.arange(len(z)), target].mean()
    p = np.exp(lp)
    grad = p.copy(); grad[np.arange(len(z)), target] -= 1   # p - y
    return loss, grad / len(z)

z = np.array([[2.0, 1.0, -1.0], [0.5, 0.5, 3.0]])
t = np.array([0, 1])
loss, g = ce_and_grad(z, t)
print("loss", round(loss, 4)); print("grad\n", g.round(4))

try:
    import torch
    zt = torch.tensor(z, requires_grad=True)
    torch.nn.functional.cross_entropy(zt, torch.tensor(t)).backward()
    print("matches torch:", np.allclose(zt.grad.numpy(), g))
except ImportError:
    pass
` },
    why: [["Why is a language model's training loss usually reported as cross-entropy in nats or as perplexity?", "<p>Cross-entropy averaged over tokens is −mean log p(next token). Perplexity = e^loss is the effective number of equally likely choices the model is confused between. A loss of 2.0 nats means perplexity ≈ 7.4.</p>"]],
    recall: [["Gradient of softmax + cross-entropy w.r.t. logits?", "p − y."], ["Why use log-softmax rather than log(softmax)?", "Numerical stability: avoids exp overflow and log(0)."], ["Perplexity from loss?", "exp(loss) (natural log)."]],
    next: ["pretraining"],
  },
  {
    id: "backprop-net", title: "Backpropagation through a whole network",
    lead: "Put the pieces together: forward pass, loss, backward pass, update. By hand, once, so it is never magic again.",
    body: `<p>Two-layer network: h = ReLU(XW₁ + b₁), z = hW₂ + b₂, L = CE(z, y). Backward pass, from the loss down:</p>
<ol><li>dz = (softmax(z) − Y)/N</li><li>dW₂ = hᵀdz, db₂ = Σ rows of dz</li><li>dh = dz W₂ᵀ</li><li>dpre = dh ⊙ 1[pre &gt; 0] (ReLU's local derivative)</li><li>dW₁ = Xᵀdpre, db₁ = Σ rows of dpre</li></ol>
<p>Notice the pattern: every linear layer's backward is two matrix multiplies, every element-wise activation's backward is an element-wise multiply. A backward pass therefore costs about twice the forward pass, so training ≈ 3× the FLOPs of inference per token (the 6N rule: 2N forward + 4N backward).</p>`,
    code: { title: "Train a 2-layer net on spirals with hand-written backprop", py: R`
import numpy as np
rng = np.random.default_rng(0)
N, K = 300, 3                                         # points per class, classes
X = np.zeros((N * K, 2)); y = np.zeros(N * K, dtype=int)
for c in range(K):
    r = np.linspace(0, 1, N); t = np.linspace(c * 4, (c + 1) * 4, N) + rng.normal(0, 0.2, N)
    X[c*N:(c+1)*N] = np.c_[r * np.sin(t), r * np.cos(t)]; y[c*N:(c+1)*N] = c

H = 64
W1 = rng.normal(0, np.sqrt(2 / 2), (2, H)); b1 = np.zeros(H)    # He init
W2 = rng.normal(0, np.sqrt(2 / H), (H, K)); b2 = np.zeros(K)
lr = 1.0
for step in range(3001):
    pre = X @ W1 + b1; h = np.maximum(pre, 0); z = h @ W2 + b2
    z -= z.max(1, keepdims=True); p = np.exp(z); p /= p.sum(1, keepdims=True)
    loss = -np.log(p[np.arange(len(y)), y]).mean()
    dz = p; dz[np.arange(len(y)), y] -= 1; dz /= len(y)
    dW2 = h.T @ dz; db2 = dz.sum(0)
    dh = dz @ W2.T; dpre = dh * (pre > 0)
    dW1 = X.T @ dpre; db1 = dpre.sum(0)
    for P, G in ((W1, dW1), (b1, db1), (W2, dW2), (b2, db2)): P -= lr * G
    if step % 1000 == 0:
        print(step, round(loss, 3), "acc", (p.argmax(1) == y).mean().round(3))
` },
    recall: [["Backward of a linear layer y = xW?", "dW = xᵀdy, dx = dy Wᵀ."], ["Backward of ReLU?", "Multiply upstream gradient by 1 where input > 0, else 0."], ["Training FLOPs per token per parameter?", "≈6 (2 forward + 4 backward)."]],
    next: ["backprop"],
  },
  {
    id: "taylor", title: "Taylor series, integrals and what optimisers assume",
    lead: "Two more tools: approximating functions locally, and summing continuous quantities like probabilities.",
    body: `<div class="eq">f(x + Δ) ≈ f(x) + ∇f(x)ᵀΔ + ½ Δᵀ H Δ</div>
<p>The first-order term justifies gradient descent. The second-order term explains learning rates: along a direction with curvature λ, a step size above 2/λ makes the loss increase (you overshoot the valley). Newton's method uses H⁻¹∇f to jump straight to the bottom of the local quadratic; it is too expensive for large networks, but optimisers such as Adam, Shampoo and Muon approximate parts of that curvature information.</p>
<p><b>Integrals</b> are continuous sums. In ML they appear as expectations: E[f(X)] = ∫ f(x)p(x)dx. Probability densities integrate to 1. Most integrals in ML are intractable, so we estimate them by <b>sampling</b> (Monte Carlo): average f over samples. Diffusion models, VAEs and reinforcement learning all rely on Monte Carlo estimates of expectations.</p>
<p><b>Useful approximations:</b> log(1 + x) ≈ x for small x; eˣ ≈ 1 + x; and the log-sum-exp ≈ max for large values (softmax at low temperature becomes argmax).</p>`,
    code: { title: "Monte Carlo estimate of an expectation", py: R`
import numpy as np
rng = np.random.default_rng(0)
# E[x^2] for x ~ N(0, 1) is exactly 1
for n in (10, 1_000, 100_000):
    s = rng.normal(size=n)
    print(f"n={n:>7}: estimate {np.mean(s**2):.4f}  (std error ~ {np.std(s**2)/np.sqrt(n):.4f})")
` },
    recall: [["Second-order Taylor expansion?", "f(x)+∇fᵀΔ+½ΔᵀHΔ."], ["Max stable step size along curvature λ (for GD on a quadratic)?", "η < 2/λ."], ["How do we estimate an intractable expectation?", "Monte Carlo: average over samples; error shrinks as 1/√n."]],
  },
  ],
  cheats: [
    ["Derivative", "f′(x) = lim (f(x+h)−f(x))/h; local linear model"],
    ["Key derivatives", "xⁿ→nxⁿ⁻¹ · eˣ→eˣ · ln x→1/x · σ→σ(1−σ) · tanh→1−tanh² · ReLU→step"],
    ["Chain rule", "(f∘g)′ = f′(g)·g′; sum over paths"],
    ["Gradient", "vector of partials; steepest ascent"],
    ["Linear layer backward", "dW = xᵀdy · dx = dy Wᵀ"],
    ["Softmax + CE", "∂L/∂z = p − y"],
    ["Perplexity", "exp(cross-entropy)"],
    ["Training cost", "≈ 6 × params × tokens FLOPs"],
    ["Taylor", "f(x+Δ) ≈ f + ∇fᵀΔ + ½ΔᵀHΔ; step < 2/λ"],
    ["Gradient check", "(f(x+h)−f(x−h))/2h, h≈1e-5"],
  ],
  projects: [["micrograd", "Extend the Value class with exp, log and division, then train a small MLP on a toy dataset."], ["Gradient checker", "Write a utility that compares any PyTorch module's autograd gradients with numeric ones."]],
  resources: [["3Blue1Brown: Essence of calculus", "https://www.3blue1brown.com/topics/calculus"], ["Karpathy: building micrograd", "https://www.youtube.com/watch?v=VMj-3S1tku0"], ["The Matrix Calculus You Need for Deep Learning", "https://explained.ai/matrix-calculus/"], ["CS231n backprop notes", "https://cs231n.github.io/optimization-2/"]],
});
})();
