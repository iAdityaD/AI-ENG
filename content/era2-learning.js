/* Era 2: 1970 – 2011 */
(function () {
const R = String.raw;

ATLAS.add({
  id: "expert-systems", era: "learning", year: 1972, date: "1970s – 1980s",
  title: "Expert systems, knowledge bases and the second AI winter",
  short: "Hand-written IF-THEN rules (MYCIN, XCON) reach commercial success, then collapse under the cost of maintaining knowledge by hand.",
  tags: ["symbolic AI", "rules", "AI winter"],
  summary: "If intelligence is symbols and rules, then capture an expert's rules and you have an expert machine. MYCIN diagnosed blood infections as well as specialists; DEC's XCON configured computer orders and saved millions per year. But each system needed thousands of hand-written rules that broke on edge cases. When the specialised LISP-machine market collapsed in 1987, the <b>second AI winter</b> began. The lesson shaped modern AI engineering: <mark>knowledge you write by hand does not scale; knowledge you learn from data does</mark>.",
  learn: R`
<h2>How an expert system works</h2>
<p>An expert system has three parts: a <b>knowledge base</b> of rules (<code>IF fever AND gram_negative THEN e_coli (certainty 0.6)</code>), a <b>working memory</b> of facts about the current case, and an <b>inference engine</b> that applies rules. Two strategies:</p>
<ul><li><b>Forward chaining</b> (data-driven): start from facts, fire every rule whose conditions match, add conclusions as new facts, repeat. Used by XCON / OPS5.</li>
<li><b>Backward chaining</b> (goal-driven): start from a hypothesis, look for rules that conclude it, and recursively try to prove their conditions, asking the user when stuck. Used by MYCIN and Prolog.</li></ul>
<p>MYCIN (Stanford, 1972–76) had ~600 rules and handled uncertainty with <b>certainty factors</b>, an ad-hoc precursor to probabilistic reasoning. In evaluations its therapy recommendations were rated as good as infectious-disease experts. It was never used clinically, partly over liability and integration problems, which are still the main blockers to deploying AI in medicine.</p>
<h2>Why it failed</h2>
<ol><li><b>Knowledge acquisition bottleneck</b>: experts cannot articulate most of what they know (tacit knowledge).</li>
<li><b>Brittleness</b>: outside the narrow domain, the system fails silently and confidently.</li>
<li><b>Maintenance</b>: XCON grew to 10,000+ rules; rules interact in ways nobody can predict.</li>
<li><b>No learning</b>: every change required a knowledge engineer.</li></ol>
<h2>What survived (and what you still use)</h2>
<ul><li><b>Rule engines</b> in banking, insurance and tax (Drools, business rules).</li>
<li><b>Knowledge graphs</b> (Google Knowledge Graph 2012, Wikidata) and ontologies.</li>
<li><b>Guardrails</b>: production LLM systems wrap a learned model in hand-written rules for safety, compliance and formatting. That is a hybrid "neuro-symbolic" design.</li>
<li><b>Bayesian networks</b> (Judea Pearl, 1988) replaced certainty factors with proper probability, leading to probabilistic graphical models and causal inference.</li></ul>`,
  papers: [
    { title: "Computer-Based Medical Consultations: MYCIN", authors: "E. H. Shortliffe", venue: "Elsevier (book / PhD thesis)", year: 1976, url: "https://www.shortliffe.net/Shortliffe-1976/MYCIN%20thesis%20Book.htm",
      core: ["Backward-chaining production rules", "Certainty factors for uncertain reasoning", "Explanation facility ('WHY' and 'HOW' questions)"],
      helped: "Proved narrow expert-level performance was possible and introduced explanation as a requirement for trust." },
    { title: "Probabilistic Reasoning in Intelligent Systems", authors: "J. Pearl", venue: "Morgan Kaufmann (book)", year: 1988, url: "https://dl.acm.org/doi/book/10.5555/52121",
      core: ["Bayesian networks: directed graphs encoding conditional independence", "Belief propagation for inference", "Foundation for later work on causality (do-calculus)"],
      helped: "Replaced ad-hoc certainty with principled probability, and earned Pearl the 2011 Turing Award." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "User / sensors", s: "facts" }, { t: "Working memory", c: "acc" }, { t: "Inference engine", s: "forward / backward chaining", c: "hi" }, { t: "Knowledge base", s: "IF … THEN rules" }, { t: "Conclusion + explanation", c: "alt" }]), caption: "Classic expert-system architecture. The modern equivalent is LLM + retrieval + guardrail rules + an explanation (citations)." },
  ],
  code: [
    { title: "A forward-chaining rule engine", intro: "Twenty lines are enough to see both the power (transparent reasoning) and the weakness (who writes the rules?).",
      py: R`
rules = [
    ({"fever", "cough"}, "respiratory_infection"),
    ({"respiratory_infection", "gram_negative"}, "suspect_pseudomonas"),
    ({"suspect_pseudomonas"}, "recommend_antibiotic_X"),
]

def forward_chain(facts):
    facts = set(facts)
    changed = True
    while changed:
        changed = False
        for conditions, conclusion in rules:
            if conditions <= facts and conclusion not in facts:  # subset test
                print(f"fire: {sorted(conditions)} -> {conclusion}")
                facts.add(conclusion)
                changed = True
    return facts

forward_chain({"fever", "cough", "gram_negative"})
`,
      rs: R`
use std::collections::HashSet;

fn forward_chain(mut facts: HashSet<&'static str>) -> HashSet<&'static str> {
    let rules: Vec<(Vec<&str>, &str)> = vec![
        (vec!["fever", "cough"], "respiratory_infection"),
        (vec!["respiratory_infection", "gram_negative"], "suspect_pseudomonas"),
        (vec!["suspect_pseudomonas"], "recommend_antibiotic_X"),
    ];
    loop {
        let mut changed = false;
        for (conds, concl) in &rules {
            if conds.iter().all(|c| facts.contains(c)) && !facts.contains(concl) {
                println!("fire: {:?} -> {}", conds, concl);
                facts.insert(concl);
                changed = true;
            }
        }
        if !changed { break; }
    }
    facts
}

fn main() {
    forward_chain(HashSet::from(["fever", "cough", "gram_negative"]));
}
` },
  ],
  syntax: [
    ["Set", "s = {\"a\", \"b\"}", "HashSet::from([\"a\", \"b\"])", "Rust sets need a type: <code>HashSet&lt;&amp;str&gt;</code>."],
    ["Subset test", "a <= b", "a.iter().all(|x| b.contains(x))", "Rust also has <code>a.is_subset(&amp;b)</code> for two HashSets."],
    ["Static string", "\"text\"", "&'static str", "A string literal lives for the whole program, hence the <code>'static</code> lifetime."],
  ],
  scenario: R`<div class="who">Scenario · AI engineer at an insurance company, 2026</div>
<p>Claims arrive as PDFs. An LLM extracts fields and drafts a decision, but regulators require that rejections cite policy clauses and follow hard business rules (for example, "claims under $500 are auto-approved"). Your architecture: LLM extraction → <b>rule engine</b> for hard constraints → LLM writes the explanation with citations → human reviews edge cases. The rules are a modern expert system; the LLM handles the messy language the 1980s systems could not.</p>`,
  why: [
    ["Why is tacit knowledge the core problem for rule-based AI?", "<p>Experts recognise patterns (a sick-looking patient, a fishy invoice) without being able to write the rule. Learning from examples captures tacit patterns directly; that is why machine learning won.</p>"],
    ["Why do 2026 production LLM systems still include hand-written rules?", "<p>Rules are predictable, auditable and cheap. For constraints that must <i>never</i> be violated (legal, safety, money), a deterministic check is easier to certify than a probabilistic model.</p>"],
    ["Why did certainty factors get replaced by probability?", "<p>Certainty factors combined evidence with ad-hoc formulas that could give inconsistent results. Probability theory guarantees coherent combination (Bayes' rule) and supports learning parameters from data.</p>"],
  ],
  side: [
    { t: "Prolog and logic programming", d: "Programs as logical facts and rules, solved by backward chaining with unification. Japan's Fifth Generation project (1982–92) bet on it and did not deliver." },
    { t: "Knowledge graphs + LLMs (GraphRAG)", d: "Modern systems combine graphs of entities with LLM retrieval for multi-hop questions; see the RAG milestone." },
  ],
});

ATLAS.add({
  id: "backprop", era: "learning", year: 1986, major: true,
  title: "Backpropagation: training hidden layers",
  short: "Rumelhart, Hinton and Williams show that the chain rule lets errors flow backward through layers, so multi-layer networks can learn internal representations.",
  tags: ["backprop", "gradient descent", "MLP"],
  summary: "The single most important algorithm in this atlas. Backpropagation computes how much every weight in a network contributed to the error, in one backward pass that costs about as much as the forward pass. With it, hidden layers learn useful features by themselves. Every model you will train, from a 2-layer MLP to a 2-trillion-parameter MoE, is trained with backprop + a gradient-descent optimizer.",
  learn: R`
<h2>Gradient descent first</h2>
<p>Define a <b>loss</b> L(w) that measures how wrong the model is. The gradient ∇L points uphill; step the other way: <code>w ← w − η ∇L(w)</code>. With a small enough learning rate η, the loss decreases. <b>Stochastic</b> gradient descent (SGD) estimates the gradient from a random mini-batch, which is noisy but far cheaper and, surprisingly, helps generalisation. Try the learning-rate slider in the demo below: too small crawls, too large oscillates or diverges.</p>
<h2>The chain rule is the whole trick</h2>
<p>A network is a composition of functions: <code>ŷ = f₃(f₂(f₁(x)))</code>. By the chain rule, <code>∂L/∂w₁ = ∂L/∂ŷ · ∂f₃/∂h₂ · ∂f₂/∂h₁ · ∂f₁/∂w₁</code>. Backprop evaluates this product <b>from the output backwards</b>, reusing each intermediate result. Forward pass: compute and cache activations. Backward pass: propagate the "error signal" δ layer by layer.</p>
<div class="callout"><span class="label">For one layer h = σ(Wx + b)</span>Given δ = ∂L/∂h from above: <code>∂L/∂z = δ ⊙ σ'(z)</code>, <code>∂L/∂W = (∂L/∂z) xᵀ</code>, <code>∂L/∂b = ∂L/∂z</code>, and the signal passed further down is <code>∂L/∂x = Wᵀ (∂L/∂z)</code>. That is all of it; everything else is bookkeeping.</div>
<h2>Why it was a breakthrough in 1986</h2>
<p>Reverse-mode differentiation existed (Linnainmaa 1970, Werbos 1974), but Rumelhart, Hinton and Williams showed in <i>Nature</i> that it makes hidden units <mark>learn internal representations</mark>: e.g. a network trained on family trees learned hidden units encoding nationality and generation without being told. That answered Minsky and Papert: hidden layers <i>can</i> be trained.</p>
<h2>Autograd: backprop as software</h2>
<p>Modern frameworks build a <b>computation graph</b> as you compute, then call <code>.backward()</code>. PyTorch (2016) does this dynamically ("define-by-run"); JAX transforms functions with <code>grad</code>; in Rust, <b>Burn</b> and <b>Candle</b> provide autodiff tensors. The micrograd-style code below is a complete scalar autograd engine in ~40 lines; understanding it is the best investment you can make.</p>
<h2>Problems backprop revealed</h2>
<ul><li><b>Vanishing gradients</b>: sigmoid's derivative is at most 0.25, so multiplying many of them shrinks the signal to nothing in deep nets. Solved over time by ReLU (2010), careful initialisation (Xavier 2010, He 2015), LSTMs for sequences, residual connections (2015) and normalisation.</li>
<li><b>Exploding gradients</b>: the product can also blow up. Fix: gradient clipping (standard in LLM training, typically clip global norm to 1.0).</li>
<li><b>Local minima / saddle points</b>: feared in the 1990s; in high dimensions most critical points are saddles, and SGD noise escapes them.</li></ul>
<h2>Universal approximation (1989)</h2>
<p>Cybenko and Hornik proved that one hidden layer with enough units can approximate any continuous function on a compact set. It says nothing about how many units or how to find the weights; in practice <b>depth</b> is far more parameter-efficient than width.</p>`,
  breakthroughs: [
    "<b>Efficient credit assignment.</b> Backprop computes all gradients in O(cost of forward pass), making it feasible to train millions, then trillions, of parameters.",
    "<b>Learned representations.</b> Hidden units discover features automatically; this is the core promise of deep learning and of 'representation learning'.",
  ],
  papers: [
    { title: "Learning representations by back-propagating errors", authors: "D. E. Rumelhart, G. E. Hinton, R. J. Williams", venue: "Nature 323", year: 1986, url: "https://www.nature.com/articles/323533a0",
      core: ["Generalised delta rule for networks with hidden units", "Sigmoid units so derivatives exist", "Learning internal representations (family-tree task, symmetry detection)", "Momentum term in weight updates"],
      helped: "Ended the 'hidden layers can't be trained' objection; launched the 1980s connectionism wave and remains the training algorithm for every deep model." },
    { title: "Approximation by Superpositions of a Sigmoidal Function", authors: "G. Cybenko", venue: "Math. of Control, Signals and Systems", year: 1989, url: "https://link.springer.com/article/10.1007/BF02551274",
      core: ["Universal approximation theorem for one hidden layer", "Density of sigmoidal superpositions in continuous functions"],
      helped: "Gave theoretical confidence that neural networks are expressive enough for any function." },
    { title: "Automatic Differentiation in Machine Learning: a Survey", authors: "A. G. Baydin, B. Pearlmutter, A. Radul, J. Siskind", venue: "JMLR", year: 2018, url: "https://arxiv.org/abs/1502.05767",
      core: ["Forward vs reverse mode AD", "Why reverse mode (backprop) wins when outputs ≪ inputs", "AD vs symbolic vs numeric differentiation"],
      helped: "The best modern explanation of what autograd engines (PyTorch, JAX, Burn) actually do." },
  ],
  diagrams: [
    { svg: D.net([3, 5, 5, 2], { labels: ["input x", "hidden h₁", "hidden h₂", "output ŷ"] }), caption: "A multi-layer perceptron (MLP). Forward pass left → right computes activations; backward pass right → left computes gradients for every edge (weight)." },
    { svg: D.flow([{ t: "x" }, { t: "z₁ = W₁x + b₁", c: "acc" }, { t: "h = σ(z₁)" }, { t: "z₂ = W₂h + b₂", c: "acc" }, { t: "L(ŷ, y)", c: "hi" }]) + "", caption: "Computation graph. Backward: ∂L/∂z₂ → ∂L/∂W₂ = ∂L/∂z₂·hᵀ → ∂L/∂h = W₂ᵀ·∂L/∂z₂ → ∂L/∂z₁ = ∂L/∂h ⊙ σ'(z₁) → ∂L/∂W₁." },
  ],
  demo: {
    title: "gradient descent on a bumpy loss",
    html: R`<p class="small">Loss L(w) = 0.1·w² + sin(w) (two valleys). Pick a learning rate and a starting point, then step. Watch it converge, oscillate, or jump between valleys.</p>
<div class="controls"><label>η <input id="glr" type="range" min="0.05" max="4" step="0.05" value="0.6"> <span id="glrv">0.6</span></label>
<label>start w₀ <input id="gw0" type="range" min="-9" max="9" step="0.5" value="6"> <span id="gw0v">6</span></label>
<button id="gstep">Step</button><button class="ghost" id="grun">20 steps</button><button class="ghost" id="greset">Reset</button></div>
<svg id="gsvg" viewBox="0 0 640 260" style="background:var(--surface-2);border-radius:10px"></svg><div class="mono" id="glog"></div>`,
    mount(root) {
      const svg = root.querySelector("#gsvg"), log = root.querySelector("#glog");
      const L = (w) => 0.1 * w * w + Math.sin(w), dL = (w) => 0.2 * w + Math.cos(w);
      const X = (w) => 320 + w * 32, Y = (l) => 220 - (l + 1.2) * 22;
      let w, path;
      const curve = Array.from({ length: 201 }, (_, i) => { const x = -10 + i * 0.1; return `${i ? "L" : "M"}${X(x).toFixed(1)},${Y(L(x)).toFixed(1)}`; }).join(" ");
      function draw() {
        let s = `<path d="${curve}" fill="none" stroke="var(--series-1)" stroke-width="2"/>`;
        s += `<path d="${path.map((p, i) => (i ? "L" : "M") + X(p) + "," + Y(L(p))).join(" ")}" fill="none" stroke="var(--hl)" stroke-width="1.5" stroke-dasharray="4 3"/>`;
        path.forEach((p, i) => (s += `<circle cx="${X(p)}" cy="${Y(L(p))}" r="${i === path.length - 1 ? 7 : 3.5}" fill="var(--hl)"/>`));
        svg.innerHTML = s;
        log.textContent = `step ${path.length - 1} · w = ${w.toFixed(3)} · L(w) = ${L(w).toFixed(3)} · gradient = ${dL(w).toFixed(3)}`;
      }
      function reset() { w = +root.querySelector("#gw0").value; path = [w]; draw(); }
      function step() { w = w - +root.querySelector("#glr").value * dL(w); w = Math.max(-10, Math.min(10, w)); path.push(w); draw(); }
      root.querySelector("#gstep").onclick = step;
      root.querySelector("#grun").onclick = () => { for (let i = 0; i < 20; i++) step(); };
      root.querySelector("#greset").onclick = reset;
      root.querySelector("#glr").oninput = (e) => (root.querySelector("#glrv").textContent = e.target.value);
      root.querySelector("#gw0").oninput = (e) => { root.querySelector("#gw0v").textContent = e.target.value; reset(); };
      reset();
    },
  },
  code: [
    { title: "A complete scalar autograd engine (micrograd-style)", intro: "This is how PyTorch works under the hood, minus tensors and GPUs. Every <code>Value</code> remembers its parents and a local <code>_backward</code> rule; <code>backward()</code> topologically sorts the graph and applies the chain rule in reverse. The Rust version uses <code>Rc&lt;RefCell&lt;…&gt;&gt;</code> because graph nodes are shared and mutated, a classic Rust ownership exercise.",
      py: R`
import math, random

class Value:
    def __init__(self, data, parents=(), op=""):
        self.data, self.grad = data, 0.0
        self._parents, self._op = parents, op
        self._backward = lambda: None

    def __add__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data + other.data, (self, other), "+")
        def _backward():
            self.grad += out.grad           # d(a+b)/da = 1
            other.grad += out.grad
        out._backward = _backward
        return out

    def __mul__(self, other):
        other = other if isinstance(other, Value) else Value(other)
        out = Value(self.data * other.data, (self, other), "*")
        def _backward():
            self.grad += other.data * out.grad   # d(ab)/da = b
            other.grad += self.data * out.grad
        out._backward = _backward
        return out

    def tanh(self):
        t = math.tanh(self.data)
        out = Value(t, (self,), "tanh")
        def _backward():
            self.grad += (1 - t * t) * out.grad  # d tanh = 1 - tanh^2
        out._backward = _backward
        return out

    def __neg__(self): return self * -1
    def __sub__(self, o): return self + (-o)
    __radd__ = __add__; __rmul__ = __mul__

    def backward(self):
        topo, seen = [], set()
        def build(v):
            if v not in seen:
                seen.add(v)
                for p in v._parents: build(p)
                topo.append(v)
        build(self)
        self.grad = 1.0
        for v in reversed(topo):
            v._backward()

# Train a 2-4-1 MLP on XOR: the problem the perceptron could not solve
random.seed(1)
W1 = [[Value(random.uniform(-1, 1)) for _ in range(2)] for _ in range(4)]
b1 = [Value(0.0) for _ in range(4)]
W2 = [Value(random.uniform(-1, 1)) for _ in range(4)]
b2 = Value(0.0)
params = [w for row in W1 for w in row] + b1 + W2 + [b2]

def forward(x):
    h = [(sum((w * xi for w, xi in zip(row, x)), b)).tanh() for row, b in zip(W1, b1)]
    return sum((w * hi for w, hi in zip(W2, h)), b2).tanh()

data = [([0, 0], -1), ([0, 1], 1), ([1, 0], 1), ([1, 1], -1)]
for step in range(300):
    loss = sum(((forward(x) - y) * (forward(x) - y) for x, y in data), Value(0.0))
    for p in params: p.grad = 0.0
    loss.backward()
    for p in params: p.data -= 0.05 * p.grad
    if step % 50 == 0: print(step, round(loss.data, 4))
print([round(forward(x).data, 2) for x, _ in data])   # ~ [-1, 1, 1, -1]
`,
      rs: R`
// A minimal reverse-mode autodiff tape in Rust. Instead of Rc<RefCell<>> graph nodes,
// we use a "tape" (Wengert list): a Vec of nodes, each storing parent indices + local grads.
// This is the design used by many fast Rust/C++ AD libraries.
#[derive(Clone, Copy)]
struct Node { parents: [(usize, f64); 2], n_parents: usize }

struct Tape { nodes: Vec<Node>, vals: Vec<f64> }

impl Tape {
    fn new() -> Self { Tape { nodes: vec![], vals: vec![] } }
    fn var(&mut self, v: f64) -> usize { self.push(v, [(0, 0.0); 2], 0) }
    fn push(&mut self, v: f64, parents: [(usize, f64); 2], n: usize) -> usize {
        self.nodes.push(Node { parents, n_parents: n });
        self.vals.push(v);
        self.vals.len() - 1
    }
    fn add(&mut self, a: usize, b: usize) -> usize {
        let v = self.vals[a] + self.vals[b];
        self.push(v, [(a, 1.0), (b, 1.0)], 2)
    }
    fn mul(&mut self, a: usize, b: usize) -> usize {
        let (va, vb) = (self.vals[a], self.vals[b]);
        self.push(va * vb, [(a, vb), (b, va)], 2)
    }
    fn tanh(&mut self, a: usize) -> usize {
        let t = self.vals[a].tanh();
        self.push(t, [(a, 1.0 - t * t), (0, 0.0)], 1)
    }
    /// Reverse sweep: because nodes are appended in topological order,
    /// walking the Vec backwards IS the reverse topological order.
    fn grad(&self, out: usize) -> Vec<f64> {
        let mut g = vec![0.0; self.vals.len()];
        g[out] = 1.0;
        for i in (0..=out).rev() {
            let node = self.nodes[i];
            for k in 0..node.n_parents {
                let (p, local) = node.parents[k];
                g[p] += local * g[i];
            }
        }
        g
    }
}

fn main() {
    // f(x, y) = tanh(x * y + x)
    let mut t = Tape::new();
    let x = t.var(0.5);
    let y = t.var(-1.5);
    let xy = t.mul(x, y);
    let s = t.add(xy, x);
    let f = t.tanh(s);
    let g = t.grad(f);
    println!("f = {:.4}, df/dx = {:.4}, df/dy = {:.4}", t.vals[f], g[x], g[y]);
}
` },
    { title: "The same XOR network in PyTorch", intro: "Once you understand the engine, use the industrial one. In Rust, the closest equivalents are <a href='https://github.com/tracel-ai/burn' target='_blank'>Burn</a> (full training framework) and <a href='https://github.com/huggingface/candle' target='_blank'>Candle</a> (Hugging Face, inference-first).",
      py: R`
import torch, torch.nn as nn
X = torch.tensor([[0., 0], [0, 1], [1, 0], [1, 1]])
y = torch.tensor([[0.], [1], [1], [0]])
model = nn.Sequential(nn.Linear(2, 8), nn.ReLU(), nn.Linear(8, 1))
opt = torch.optim.Adam(model.parameters(), lr=0.05)
loss_fn = nn.BCEWithLogitsLoss()
for step in range(500):
    opt.zero_grad()
    loss = loss_fn(model(X), y)
    loss.backward()          # <- backpropagation
    opt.step()               # <- gradient descent (Adam variant)
print(torch.sigmoid(model(X)).round().squeeze())   # tensor([0., 1., 1., 0.])
`,
      rs: R`
// Cargo.toml: burn = { version = "0.18", features = ["ndarray", "autodiff"] }
// (Burn's API evolves; check docs for your version.)
use burn::backend::{Autodiff, NdArray};
use burn::tensor::Tensor;

type B = Autodiff<NdArray>;

fn main() {
    let device = Default::default();
    let x = Tensor::<B, 1>::from_floats([0.5, -1.5], &device).require_grad();
    // f = tanh(x0 * x1 + x0)
    let x0 = x.clone().slice([0..1]);
    let x1 = x.clone().slice([1..2]);
    let f = (x0.clone() * x1 + x0).tanh();
    let grads = f.backward();
    println!("grad = {:?}", x.grad(&grads).unwrap().to_data());
}
` },
  ],
  syntax: [
    ["Class / struct", "class Value: ...", "struct Tape { ... } impl Tape { ... }", "Rust separates data (struct) from methods (impl)."],
    ["Operator overloading", "def __add__(self, other)", "impl std::ops::Add for V", "Rust uses traits for operators."],
    ["Shared mutable graph", "objects referencing each other", "Rc<RefCell<Node>> or index-based tape", "Index-based arenas avoid borrow-checker fights and are cache-friendly."],
    ["Reverse iteration", "for v in reversed(topo):", "for i in (0..=out).rev() {", ""],
  ],
  scenario: R`<div class="who">Scenario · debugging a training run that "doesn't learn"</div>
<p>Your new model's loss is flat at 0.693 (= ln 2, i.e. random guessing on a binary task). Using what you learned here: (1) check gradients are non-zero (<code>p.grad.norm()</code> per layer), maybe a layer is detached or frozen; (2) check for vanishing gradients: sigmoid activations deep in the net? switch to ReLU/GELU and add normalisation; (3) check the learning rate: too high and loss oscillates/NaNs, too low and it is flat; (4) overfit a single batch first: if you cannot drive the loss to ~0 on 8 examples, the bug is in code, not data. These four checks solve most "won't train" bugs in practice.</p>`,
  why: [
    ["Why is reverse mode (backprop) used instead of forward-mode differentiation?", "<p>A network has millions of inputs (weights) and one output (the loss). Reverse mode gets all of ∂L/∂wᵢ in one backward pass. Forward mode would need one pass per weight. When outputs are few and inputs many, reverse mode wins by a factor of the number of parameters.</p>"],
    ["Why do we need non-linear activation functions at all?", "<p>A stack of linear layers is just one linear layer (W₃W₂W₁ = W). Without non-linearity, depth adds nothing and you are back to the perceptron's limits.</p>"],
    ["Why does SGD with small mini-batches often generalise better than full-batch gradient descent?", "<p>The noise in mini-batch gradients helps escape sharp minima and saddle points and biases the solution toward flat minima, which tend to generalise better. Very large batches need learning-rate scaling and warm-up to match.</p>"],
    ["Why must gradients be zeroed before each backward pass in PyTorch?", "<p>Gradients accumulate (+=) by design, because a parameter used in several places needs the sum of its contributions, and accumulation enables gradient accumulation across micro-batches. If you forget to zero, gradients from previous steps leak in.</p>"],
    ["Why does memory, not compute, often limit training large models?", "<p>Backprop must cache every intermediate activation from the forward pass. For a Transformer this scales with batch × sequence length × layers × hidden size. Tricks: activation checkpointing (recompute instead of store), mixed precision, and FlashAttention (never store the full attention matrix).</p>"],
  ],
  side: [
    { t: "Calculus you need", d: "Partial derivatives, chain rule, gradient, Jacobian. Practise by deriving the gradient of softmax + cross-entropy (answer: ŷ − y)." },
    { t: "Optimizers timeline", d: "SGD (1951 Robbins–Monro) → Momentum (1964 Polyak) → AdaGrad (2011) → RMSProp (2012) → Adam (2014) → AdamW (2017) → Lion (2023) → Muon (2024, used by Kimi K2 and others)." },
    { t: "Karpathy's 'Neural Networks: Zero to Hero'", d: "The best free video series to build micrograd and then a GPT from scratch. Do it alongside this atlas." },
  ],
});

ATLAS.add({
  id: "cnn", era: "learning", year: 1989, date: "1980 · 1989 · 1998", major: true,
  title: "Convolutional neural networks: LeNet reads handwriting",
  short: "Weight-sharing local filters (Neocognitron, LeNet) give networks built-in translation invariance; LeNet-5 reads millions of bank cheques.",
  tags: ["CNN", "vision", "inductive bias"],
  summary: "A fully connected layer on a 256×256 image needs 65,536 weights per neuron and ignores that nearby pixels are related. Convolutions slide a small filter (say 3×3) across the image, reusing the same weights everywhere. Yann LeCun trained such networks with backprop in 1989; LeNet-5 (1998) was deployed to read about 10% of US cheques. CNNs then powered the 2012 deep-learning revolution.",
  learn: R`
<h2>Inspiration: the visual cortex</h2>
<p>Hubel and Wiesel (1959–62, Nobel 1981) found "simple cells" responding to edges at specific orientations and positions, and "complex cells" responding to the same edge anywhere in a small region. Kunihiko Fukushima's <b>Neocognitron</b> (1980) stacked these as alternating feature-detecting and pooling layers, but trained them without backprop.</p>
<h2>The convolution operation</h2>
<p>For an input image I and a k×k kernel K: <code>(I * K)[i, j] = Σₘ Σₙ I[i+m, j+n] · K[m, n]</code> (technically cross-correlation). One kernel produces one <b>feature map</b>. A layer has many kernels (channels). Three hyper-parameters set the output size: <b>kernel size</b>, <b>stride</b> (how far it moves) and <b>padding</b>. Output size = <code>⌊(W − K + 2P)/S⌋ + 1</code>.</p>
<h2>Three inductive biases (assumptions baked into the architecture)</h2>
<ol><li><b>Locality</b>: a neuron looks at a small patch (receptive field). Deeper layers see larger regions.</li>
<li><b>Weight sharing</b>: the same edge detector is useful everywhere, so parameters drop by orders of magnitude.</li>
<li><b>Translation equivariance</b>: shift the input and the feature map shifts too; pooling then adds a degree of invariance.</li></ol>
<p>These biases make CNNs data-efficient. The Vision Transformer (2020) dropped them and needed much more data to match CNNs, a recurring trade-off: <mark>inductive bias helps with little data; scale lets you remove it</mark>.</p>
<h2>LeNet-5 architecture (1998)</h2>
<p>32×32 input → conv 6@5×5 → subsample → conv 16@5×5 → subsample → fully connected 120 → 84 → 10 classes. About 60,000 parameters. It hit ~0.8–0.95% error on MNIST and was deployed by AT&amp;T/NCR for cheque reading.</p>
<h2>What a CNN learns</h2>
<p>Visualisations (Zeiler &amp; Fergus 2013) show layer 1 learns edges and colour blobs, layer 2 textures and corners, layer 3 object parts, deeper layers whole objects. This <b>hierarchy of features</b> is the clearest picture of "representation learning".</p>`,
  breakthroughs: [
    "<b>Weight sharing + backprop.</b> LeCun showed end-to-end gradient training of convolutional filters beats hand-designed features, the template for all of computer vision until 2020.",
    "<b>Deployed at scale.</b> LeNet in banks was one of the first commercially valuable neural networks, years before 'deep learning' was a term.",
  ],
  papers: [
    { title: "Backpropagation Applied to Handwritten Zip Code Recognition", authors: "Y. LeCun, B. Boser, J. Denker, et al.", venue: "Neural Computation 1(4)", year: 1989, url: "https://direct.mit.edu/neco/article/1/4/541/5515/Backpropagation-Applied-to-Handwritten-Zip-Code",
      core: ["Shared-weight convolutional feature maps", "End-to-end backprop through convolutions", "Constraining architecture to reduce free parameters improves generalisation"],
      helped: "First demonstration that learned convolutional features beat engineered ones on a real task (US Postal Service digits)." },
    { title: "Gradient-Based Learning Applied to Document Recognition", authors: "Y. LeCun, L. Bottou, Y. Bengio, P. Haffner", venue: "Proc. IEEE 86(11)", year: 1998, url: "http://yann.lecun.com/exdb/publis/pdf/lecun-98.pdf",
      core: ["LeNet-5 architecture", "MNIST benchmark", "Graph Transformer Networks for whole-document recognition", "Comparison with SVMs, k-NN, and other classifiers"],
      helped: "Introduced MNIST (still the 'hello world' of ML) and a deployable CNN system." },
    { title: "Neocognitron: A Self-organizing Neural Network Model for a Mechanism of Pattern Recognition Unaffected by Shift in Position", authors: "K. Fukushima", venue: "Biological Cybernetics 36", year: 1980, url: "https://link.springer.com/article/10.1007/BF00344251",
      core: ["S-cells (feature extraction) and C-cells (pooling) in alternating layers", "Hierarchical, shift-tolerant recognition"],
      helped: "The architectural ancestor of CNNs." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Input", s: "32×32×1" }, { t: "Conv 5×5", s: "6 maps 28×28", c: "acc" }, { t: "Pool 2×2", s: "6 × 14×14" }, { t: "Conv 5×5", s: "16 × 10×10", c: "acc" }, { t: "Pool 2×2", s: "16 × 5×5" }, { t: "FC 120→84", c: "vio" }, { t: "10 classes", c: "alt" }], { bw: 104, gap: 20 }), caption: "LeNet-5. Convolution layers extract features; pooling downsamples; fully connected layers classify." },
    { svg: D.raw(560, 200, () => {
        let s = ""; const cell = 26;
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) s += `<rect x="${20 + j * cell}" y="${30 + i * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" class="dg-box ${i < 3 && j < 3 ? "hi" : ""}"/>`;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += `<rect x="${230 + j * cell}" y="${56 + i * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" class="dg-box acc"/>`;
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) s += `<rect x="${420 + j * cell}" y="${56 + i * cell}" width="${cell - 2}" height="${cell - 2}" rx="3" class="dg-box ${!i && !j ? "hi" : ""}"/>`;
        s += D.text(84, 18, "input 5×5") + D.text(268, 40, "kernel 3×3") + D.text(458, 40, "output 3×3") + D.text(190, 100, "∗") + D.text(380, 100, "=");
        s += D.text(280, 185, "each output = sum of (3×3 patch ⊙ kernel); same 9 weights reused at every position", "dg-sub");
        return s; }, "convolution"), caption: "One convolution: the highlighted 3×3 patch times the kernel gives the highlighted output cell. Slide and repeat." },
  ],
  code: [
    { title: "2-D convolution from scratch, then edge detection", intro: "Implementing convolution with loops makes the operation concrete. The Sobel kernel detects vertical edges, exactly what a CNN's first layer learns on its own.",
      py: R`
import numpy as np

def conv2d(img, kernel, stride=1, pad=0):
    img = np.pad(img, pad)
    kh, kw = kernel.shape
    oh = (img.shape[0] - kh) // stride + 1
    ow = (img.shape[1] - kw) // stride + 1
    out = np.zeros((oh, ow))
    for i in range(oh):
        for j in range(ow):
            patch = img[i*stride:i*stride+kh, j*stride:j*stride+kw]
            out[i, j] = np.sum(patch * kernel)
    return out

img = np.zeros((6, 6)); img[:, 3:] = 1.0          # dark left half, bright right half
sobel_x = np.array([[-1, 0, 1], [-2, 0, 2], [-1, 0, 1]])
print(conv2d(img, sobel_x))                        # strong response at the edge columns
`,
      rs: R`
fn conv2d(img: &Vec<Vec<f32>>, k: &[[f32; 3]; 3]) -> Vec<Vec<f32>> {
    let (h, w) = (img.len(), img[0].len());
    let mut out = vec![vec![0.0; w - 2]; h - 2];
    for i in 0..h - 2 {
        for j in 0..w - 2 {
            let mut acc = 0.0;
            for m in 0..3 {
                for n in 0..3 {
                    acc += img[i + m][j + n] * k[m][n];
                }
            }
            out[i][j] = acc;
        }
    }
    out
}

fn main() {
    let img: Vec<Vec<f32>> = (0..6).map(|_| (0..6).map(|c| if c >= 3 { 1.0 } else { 0.0 }).collect()).collect();
    let sobel_x = [[-1.0, 0.0, 1.0], [-2.0, 0.0, 2.0], [-1.0, 0.0, 1.0]];
    for row in conv2d(&img, &sobel_x) { println!("{:?}", row); }
}
` },
    { title: "LeNet-5 in PyTorch, trained on MNIST", intro: "About 60K parameters, trains in a minute on a laptop CPU and reaches ~99% accuracy.",
      py: R`
import torch, torch.nn as nn, torch.nn.functional as F
from torchvision import datasets, transforms

class LeNet5(nn.Module):
    def __init__(self):
        super().__init__()
        self.c1 = nn.Conv2d(1, 6, 5, padding=2)   # 28x28 -> 28x28
        self.c3 = nn.Conv2d(6, 16, 5)             # 14x14 -> 10x10
        self.f5 = nn.Linear(16 * 5 * 5, 120)
        self.f6 = nn.Linear(120, 84)
        self.out = nn.Linear(84, 10)
    def forward(self, x):
        x = F.max_pool2d(F.relu(self.c1(x)), 2)
        x = F.max_pool2d(F.relu(self.c3(x)), 2)
        x = x.flatten(1)
        return self.out(F.relu(self.f6(F.relu(self.f5(x)))))

tf = transforms.ToTensor()
train = torch.utils.data.DataLoader(datasets.MNIST(".", train=True, download=True, transform=tf), batch_size=128, shuffle=True)
model, opt = LeNet5(), None
opt = torch.optim.Adam(model.parameters(), 1e-3)
for epoch in range(2):
    for x, y in train:
        loss = F.cross_entropy(model(x), y)
        opt.zero_grad(); loss.backward(); opt.step()
    print(epoch, loss.item())
print(sum(p.numel() for p in model.parameters()), "parameters")
`,
      rs: R`
// Candle (Hugging Face's Rust ML library) has conv2d built in:
// Cargo.toml: candle-core = "0.9", candle-nn = "0.9"
use candle_core::{Device, Tensor, DType};
use candle_nn::{conv2d, Conv2dConfig, VarBuilder, VarMap, Module};

fn main() -> candle_core::Result<()> {
    let dev = Device::Cpu;
    let vm = VarMap::new();
    let vb = VarBuilder::from_varmap(&vm, DType::F32, &dev);
    let c1 = conv2d(1, 6, 5, Conv2dConfig { padding: 2, ..Default::default() }, vb.pp("c1"))?;
    let x = Tensor::randn(0f32, 1.0, (1, 1, 28, 28), &dev)?;   // (batch, channels, h, w)
    let y = c1.forward(&x)?.relu()?.max_pool2d(2)?;
    println!("{:?}", y.shape());                                 // [1, 6, 14, 14]
    Ok(())
}
` },
  ],
  syntax: [
    ["2-D array", "np.zeros((h, w))", "vec![vec![0.0; w]; h]", "For real work in Rust use <code>ndarray::Array2</code> or a Candle/Burn tensor."],
    ["Slicing", "img[i:i+3, j:j+3]", "ndarray: img.slice(s![i..i+3, j..j+3])", "Plain Vec&lt;Vec&gt; has no 2-D slicing; that is why ndarray exists."],
    ["Error handling", "exceptions", "fn main() -> Result<()> { ... ? }", "The <code>?</code> operator returns early on error."],
  ],
  scenario: R`<div class="who">Scenario · quality inspection on a factory line</div>
<p>A factory wants to detect scratches on phone casings from camera images, with only 2,000 labelled photos. A Transformer trained from scratch would overfit; a small CNN (or a pretrained ResNet / EfficientNet fine-tuned) works well thanks to locality and weight-sharing biases. Deployment target is an edge device on the line: you export the CNN to ONNX and run it in a Rust service with <code>ort</code> (ONNX Runtime bindings) for predictable latency. In 2026 you might also try a vision-language model for zero-shot defect descriptions, then distil it into the small CNN for speed.</p>`,
  why: [
    ["Why does weight sharing reduce overfitting?", "<p>Fewer free parameters means less capacity to memorise noise, and sharing encodes a true property of images (a cat's ear looks the same anywhere). The constraint is correct prior knowledge, so it helps rather than hurts.</p>"],
    ["Why do deeper layers have larger receptive fields, and why does that matter?", "<p>Each 3×3 conv expands the area a neuron 'sees' by 2 pixels; pooling doubles it. After many layers a neuron sees the whole object, so it can represent object-level concepts composed from lower-level parts.</p>"],
    ["Why did Vision Transformers need more data than CNNs?", "<p>Without locality and weight-sharing assumptions, ViTs must learn spatial structure from data. With huge datasets (JFT-300M) they surpass CNNs because they are not limited by those assumptions.</p>"],
    ["Why is convolution actually cross-correlation in deep learning libraries, and does it matter?", "<p>True convolution flips the kernel. Since kernels are learned, the network just learns the flipped version; the distinction is irrelevant for learning but matters in signal processing.</p>"],
  ],
  side: [
    { t: "Image processing basics", d: "Kernels for blur, sharpen, edge detection; colour spaces; the FFT and why convolution is multiplication in the frequency domain." },
    { t: "1-D convolutions for audio and text", d: "WaveNet (2016) and early text CNNs. Mamba and Hyena (2023) use long convolutions as an attention alternative." },
    { t: "Pooling vs strided conv", d: "Modern CNNs often replace pooling with stride-2 convolutions; global average pooling replaced big FC layers (Network in Network, 2013)." },
  ],
});

ATLAS.add({
  id: "lstm", era: "learning", year: 1997, major: true,
  title: "LSTM: memory for sequences",
  short: "Hochreiter and Schmidhuber add gated memory cells to recurrent networks, solving vanishing gradients over long sequences.",
  tags: ["RNN", "LSTM", "sequences"],
  summary: "Language, speech and time series are sequences. A recurrent neural network (RNN) processes them one step at a time, carrying a hidden state. But gradients through many steps vanish, so plain RNNs forget after ~10 steps. Sepp Hochreiter (who analysed the vanishing gradient in his 1991 thesis) and Jürgen Schmidhuber designed the <b>Long Short-Term Memory</b> cell with an additive memory path and learned gates. LSTMs powered Google Translate, Siri and Alexa speech recognition until Transformers replaced them around 2018.",
  learn: R`
<h2>Recurrent networks</h2>
<p>An RNN applies the same cell at every time step: <code>hₜ = tanh(W·xₜ + U·hₜ₋₁ + b)</code>. Training uses <b>backpropagation through time (BPTT)</b>: unroll the loop into a deep network and backprop. The gradient from step t back to step t−k includes the product of k Jacobians <code>∂hᵢ/∂hᵢ₋₁</code>. If their norms are below 1, the product shrinks exponentially (vanishing); above 1, it explodes.</p>
<h2>The LSTM cell</h2>
<p>LSTM adds a <b>cell state</b> cₜ, a conveyor belt updated mostly by addition, and three gates (sigmoid outputs in [0,1]):</p>
<ul>
<li><b>Forget gate</b> <code>fₜ = σ(W_f·[hₜ₋₁, xₜ] + b_f)</code>: how much old memory to keep. (Added in 2000 by Gers et al.)</li>
<li><b>Input gate</b> <code>iₜ = σ(W_i·[hₜ₋₁, xₜ] + b_i)</code> and candidate <code>c̃ₜ = tanh(W_c·[hₜ₋₁, xₜ] + b_c)</code>: what new information to write.</li>
<li><b>Cell update</b> <code>cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ c̃ₜ</code>: <mark>additive update, so gradients flow back through many steps without being squashed</mark> (the "constant error carousel").</li>
<li><b>Output gate</b> <code>oₜ = σ(W_o·[hₜ₋₁, xₜ] + b_o)</code>, <code>hₜ = oₜ ⊙ tanh(cₜ)</code>: what to expose.</li>
</ul>
<p>The GRU (Cho et al. 2014) merges gates into two (update and reset) with similar performance and fewer parameters.</p>
<h2>Where LSTMs won</h2>
<p>Handwriting recognition (Graves 2009), speech recognition with CTC loss (Graves 2006; Google voice search 2015), machine translation (Google Neural Machine Translation, 2016: 8-layer LSTM encoder-decoder with attention), and language modelling (ELMo 2018 used bi-LSTMs).</p>
<h2>Why Transformers replaced them</h2>
<p>RNNs are <b>sequential</b>: step t needs step t−1, so you cannot parallelise over time on a GPU during training. Attention connects any two positions in one step and trains in parallel. However, RNN ideas came back: <b>linear attention, state-space models (Mamba, 2023), RWKV and Gated DeltaNet</b> are recurrences with gates that train in parallel and run with constant memory. Qwen3-Next and Kimi Linear (2025) mix such gated linear layers with full attention. <mark>The LSTM's gating idea is alive inside 2026 hybrid architectures.</mark></p>`,
  breakthroughs: [
    "<b>Additive memory + learned gates.</b> The cell-state highway lets gradients survive hundreds of steps; the same 'highway' idea reappeared as residual connections (ResNet 2015), which every Transformer uses.",
    "<b>Gating as control.</b> Sigmoid gates multiplying signals is now everywhere: GLU/SwiGLU feed-forward layers in Llama/Qwen/DeepSeek, gated attention in Qwen3-Next, and gated linear recurrences in hybrid models.",
  ],
  papers: [
    { title: "Long Short-Term Memory", authors: "S. Hochreiter, J. Schmidhuber", venue: "Neural Computation 9(8)", year: 1997, url: "https://www.bioinf.jku.at/publications/older/2604.pdf",
      core: ["Analysis of vanishing/exploding error flow in BPTT", "Constant Error Carousel (self-connected linear unit)", "Multiplicative input and output gates", "Experiments on tasks with 1000-step time lags"],
      helped: "Made long-range sequence learning practical and dominated speech and translation for two decades." },
    { title: "Learning to Forget: Continual Prediction with LSTM", authors: "F. Gers, J. Schmidhuber, F. Cummins", venue: "Neural Computation", year: 2000, url: "https://www.researchgate.net/publication/12292425_Learning_to_Forget_Continual_Prediction_with_LSTM",
      core: ["Forget gate lets the cell reset its memory", "Needed for continuous input streams"],
      helped: "Produced the LSTM variant used in practice." },
    { title: "Learning Phrase Representations using RNN Encoder-Decoder for Statistical Machine Translation (GRU)", authors: "K. Cho, B. van Merriënboer, et al.", venue: "EMNLP", year: 2014, url: "https://arxiv.org/abs/1406.1078",
      core: ["RNN encoder–decoder", "Gated Recurrent Unit with reset and update gates"],
      helped: "Simplified gating and introduced the encoder-decoder frame that led to attention." },
  ],
  diagrams: [
    { svg: D.flow([["cₜ₋₁ (memory)", "hₜ₋₁ + xₜ"], [{ t: "forget gate fₜ", s: "σ", c: "hi" }, { t: "input gate iₜ", s: "σ", c: "acc" }, { t: "candidate c̃ₜ", s: "tanh" }], { t: "cₜ = f⊙cₜ₋₁ + i⊙c̃", s: "additive update", c: "alt" }, { t: "output gate oₜ", s: "σ" }, { t: "hₜ = o⊙tanh(cₜ)" }], { bw: 132, gap: 26 }), caption: "LSTM cell. The cell state is updated by addition (highlighted path), which is why gradients survive long sequences." },
    { svg: D.flow(["x₁", "x₂", "x₃", "…", "x_T"].map((t, i) => ({ t: i === 3 ? "…" : "RNN cell", s: t, c: i === 3 ? "" : "acc" })), { bw: 96, gap: 28 }), caption: "Unrolled RNN: the same cell (same weights) applied at every step, passing hidden state to the right. Training must wait for each step: the parallelism problem Transformers fixed." },
  ],
  code: [
    { title: "LSTM cell forward pass by hand", intro: "Write the four gate equations once and LSTMs stop being mysterious. Compare the result with <code>torch.nn.LSTMCell</code> using the same weights.",
      py: R`
import numpy as np
sigmoid = lambda z: 1 / (1 + np.exp(-z))

def lstm_cell(x, h_prev, c_prev, W, b):
    """W: (4*H, H+X) stacked [forget, input, candidate, output]; b: (4*H,)"""
    H = h_prev.shape[0]
    z = W @ np.concatenate([h_prev, x]) + b
    f = sigmoid(z[0*H:1*H])
    i = sigmoid(z[1*H:2*H])
    g = np.tanh(z[2*H:3*H])
    o = sigmoid(z[3*H:4*H])
    c = f * c_prev + i * g          # the additive 'conveyor belt'
    h = o * np.tanh(c)
    return h, c

rng = np.random.default_rng(0)
X, H = 3, 4
W, b = rng.normal(size=(4*H, H+X)) * 0.5, np.zeros(4*H)
b[:H] = 1.0                          # common trick: forget-gate bias = 1 (remember by default)
h, c = np.zeros(H), np.zeros(H)
for t, x in enumerate(rng.normal(size=(5, X))):
    h, c = lstm_cell(x, h, c, W, b)
    print(t, np.round(h, 3))
`,
      rs: R`
fn sigmoid(z: f32) -> f32 { 1.0 / (1.0 + (-z).exp()) }

/// w: rows = 4*h, cols = h + x ; gate order [f, i, g, o]
fn lstm_cell(x: &[f32], h_prev: &[f32], c_prev: &[f32], w: &[Vec<f32>], b: &[f32]) -> (Vec<f32>, Vec<f32>) {
    let hs = h_prev.len();
    let input: Vec<f32> = h_prev.iter().chain(x.iter()).copied().collect();
    let z: Vec<f32> = w.iter().zip(b).map(|(row, bi)| row.iter().zip(&input).map(|(a, b)| a * b).sum::<f32>() + bi).collect();
    let mut h = vec![0.0; hs];
    let mut c = vec![0.0; hs];
    for k in 0..hs {
        let f = sigmoid(z[k]);
        let i = sigmoid(z[hs + k]);
        let g = z[2 * hs + k].tanh();
        let o = sigmoid(z[3 * hs + k]);
        c[k] = f * c_prev[k] + i * g;
        h[k] = o * c[k].tanh();
    }
    (h, c)
}

fn main() {
    let (xs, hs) = (3, 4);
    let w: Vec<Vec<f32>> = (0..4 * hs).map(|r| (0..hs + xs).map(|c| ((r * 7 + c * 3) % 11) as f32 / 11.0 - 0.5).collect()).collect();
    let b = vec![0.0; 4 * hs];
    let (mut h, mut c) = (vec![0.0; hs], vec![0.0; hs]);
    for t in 0..5 {
        let x = vec![(t as f32).sin(), 0.5, -0.2];
        (h, c) = lstm_cell(&x, &h, &c, &w, &b);
        println!("{t}: {:?}", h);
    }
}
` },
    { title: "Character-level LSTM language model (PyTorch)", intro: "Train on any text file and sample. This is the 2015 'unreasonable effectiveness of RNNs' experiment (Karpathy), the direct ancestor of GPT.",
      py: R`
import torch, torch.nn as nn
text = open("input.txt").read()             # e.g. Shakespeare
chars = sorted(set(text)); stoi = {c: i for i, c in enumerate(chars)}
data = torch.tensor([stoi[c] for c in text])

class CharLSTM(nn.Module):
    def __init__(self, V, E=64, H=256):
        super().__init__()
        self.emb = nn.Embedding(V, E)
        self.lstm = nn.LSTM(E, H, num_layers=2, batch_first=True)
        self.head = nn.Linear(H, V)
    def forward(self, x, state=None):
        y, state = self.lstm(self.emb(x), state)
        return self.head(y), state

model = CharLSTM(len(chars)); opt = torch.optim.Adam(model.parameters(), 3e-3)
T, B = 100, 32
for step in range(2000):
    ix = torch.randint(len(data) - T - 1, (B,))
    x = torch.stack([data[i:i+T] for i in ix]); y = torch.stack([data[i+1:i+T+1] for i in ix])
    logits, _ = model(x)
    loss = nn.functional.cross_entropy(logits.reshape(-1, len(chars)), y.reshape(-1))
    opt.zero_grad(); loss.backward()
    nn.utils.clip_grad_norm_(model.parameters(), 1.0)     # tame exploding gradients
    opt.step()
`,
      rs: R`
// Rust note: for sequence models in production, people usually train in PyTorch and serve in Rust
// via ONNX Runtime ('ort' crate) or Candle. Candle includes LSTM: candle_nn::rnn::{lstm, LSTMConfig}.
use candle_nn::rnn::{lstm, LSTMConfig, RNN};
` },
  ],
  syntax: [
    ["Concatenate", "np.concatenate([a, b])", "a.iter().chain(b.iter()).copied().collect()", "Iterator chaining avoids intermediate allocations."],
    ["Tuple return", "return h, c", "-> (Vec<f32>, Vec<f32>)", "Destructuring assignment <code>(h, c) = f()</code> works in Rust 1.59+."],
    ["Sum with type", "sum(xs)", "xs.iter().sum::<f32>()", "The 'turbofish' <code>::&lt;f32&gt;</code> tells Rust the result type."],
  ],
  scenario: R`<div class="who">Scenario · predictive maintenance on wind turbines</div>
<p>Each turbine streams vibration and temperature every second. You need to predict failure hours ahead on cheap edge hardware. An LSTM or GRU, or a modern state-space model, is ideal: constant memory per step, runs as a stream, small. A Transformer would need to re-attend over a growing window. Many 2026 time-series systems use exactly this: recurrent/SSM models at the edge, and a large foundation model in the cloud for root-cause explanations.</p>`,
  why: [
    ["Why does the forget-gate bias usually start at 1?", "<p>σ(1) ≈ 0.73, so at initialisation the cell mostly keeps its memory, giving gradients a clear path through time from the start. With bias 0 the cell forgets half its memory every step and learning long dependencies is slower.</p>"],
    ["Why are RNNs slow to train on GPUs compared with Transformers?", "<p>Each time step depends on the previous one, so a 1,000-token sequence needs 1,000 sequential steps. GPUs are fast only when thousands of operations run in parallel. Attention processes all positions at once during training.</p>"],
    ["Why are recurrent ideas returning in 2025–26 models?", "<p>Attention costs O(n²) in sequence length and its KV cache grows with n. For million-token contexts and long-running agents, a recurrent state of fixed size is attractive. New linear-recurrent layers (Mamba-2, Gated DeltaNet) can train in parallel using a 'chunked scan', removing the old RNN drawback. Hybrids keep a few full-attention layers for precise recall.</p>"],
  ],
  side: [
    { t: "CTC loss (Connectionist Temporal Classification)", d: "Trains sequence models when input and output lengths differ and alignment is unknown, e.g. audio frames → characters. Still used in speech systems." },
    { t: "Time-series forecasting", d: "Classical ARIMA, then LSTMs, then Transformers (Informer, PatchTST), then foundation models (TimesFM, Chronos, 2024)." },
  ],
});

ATLAS.add({
  id: "classical-ml", era: "learning", year: 1995, date: "1995 – 2016",
  title: "Classical machine learning: SVMs, random forests and boosting",
  short: "Statistical learning theory, kernels, ensembles of trees and gradient boosting become the workhorses of real-world ML, and still win on tabular data.",
  tags: ["SVM", "random forest", "XGBoost", "tabular"],
  summary: "While neural networks were out of fashion (roughly 1995–2010), the field built mathematically grounded methods that worked out of the box. Support vector machines (Cortes &amp; Vapnik 1995) maximised margins with kernels; random forests (Breiman 2001) averaged many randomised trees; gradient boosting (Friedman 2001, XGBoost 2016) added trees that fix previous errors. <mark>For tabular business data in 2026, gradient-boosted trees still often beat deep learning</mark>, and an AI engineer must know when to use them.",
  learn: R`
<h2>The machine-learning workflow (unchanged since this era)</h2>
<ol><li>Split data into <b>train / validation / test</b>; never touch test until the end.</li>
<li>Choose a model family and a <b>loss</b>; fit on train.</li>
<li>Tune hyper-parameters on validation (or with k-fold cross-validation).</li>
<li>Report on test. Watch for <b>data leakage</b> (information from the future or from the label sneaking into features).</li></ol>
<p>The <b>bias–variance trade-off</b> explains most results: simple models underfit (high bias), complex ones overfit (high variance). Regularisation, ensembles and more data reduce variance.</p>
<h2>Support vector machines</h2>
<p>Among all separating hyperplanes, choose the one with the <b>maximum margin</b>. Only the closest points (support vectors) define it. The <b>soft margin</b> (parameter C) tolerates some errors. The <b>kernel trick</b> computes dot products in a high-dimensional feature space without building it: an RBF kernel <code>k(x, z) = exp(−γ‖x − z‖²)</code> corresponds to an infinite-dimensional space. SVMs dominated text classification and bioinformatics in the 2000s.</p>
<h2>Decision trees, random forests</h2>
<p>A decision tree splits data greedily on the feature/threshold that most reduces impurity (Gini or entropy). Trees are interpretable but high-variance. <b>Random forests</b> train hundreds of trees on bootstrap samples, each split considering a random subset of features, and average them. Averaging de-correlated trees cuts variance dramatically.</p>
<h2>Gradient boosting</h2>
<p>Instead of averaging independent trees, <b>boosting</b> fits trees sequentially; each new tree fits the <b>negative gradient of the loss</b> (for squared error, simply the residuals) of the current ensemble. AdaBoost (1997) was the first practical version; Friedman's gradient boosting machine (2001) generalised it; <b>XGBoost</b> (2016) added second-order gradients, regularisation, sparsity handling and a fast parallel implementation, winning most Kaggle tabular competitions. LightGBM (Microsoft, 2017) and CatBoost (Yandex, 2017) followed.</p>
<h2>When to choose what in 2026</h2>
<table><thead><tr><th>Data</th><th>First choice</th><th>Why</th></tr></thead><tbody>
<tr><td>Tabular, &lt; 1M rows, mixed types</td><td>XGBoost / LightGBM / CatBoost</td><td>Strong defaults, handles missing values, fast, interpretable with SHAP</td></tr>
<tr><td>Small tabular datasets</td><td>Also try TabPFN (2023/2025)</td><td>A Transformer pre-trained on synthetic tables; strong on small data</td></tr>
<tr><td>Images, audio, text</td><td>Pretrained neural networks</td><td>Representation learning dominates unstructured data</td></tr>
<tr><td>Text classification with few labels</td><td>Embeddings + logistic regression, or an LLM</td><td>Cheap, strong baseline</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Margin and generalisation theory.</b> VC dimension and margin bounds gave a theory of why models generalise, shaping how we think about overfitting.",
    "<b>Ensembles.</b> Bagging and boosting showed that combining many weak or noisy models beats one strong model, an idea reused in model merging, mixture-of-experts and LLM self-consistency voting.",
  ],
  papers: [
    { title: "Support-Vector Networks", authors: "C. Cortes, V. Vapnik", venue: "Machine Learning 20", year: 1995, url: "https://link.springer.com/article/10.1007/BF00994018",
      core: ["Maximum-margin hyperplane", "Soft margin for non-separable data", "Kernel trick via dual formulation", "Polynomial kernels on handwritten digits"],
      helped: "Became the default classifier of the 2000s and popularised kernels and convex optimisation in ML." },
    { title: "Random Forests", authors: "L. Breiman", venue: "Machine Learning 45", year: 2001, url: "https://link.springer.com/article/10.1023/A:1010933404324",
      core: ["Bagging + random feature subsets", "Out-of-bag error estimate", "Variable importance measures"],
      helped: "A robust, almost tuning-free model still used everywhere." },
    { title: "XGBoost: A Scalable Tree Boosting System", authors: "T. Chen, C. Guestrin", venue: "KDD", year: 2016, url: "https://arxiv.org/abs/1603.02754",
      core: ["Regularised objective with second-order Taylor expansion", "Sparsity-aware split finding", "Weighted quantile sketch", "Cache-aware, out-of-core computation"],
      helped: "Made gradient boosting the dominant tool for tabular ML and Kaggle." },
    { title: "Greedy Function Approximation: A Gradient Boosting Machine", authors: "J. H. Friedman", venue: "Annals of Statistics", year: 2001, url: "https://projecteuclid.org/journals/annals-of-statistics/volume-29/issue-5/Greedy-function-approximation-A-gradient-boosting-machine/10.1214/aos/1013203451.full",
      core: ["Boosting as gradient descent in function space", "Arbitrary differentiable losses", "Shrinkage (learning rate) for trees"],
      helped: "Unified boosting with optimisation theory." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Data", c: "acc" }, [{ t: "Tree 1", s: "bootstrap sample" }, { t: "Tree 2", s: "bootstrap sample" }, { t: "Tree N", s: "bootstrap sample" }], { t: "Average / vote", c: "hi" }, { t: "Prediction", c: "alt" }]), caption: "Random forest (bagging): independent trees in parallel, averaged." },
    { svg: D.flow([{ t: "Tree 1", s: "fit y" }, { t: "Tree 2", s: "fit residual r₁" }, { t: "Tree 3", s: "fit residual r₂" }, { t: "…" }, { t: "Σ η·treeₖ", c: "hi" }]), caption: "Gradient boosting: trees in sequence, each correcting the errors left by the sum of previous trees." },
  ],
  code: [
    { title: "A proper tabular ML pipeline (scikit-learn + XGBoost)", intro: "This is the template for any tabular problem: preprocessing inside a pipeline (prevents leakage), cross-validation, then a boosted model.",
      py: R`
import pandas as pd
from sklearn.model_selection import train_test_split, cross_val_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.svm import SVC
from sklearn.ensemble import RandomForestClassifier
from xgboost import XGBClassifier
from sklearn.datasets import load_breast_cancer

X, y = load_breast_cancer(return_X_y=True)
X_tr, X_te, y_tr, y_te = train_test_split(X, y, test_size=0.2, stratify=y, random_state=0)

models = {
    "SVM (RBF)": make_pipeline(StandardScaler(), SVC(C=1.0, gamma="scale")),
    "Random forest": RandomForestClassifier(n_estimators=300, random_state=0),
    "XGBoost": XGBClassifier(n_estimators=300, max_depth=4, learning_rate=0.05),
}
for name, m in models.items():
    cv = cross_val_score(m, X_tr, y_tr, cv=5).mean()
    m.fit(X_tr, y_tr)
    print(f"{name:14s} cv={cv:.3f} test={m.score(X_te, y_te):.3f}")
`,
      rs: R`
// Rust has a scikit-learn-like ecosystem: 'linfa'. Example: k-means and logistic regression.
// Cargo.toml: linfa = "0.7", linfa-clustering = "0.7", ndarray = "0.15", rand = "0.8"
use linfa::prelude::*;
use linfa_clustering::KMeans;
use ndarray::Array2;
use rand::{rngs::StdRng, SeedableRng};

fn main() {
    let mut rng = StdRng::seed_from_u64(42);
    // two blobs
    let data = Array2::from_shape_fn((200, 2), |(i, j)| {
        let c = if i < 100 { 0.0 } else { 5.0 };
        c + ((i * 31 + j * 17) % 100) as f64 / 50.0
    });
    let ds = DatasetBase::from(data);
    let model = KMeans::params_with_rng(2, rng.clone()).fit(&ds).expect("fit");
    println!("centroids:\n{}", model.centroids());
    let _ = &mut rng;
}
` },
    { title: "Gradient boosting from scratch (regression stumps)", intro: "Twenty lines expose the idea: each stump fits the residuals; the ensemble is a sum.",
      py: R`
import numpy as np
rng = np.random.default_rng(0)
x = np.sort(rng.uniform(0, 6, 200)); y = np.sin(x) + rng.normal(0, 0.2, 200)

def fit_stump(x, r):
    best = None
    for t in np.unique(x)[::5]:
        left, right = r[x <= t].mean(), r[x > t].mean()
        err = ((r - np.where(x <= t, left, right)) ** 2).sum()
        if best is None or err < best[0]:
            best = (err, t, left, right)
    _, t, l, rgt = best
    return lambda z: np.where(z <= t, l, rgt)

pred, trees, lr = np.zeros_like(y), [], 0.1
for m in range(100):
    residual = y - pred                 # negative gradient of squared error
    tree = fit_stump(x, residual)
    trees.append(tree)
    pred += lr * tree(x)
print("MSE:", np.mean((y - pred) ** 2))  # ~ noise level 0.04
`,
      rs: R`
fn fit_stump(x: &[f64], r: &[f64]) -> (f64, f64, f64) {
    let mut best = (f64::MAX, 0.0, 0.0, 0.0);
    for &t in x.iter().step_by(5) {
        let (mut sl, mut nl, mut sr, mut nr) = (0.0, 0.0, 0.0, 0.0);
        for (xi, ri) in x.iter().zip(r) { if *xi <= t { sl += ri; nl += 1.0 } else { sr += ri; nr += 1.0 } }
        let (l, rr) = (sl / nl.max(1.0), sr / nr.max(1.0));
        let err: f64 = x.iter().zip(r).map(|(xi, ri)| { let p = if *xi <= t { l } else { rr }; (ri - p).powi(2) }).sum();
        if err < best.0 { best = (err, t, l, rr); }
    }
    (best.1, best.2, best.3)
}

fn main() {
    let x: Vec<f64> = (0..200).map(|i| i as f64 * 0.03).collect();
    let y: Vec<f64> = x.iter().map(|v| v.sin()).collect();
    let mut pred = vec![0.0; y.len()];
    for _ in 0..100 {
        let r: Vec<f64> = y.iter().zip(&pred).map(|(a, b)| a - b).collect();
        let (t, l, rr) = fit_stump(&x, &r);
        for (p, xi) in pred.iter_mut().zip(&x) { *p += 0.1 * if *xi <= t { l } else { rr }; }
    }
    let mse: f64 = y.iter().zip(&pred).map(|(a, b)| (a - b).powi(2)).sum::<f64>() / y.len() as f64;
    println!("MSE = {mse:.5}");
}
` },
  ],
  syntax: [
    ["DataFrame", "pd.read_csv(\"f.csv\")", "polars::prelude::CsvReader", "<b>Polars</b> is a Rust DataFrame library with Python bindings, often 5–20× faster than pandas."],
    ["Mutable iteration", "for i in range(n): p[i] += …", "for p in pred.iter_mut() { *p += … }", "<code>iter_mut</code> yields <code>&amp;mut</code> references; dereference with *."],
    ["Max float", "float('inf')", "f64::MAX / f64::INFINITY", ""],
  ],
  scenario: R`<div class="who">Scenario · churn prediction at a telecom</div>
<p>Product asks for a model predicting which customers will cancel next month from 80 columns (tenure, plan, usage, support tickets). An LLM is the wrong tool. You build a LightGBM model with time-based validation (train on Jan–Sep, validate on Oct, test on Nov) to avoid leakage, explain predictions with SHAP values, and ship it as a batch job. Then you use an LLM for the part it is good at: summarising the free-text support tickets into features ("complained about price", "network outage") that feed the boosted model. <b>Hybrid systems like this are the daily reality of AI engineering.</b></p>`,
  why: [
    ["Why do gradient-boosted trees still beat neural networks on many tabular datasets?", "<p>Tabular features are heterogeneous (age, price, category) with irregular, axis-aligned decision boundaries and many uninformative columns. Trees split on single features and naturally ignore noise; neural nets assume smoothness and need more data and tuning. Studies (Grinsztajn et al. 2022) confirmed this.</p>"],
    ["Why does averaging de-correlated trees reduce variance?", "<p>The variance of the average of N variables with variance σ² and correlation ρ is ρσ² + (1−ρ)σ²/N. Random feature selection reduces ρ, so more trees keep reducing variance.</p>"],
    ["Why is the kernel trick useful?", "<p>Some data are separable only in a higher-dimensional space. The kernel computes the needed dot products directly from the original inputs, so you get a non-linear boundary at the cost of a linear method, without ever building the huge feature vectors.</p>"],
    ["Why is data leakage the most common real-world ML bug?", "<p>It produces great offline metrics and failure in production. Examples: scaling with statistics computed on the full dataset, random splits on time-series data, features recorded after the event. Pipelines and time-based splits prevent it.</p>"],
  ],
  side: [
    { t: "Probability and statistics you need", d: "Bayes' rule, distributions, expectation and variance, maximum likelihood, hypothesis tests and confidence intervals for A/B tests of AI features." },
    { t: "Evaluation metrics", d: "Accuracy, precision/recall/F1, ROC-AUC vs PR-AUC for imbalanced data, calibration, RMSE vs MAE." },
    { t: "Explainability: SHAP and LIME", d: "SHAP (2017) attributes predictions to features using Shapley values from game theory; required in regulated industries." },
    { t: "Unsupervised learning", d: "k-means, Gaussian mixtures, PCA, t-SNE (2008), UMAP (2018) for visualising embeddings." },
  ],
});

ATLAS.add({
  id: "gpu-imagenet", era: "learning", year: 2006, date: "2006 – 2011",
  title: "The ingredients arrive: deep pre-training, GPUs, CUDA and ImageNet",
  short: "Hinton's deep belief nets revive 'deep learning', NVIDIA's CUDA makes GPUs programmable, and Fei-Fei Li's ImageNet supplies 14 million labelled images.",
  tags: ["GPU", "CUDA", "data", "ReLU"],
  summary: "Deep learning needed three things it did not have in the 1990s: a way to train deep nets, enough compute, and enough labelled data. Between 2006 and 2011 all three arrived. Hinton showed layer-wise pre-training could initialise deep networks; NVIDIA released CUDA (2007) turning gaming GPUs into parallel number-crunchers; ImageNet (2009) gave a dataset 1,000× larger than earlier vision benchmarks; ReLU (2010–11) fixed vanishing gradients cheaply. The stage was set for 2012.",
  learn: R`
<h2>Deep belief networks (2006)</h2>
<p>Hinton, Osindero and Teh trained deep networks one layer at a time as <b>restricted Boltzmann machines</b> (unsupervised), then fine-tuned with backprop. This "greedy layer-wise pre-training" showed deep nets could beat shallow ones and rebranded the field as <b>deep learning</b>. It was soon unnecessary (ReLU + good init + more data worked without it), but its idea, <mark>unsupervised pre-training then supervised fine-tuning</mark>, returned in 2018 as the recipe for BERT and GPT.</p>
<h2>Why GPUs?</h2>
<p>Neural networks are dominated by matrix multiplication: <code>Y = XW</code> involves billions of independent multiply-adds. A CPU has a few powerful cores; a GPU has thousands of simple ones designed to shade pixels in parallel. <b>CUDA</b> (2007) let researchers write general programs for them. Raina, Madhavan and Ng (2009) reported up to 70× speed-ups for deep belief nets. Today every frontier model is trained on tens of thousands of accelerators: NVIDIA (H100, B200, GB300), Google TPUs, AMD MI-series, and in China Huawei Ascend (910C, 950) and Cambricon chips.</p>
<h2>ImageNet (2009) and the ILSVRC challenge</h2>
<p>Fei-Fei Li's team labelled 14+ million images into 20,000+ WordNet categories using Amazon Mechanical Turk. The ImageNet Large Scale Visual Recognition Challenge (from 2010) used 1.2M training images in 1,000 classes. In 2010–11 the best systems (hand-crafted SIFT features + SVMs) had ~26% top-5 error. <b>Data was the bottleneck that ImageNet removed.</b></p>
<h2>ReLU and initialisation</h2>
<p><code>ReLU(x) = max(0, x)</code> (Nair &amp; Hinton 2010; Glorot, Bordes &amp; Bengio 2011) has gradient exactly 1 for positive inputs, so gradients do not shrink layer by layer, and it is trivially cheap. Xavier/Glorot initialisation (2010) scaled initial weights so activations keep a stable variance across layers. Together they made deep supervised networks trainable from scratch.</p>
<h2>The 'bitter lesson' begins</h2>
<p>Rich Sutton's 2019 essay "The Bitter Lesson" summarises what started here: <mark>general methods that leverage computation (search and learning) eventually beat methods that build in human knowledge</mark>. Every era after this one is, in part, a story of scaling compute, data and parameters.</p>`,
  breakthroughs: [
    "<b>General-purpose GPU computing (CUDA).</b> The hardware lottery: gaming chips happened to be perfect for neural networks, giving a 10–100× speed-up overnight.",
    "<b>Large labelled datasets.</b> ImageNet showed data scale is as important as model design, foreshadowing the web-scale text corpora behind LLMs.",
  ],
  papers: [
    { title: "A Fast Learning Algorithm for Deep Belief Nets", authors: "G. Hinton, S. Osindero, Y.-W. Teh", venue: "Neural Computation 18(7)", year: 2006, url: "https://www.cs.toronto.edu/~hinton/absps/fastnc.pdf",
      core: ["Stacked restricted Boltzmann machines", "Greedy layer-wise unsupervised pre-training", "Fine-tuning with wake-sleep / backprop"],
      helped: "Revived interest and funding in deep neural networks." },
    { title: "ImageNet: A Large-Scale Hierarchical Image Database", authors: "J. Deng, W. Dong, R. Socher, L.-J. Li, K. Li, L. Fei-Fei", venue: "CVPR", year: 2009, url: "https://www.image-net.org/static_files/papers/imagenet_cvpr09.pdf",
      core: ["WordNet hierarchy as label space", "Crowdsourced labelling with quality control", "Scale: millions of images, thousands of classes"],
      helped: "Provided the benchmark on which deep learning proved itself in 2012." },
    { title: "Large-scale Deep Unsupervised Learning using Graphics Processors", authors: "R. Raina, A. Madhavan, A. Ng", venue: "ICML", year: 2009, url: "https://dl.acm.org/doi/10.1145/1553374.1553486",
      core: ["GPU implementation of DBNs and sparse coding", "Up to 70× speed-ups over CPU"],
      helped: "Showed academia that GPUs were the way to scale neural networks." },
    { title: "Understanding the difficulty of training deep feedforward neural networks", authors: "X. Glorot, Y. Bengio", venue: "AISTATS", year: 2010, url: "https://proceedings.mlr.press/v9/glorot10a.html",
      core: ["Saturation of sigmoid units in deep nets", "Normalised (Xavier) initialisation keeping variance constant"],
      helped: "Made deep networks trainable without pre-training, together with ReLU." },
  ],
  diagrams: [
    { svg: D.flow([[{ t: "CPU", s: "8–64 big cores" }, { t: "GPU", s: "thousands of small cores", c: "acc" }], { t: "Matrix multiply", s: "Y = X · W", c: "hi" }, { t: "Tensor cores", s: "FP16/BF16/FP8/FP4" }, { t: "Clusters", s: "NVLink + InfiniBand" }]), caption: "Why GPUs: matrix multiplication is massively parallel. Later 'tensor cores' (2017+) accelerate low-precision matrix maths; clusters connect thousands of GPUs." },
  ],
  code: [
    { title: "Feel the speed-up: CPU vs GPU matrix multiplication", intro: "Run on any machine with a CUDA or Apple-silicon GPU. Then see why every LLM layer is written as big matmuls.",
      py: R`
import time, torch
n = 4096
a, b = torch.randn(n, n), torch.randn(n, n)
t = time.time(); a @ b; print("CPU:", round(time.time() - t, 3), "s")

dev = "cuda" if torch.cuda.is_available() else ("mps" if torch.backends.mps.is_available() else None)
if dev:
    a, b = a.to(dev), b.to(dev)
    a @ b; torch.cuda.synchronize() if dev == "cuda" else None    # warm-up
    t = time.time(); a @ b
    torch.cuda.synchronize() if dev == "cuda" else torch.mps.synchronize()
    print(dev, ":", round(time.time() - t, 4), "s")
flops = 2 * n ** 3
print(f"{flops / 1e9:.0f} GFLOP per multiply")
`,
      rs: R`
// CPU parallelism in Rust with rayon: a naive parallel matmul.
// Cargo.toml: rayon = "1"
use rayon::prelude::*;
use std::time::Instant;

fn matmul(a: &[f32], b: &[f32], n: usize) -> Vec<f32> {
    let mut c = vec![0.0f32; n * n];
    c.par_chunks_mut(n).enumerate().for_each(|(i, row)| {
        for k in 0..n {
            let aik = a[i * n + k];
            let brow = &b[k * n..(k + 1) * n];
            for j in 0..n { row[j] += aik * brow[j]; }   // i-k-j order is cache friendly
        }
    });
    c
}

fn main() {
    let n = 1024;
    let a = vec![1.0f32; n * n];
    let b = vec![0.5f32; n * n];
    let t = Instant::now();
    let c = matmul(&a, &b, n);
    println!("c[0] = {}, took {:?}", c[0], t.elapsed());
}
` },
  ],
  syntax: [
    ["Parallel loop", "multiprocessing / torch ops", "rayon: .par_iter() / .par_chunks_mut()", "Rayon gives data parallelism with compile-time race-condition safety."],
    ["Timing", "time.time()", "std::time::Instant::now()", ""],
  ],
  scenario: R`<div class="who">Scenario · choosing hardware for a startup in 2026</div>
<p>You need to fine-tune a 32B open model and serve it to 5,000 users. Training: rent 8× H100/H200 or B200 nodes by the hour rather than buying. Serving: memory bandwidth decides tokens/second, so a 4-bit or FP8 quantised model on 1–2 GPUs with vLLM or SGLang may beat a larger un-quantised deployment. If you are in China, export controls mean Huawei Ascend or domestic chips, and frameworks like MindSpore or vendor forks of vLLM. Knowing that "matmul throughput, memory capacity and memory bandwidth" are the three numbers that matter comes straight from this milestone.</p>`,
  why: [
    ["Why is memory bandwidth often more important than FLOPs for LLM inference?", "<p>Generating one token with batch size 1 reads every weight once but does only ~2 FLOPs per weight. The GPU waits on memory. That is why quantisation (fewer bytes per weight), batching and speculative decoding speed up inference.</p>"],
    ["Why did unsupervised pre-training fall out of fashion around 2012 and come back in 2018?", "<p>With ReLU, good initialisation and ImageNet-scale labels, supervised training from scratch worked better for vision. For language, labelled data is scarce but raw text is unlimited, so self-supervised pre-training on next-word prediction (GPT) or masked words (BERT) became the winning recipe.</p>"],
    ["Why is the 'hardware lottery' an important idea?", "<p>Ideas succeed partly because they fit available hardware (Sara Hooker, 2020). Neural nets won because GPUs were good at matmul; Transformers won partly because attention is parallel matmul. New architectures that do not map well to GPUs struggle regardless of merit.</p>"],
  ],
  side: [
    { t: "GPU programming basics", d: "Threads, warps, blocks, shared memory, memory coalescing. Learn CUDA or Triton (OpenAI, 2021) to write custom kernels; Rust has cudarc and the experimental Rust-GPU / CubeCL (used by Burn)." },
    { t: "Numerical precision", d: "FP32 → FP16/BF16 mixed precision (2017) → FP8 training (DeepSeek-V3, 2024) → FP4/MXFP4 (2025–26). Fewer bits = faster and cheaper, if training stays stable." },
    { t: "Export controls and chips", d: "US restrictions (2022 onward) on advanced chips to China shaped Chinese labs' focus on efficiency (MoE, MLA, sparse attention) and on domestic chips." },
  ],
});
})();
