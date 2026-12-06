/* Era 1: 1943 – 1969 */
(function () {
const R = String.raw;

ATLAS.add({
  id: "mcculloch-pitts", era: "foundations", year: 1943, date: "1943 · 1949", major: true,
  title: "The artificial neuron (McCulloch–Pitts) and Hebbian learning",
  short: "A neuron modelled as a threshold logic gate; six years later, Hebb proposes that connections strengthen when neurons fire together.",
  tags: ["neuron", "logic", "learning rule"],
  summary: "Before computers could run programs well, two scientists asked whether the brain is a kind of logic machine. Warren McCulloch (a neurophysiologist) and Walter Pitts (a self-taught logician) showed that a network of simplified on/off neurons can compute any logical function. Donald Hebb then supplied the missing piece: a rule for how connections could <em>learn</em>.",
  learn: R`
<h2>The problem they were trying to solve</h2>
<p>In 1943 nobody knew how a lump of biological tissue could think. Biologists knew neurons fire electrical spikes and that a neuron fires only when enough input arrives. McCulloch and Pitts asked a sharp question: <b>if we strip a neuron down to its logical essence, what can a network of them compute?</b></p>
<h2>The model</h2>
<p>A McCulloch–Pitts (M-P) neuron receives binary inputs <code>x₁ … xₙ ∈ {0,1}</code>. Each input is either <b>excitatory</b> or <b>inhibitory</b>. The neuron outputs 1 if the number of active excitatory inputs reaches a threshold <code>θ</code> <i>and</i> no inhibitory input is active; otherwise it outputs 0.</p>
<div class="callout"><span class="label">In modern notation</span><code>y = 1 if Σ wᵢ·xᵢ ≥ θ else 0</code>, with weights fixed at +1 (excitatory) or "veto" (inhibitory). There is <b>no learning</b>: a human chooses the weights and threshold.</div>
<p>With θ = 2 and two inputs you get AND. With θ = 1 you get OR. An inhibitory input gives NOT. Because AND, OR and NOT are functionally complete, <mark>networks of these neurons can compute any Boolean function</mark>, and with loops (memory) they are as powerful as a finite-state machine. This was the first time anyone argued, with proofs, that "thinking" could be computation done by simple units.</p>
<h2>Hebb's rule (1949): the first idea of learning</h2>
<p>In <i>The Organization of Behavior</i>, psychologist Donald Hebb wrote that when neuron A repeatedly helps fire neuron B, "some growth process or metabolic change takes place" so A becomes more efficient at firing B. The slogan is <b>"cells that fire together wire together."</b> In maths: <code>Δwᵢ = η · xᵢ · y</code>, where η is a learning rate.</p>
<p>Hebb's rule is <i>unsupervised</i>: it needs no teacher, just correlations. Its flaw is that weights only grow, so they explode. Later rules (Oja's rule, 1982) add normalisation; the perceptron (1958) adds an error signal. But the core idea, <mark>knowledge lives in connection strengths that change with experience</mark>, is exactly what a modern 1-trillion-parameter model is: a trillion connection strengths tuned by experience.</p>
<h2>How this connects to the LLM you use today</h2>
<table><thead><tr><th>1943 idea</th><th>What it became</th></tr></thead><tbody>
<tr><td>Weighted sum of inputs</td><td>Every linear layer: <code>y = Wx + b</code>. A Transformer is mostly giant matrix multiplications.</td></tr>
<tr><td>Hard threshold (step function)</td><td>Smooth activations: sigmoid (1980s), ReLU (2010), GELU (2016), SwiGLU (2020, used in Llama, Qwen, DeepSeek).</td></tr>
<tr><td>Hand-set weights</td><td>Weights learned by gradient descent on trillions of tokens.</td></tr>
<tr><td>Hebbian co-activation</td><td>Echoes in attention ("tokens that relate attend to each other") and in contrastive learning (CLIP pulls matching pairs together).</td></tr>
</tbody></table>
<h2>Limits you should notice</h2>
<ul><li>Binary signals cannot represent "how much"; real neurons and modern networks use continuous values.</li>
<li>A step function has zero derivative almost everywhere, so you cannot do gradient-based learning through it. This single fact is why backpropagation had to wait for smooth activations.</li>
<li>No learning rule at all in the 1943 model.</li></ul>`,
  breakthroughs: [
    "<b>Computation can be built from neuron-like units.</b> McCulloch and Pitts proved networks of threshold units can implement any logical expression, founding both neural networks and (via von Neumann, who read the paper) influencing the design of digital computers.",
    "<b>Learning = changing connection strengths.</b> Hebb's rule is the ancestor of every weight-update rule, including the Adam optimizer used to train today's frontier models.",
  ],
  papers: [
    { title: "A Logical Calculus of the Ideas Immanent in Nervous Activity", authors: "W. S. McCulloch, W. Pitts", venue: "Bulletin of Mathematical Biophysics", year: 1943,
      url: "https://www.cs.cmu.edu/~./epxing/Class/10715/reading/McCulloch.and.Pitts.pdf",
      core: ["Neuron as an all-or-none (binary) threshold device", "Excitatory vs inhibitory synapses; inhibition as an absolute veto", "Theorem: every net without loops computes a propositional logic expression", "Nets with loops (circles) can hold state, i.e. memory", "Physiological assumptions: synaptic delay, fixed structure"],
      helped: "Gave a mathematical language for brains as computers. John von Neumann cited it in the 1945 EDVAC report, and it is the direct ancestor of the perceptron." },
    { title: "The Organization of Behavior", authors: "D. O. Hebb", venue: "Wiley (book)", year: 1949,
      url: "https://archive.org/details/in.ernet.dli.2015.226341",
      core: ["Hebbian postulate: repeated co-activation strengthens a synapse", "Cell assemblies: groups of neurons that represent a concept", "Phase sequences: chains of assemblies as thoughts"],
      helped: "Introduced the idea that learning is local weight change. Inspired Rosenblatt's perceptron, Hopfield networks (1982), and modern self-organising and contrastive methods." },
  ],
  diagrams: [
    { svg: D.flow([["x₁ (excitatory)", "x₂ (excitatory)", { t: "x₃ (inhibitory)", c: "hi" }], { t: "Σ wᵢxᵢ", s: "weighted sum", c: "acc" }, { t: "≥ θ ?", s: "step function" }, { t: "y ∈ {0,1}", c: "alt" }], { label: "McCulloch Pitts neuron" }),
      caption: "The M-P neuron: binary inputs are summed; if the sum reaches the threshold θ (and no inhibitory input fires) the output is 1. Today's neuron is identical except the step becomes a smooth function and the weights are learned." },
    { svg: D.net([2, 1], { labels: ["inputs x₁, x₂", "AND (θ=2) / OR (θ=1)"] }), caption: "One neuron, two inputs: changing only the threshold switches between AND and OR." },
  ],
  code: [
    { title: "Logic gates from M-P neurons", intro: "Build AND, OR, NOT and then compose them into XOR, proving that networks (not single neurons) are needed for XOR. Note the Rust version uses <code>u8</code> and an explicit trait-free function; Rust forces you to be explicit about integer types.",
      py: R`
def mp_neuron(inputs, threshold, inhibitory=()):
    """McCulloch-Pitts neuron: fires (1) if no inhibitory input is on
    and the count of active excitatory inputs >= threshold."""
    if any(inhibitory):
        return 0
    return 1 if sum(inputs) >= threshold else 0

AND = lambda a, b: mp_neuron([a, b], threshold=2)
OR  = lambda a, b: mp_neuron([a, b], threshold=1)
NOT = lambda a:    mp_neuron([1], threshold=1, inhibitory=[a])  # bias input always 1

# XOR cannot be ONE neuron, but it can be a NETWORK of neurons:
XOR = lambda a, b: AND(OR(a, b), NOT(AND(a, b)))

for a in (0, 1):
    for b in (0, 1):
        print(a, b, "AND", AND(a, b), "OR", OR(a, b), "XOR", XOR(a, b))
`,
      rs: R`
fn mp_neuron(inputs: &[u8], threshold: u8, inhibitory: &[u8]) -> u8 {
    if inhibitory.iter().any(|&x| x == 1) {
        return 0;
    }
    let total: u8 = inputs.iter().sum();
    if total >= threshold { 1 } else { 0 }
}

fn and(a: u8, b: u8) -> u8 { mp_neuron(&[a, b], 2, &[]) }
fn or(a: u8, b: u8) -> u8 { mp_neuron(&[a, b], 1, &[]) }
fn not(a: u8) -> u8 { mp_neuron(&[1], 1, &[a]) }
fn xor(a: u8, b: u8) -> u8 { and(or(a, b), not(and(a, b))) }

fn main() {
    for a in 0..=1u8 {
        for b in 0..=1u8 {
            println!("{a} {b} AND {} OR {} XOR {}", and(a, b), or(a, b), xor(a, b));
        }
    }
}
` },
    { title: "Hebbian learning (and why it explodes)", intro: "Hebb's rule with and without Oja's normalisation. Run it and watch the plain Hebbian weights grow without bound while Oja's rule converges to the direction of greatest variance in the data (the first principal component). This is the first time you see that <b>learning rules need a stabiliser</b>, a lesson repeated with weight decay, LayerNorm and gradient clipping.",
      py: R`
import numpy as np
rng = np.random.default_rng(0)
# 2-D data stretched along the direction (1, 1)
X = rng.normal(size=(500, 2)) @ np.array([[2.0, 1.8], [1.8, 2.0]]) * 0.3

w_hebb = rng.normal(size=2) * 0.1
w_oja = w_hebb.copy()
eta = 0.01
for x in X:
    y = w_hebb @ x
    w_hebb += eta * y * x                     # pure Hebb: grows forever
    y = w_oja @ x
    w_oja += eta * y * (x - y * w_oja)        # Oja: Hebb + decay term

print("Hebb norm:", np.linalg.norm(w_hebb))   # huge
print("Oja  w   :", w_oja / np.linalg.norm(w_oja))  # ~ [0.707, 0.707] = 1st principal component
`,
      rs: R`
// Oja's rule in plain Rust (no crates): w += eta * y * (x - y * w)
fn main() {
    let data: Vec<[f64; 2]> = (0..500)
        .map(|i| {
            let t = (i as f64 * 0.37).sin() * 2.0;
            let n = (i as f64 * 1.91).cos() * 0.3;
            [t + n, t - n] // points stretched along (1,1)
        })
        .collect();
    let mut w = [0.1_f64, -0.05];
    let eta = 0.01;
    for x in &data {
        let y = w[0] * x[0] + w[1] * x[1];
        for i in 0..2 {
            w[i] += eta * y * (x[i] - y * w[i]);
        }
    }
    let norm = (w[0] * w[0] + w[1] * w[1]).sqrt();
    println!("direction = [{:.3}, {:.3}]", w[0] / norm, w[1] / norm);
}
` },
  ],
  syntax: [
    ["Function", "def f(a, b):", "fn f(a: u8, b: u8) -> u8 {", "Rust needs types on every parameter and the return value."],
    ["Lambda / closure", "lambda a, b: a + b", "|a, b| a + b", "Rust closures capture variables by reference by default."],
    ["Loop over range", "for a in (0, 1):", "for a in 0..=1u8 {", "<code>0..=1</code> is inclusive; <code>0..2</code> is exclusive."],
    ["Any()", "any(xs)", "xs.iter().any(|&x| x == 1)", "Iterators are lazy and zero-cost in Rust."],
    ["Formatted print", "print(f\"{a} {b}\")", "println!(\"{a} {b}\")", "<code>println!</code> is a macro (note the !)."],
  ],
  scenario: R`<div class="who">Scenario · hardware engineer at a smart-sensor startup</div>
<p>You are building a battery-powered motion sensor that must decide "person or not" from three binary infrared zones, with a microcontroller that has no floating-point unit. A McCulloch–Pitts style threshold unit is perfect: <code>fire if zone_left + zone_mid + zone_right ≥ 2 and not pet_mode</code>. It runs in a few CPU cycles with integer maths. This is exactly how <b>binary neural networks</b> and <b>1-bit / 1.58-bit LLM quantisation</b> (e.g. BitNet, 2024) work today: weights restricted to {-1, 0, +1} so multiplication becomes addition. When you meet BitNet later in the atlas, remember it is a return to 1943.</p>`,
  why: [
    ["Why can a single M-P neuron not compute XOR?", "<p>A single threshold unit draws one straight line (a hyperplane) through input space. XOR's true points (0,1) and (1,0) sit on opposite corners of the square, with the false points on the other diagonal. No single straight line separates them. You need at least two layers. This exact fact, formalised by Minsky and Papert in 1969, triggered the first AI winter.</p>"],
    ["Why did the step function have to be replaced before neural networks could learn well?", "<p>Gradient descent needs the derivative of the output with respect to each weight. A step function's derivative is zero everywhere except at the threshold, where it is undefined, so the gradient tells you nothing about which way to move. Sigmoid, and later ReLU, give useful non-zero gradients.</p>"],
    ["Why does pure Hebbian learning blow up, and what modern techniques solve the same problem?", "<p>The update <code>η·x·y</code> is always positive for correlated inputs, so weights grow and output grows, which grows the update: positive feedback. Oja's rule subtracts a decay term. In deep learning, weight decay, normalisation layers (BatchNorm, LayerNorm, RMSNorm), gradient clipping and learning-rate warm-up all exist to keep this kind of feedback loop stable.</p>"],
    ["Why is it important that knowledge is stored in weights rather than in explicit rules?", "<p>Weights can be learned automatically from data, they degrade gracefully (damage a few and the network still mostly works), and they can represent fuzzy, statistical knowledge that is hard to write as rules. The cost: weights are hard to interpret, which is why interpretability is now an entire research field.</p>"],
  ],
  side: [
    { t: "Boolean algebra and functional completeness", d: "AND, OR, NOT are 'complete': any truth table can be built from them. NAND alone is also complete. Useful for understanding why networks of simple units are universal." },
    { t: "Biological vs artificial neurons", d: "Real neurons spike in time, have dendritic computation and neuromodulators. Spiking neural networks and neuromorphic chips (Intel Loihi) try to stay closer to biology." },
    { t: "BitNet b1.58 (2024)", d: "Modern LLMs trained with ternary weights {-1,0,1}. Inference needs mostly additions: a full-circle return to logic-gate neurons. <a href='https://arxiv.org/abs/2402.17764' target='_blank'>Paper</a>." },
  ],
});

ATLAS.add({
  id: "turing-dartmouth", era: "foundations", year: 1950, date: "1950 · 1956", major: true,
  title: "Turing's question and the Dartmouth workshop: AI gets a name",
  short: "Turing asks 'Can machines think?' and proposes the imitation game; in 1956 McCarthy, Minsky, Shannon and Rochester coin 'artificial intelligence'.",
  tags: ["Turing test", "symbolic AI", "search"],
  summary: "Alan Turing replaced the unanswerable question 'can machines think?' with a testable one: can a machine hold a conversation that a judge cannot tell apart from a human's? Six years later a summer workshop at Dartmouth College named the field and launched three decades of <b>symbolic AI</b>: intelligence as search and logic over symbols.",
  learn: R`
<h2>Turing's imitation game (1950)</h2>
<p>In "Computing Machinery and Intelligence", Turing describes a judge chatting by text with a hidden human and a hidden machine. If the judge cannot reliably tell which is which, we should credit the machine with thinking. The paper is remarkable for what it anticipates:</p>
<ul>
<li><b>Learning machines.</b> Section 7 proposes building a "child machine" and educating it, rather than programming an adult mind. That is pre-training plus fine-tuning, 70 years early.</li>
<li><b>Objections.</b> Turing answers nine objections, including "Lady Lovelace's objection" (machines only do what we tell them). His reply: machines can surprise us, and learning makes their behaviour not directly programmed.</li>
<li><b>Prediction.</b> He predicted that by 2000 a machine would fool an average judge 30% of the time in five minutes. Chatbots crossed far beyond that with GPT-4-class models; a 2025 study found GPT-4.5 judged human more often than real humans in a three-party test.</li>
</ul>
<h2>Dartmouth (1956): the birth certificate</h2>
<p>John McCarthy, Marvin Minsky, Nathaniel Rochester and Claude Shannon wrote a proposal for a two-month summer study, stating the conjecture that <mark>"every aspect of learning or any other feature of intelligence can in principle be so precisely described that a machine can be made to simulate it."</mark> The proposal listed seven topics: automatic computers, language, neuron nets, computational complexity, self-improvement, abstraction, and randomness/creativity. Nearly all are still open research areas.</p>
<h2>Symbolic AI: intelligence as search</h2>
<p>The dominant idea for the next 30 years was the <b>physical symbol system hypothesis</b> (Newell &amp; Simon): intelligence is manipulating symbols with rules. Key programs:</p>
<ul>
<li><b>Logic Theorist (1956)</b> by Newell, Shaw and Simon proved 38 of the first 52 theorems of <i>Principia Mathematica</i> by searching over proof steps.</li>
<li><b>General Problem Solver (1957)</b> used <i>means-ends analysis</i>: compare current state to goal, pick an operator that reduces the difference.</li>
<li><b>LISP (1958)</b>, McCarthy's language, became AI's main language for decades (code as data, garbage collection, recursion).</li>
<li><b>Samuel's checkers (1959)</b> learned by self-play and coined the term "machine learning".</li>
<li><b>A* search (1968)</b> by Hart, Nilsson and Raphael: best-first search guided by a heuristic, still used in games, robotics and route planning.</li>
<li><b>ELIZA (1966)</b>: pattern-matching chatbot that convinced users it understood them, the first "ELIZA effect".</li>
</ul>
<h2>Why search still matters to an AI engineer in 2026</h2>
<p>Search did not die; it merged with learning. AlphaGo (2016) = neural networks + Monte Carlo tree search. Reasoning models (2024–26) are trained to search over chains of thought; beam search, best-of-N sampling, and tree-of-thoughts are search algorithms over text. Agent planners are search over tool calls. <mark>Learning gives the heuristic; search uses it.</mark></p>`,
  breakthroughs: [
    "<b>An operational definition of intelligence.</b> The Turing test turned philosophy into an experiment and is the ancestor of every human-preference evaluation, such as LMArena (Chatbot Arena), where people blind-compare model answers.",
    "<b>Heuristic search.</b> A* proved that a good estimate of 'distance to goal' makes search tractable. Neural networks later became the learned heuristic (AlphaGo's value network, a reward model scoring partial reasoning).",
  ],
  papers: [
    { title: "Computing Machinery and Intelligence", authors: "A. M. Turing", venue: "Mind 59(236)", year: 1950, url: "https://academic.oup.com/mind/article/LIX/236/433/986238",
      core: ["The imitation game as a replacement for 'can machines think?'", "Digital computers as universal machines", "Nine objections and replies (theological, mathematical/Gödel, consciousness, Lovelace…)", "Learning machines: child programme + education, with rewards and punishments"],
      helped: "Framed AI as a measurable engineering goal and foresaw machine learning and reinforcement learning." },
    { title: "A Proposal for the Dartmouth Summer Research Project on Artificial Intelligence", authors: "J. McCarthy, M. Minsky, N. Rochester, C. Shannon", venue: "Proposal", year: 1955, url: "http://jmc.stanford.edu/articles/dartmouth/dartmouth.pdf",
      core: ["Coins the term 'artificial intelligence'", "Seven research topics including neuron nets, language and self-improvement", "Conjecture that all intelligence can be precisely described and simulated"],
      helped: "Created the field, its community and its founding optimism (and over-optimism)." },
    { title: "A Formal Basis for the Heuristic Determination of Minimum Cost Paths (A*)", authors: "P. Hart, N. Nilsson, B. Raphael", venue: "IEEE Trans. SSC", year: 1968, url: "https://ieeexplore.ieee.org/document/4082128",
      core: ["f(n) = g(n) + h(n): cost so far plus estimated cost to go", "Admissible heuristic (never overestimates) guarantees optimal path", "Consistency/monotonicity and optimal efficiency"],
      helped: "Became the standard planning algorithm; the 'learned heuristic + search' pattern reappears in AlphaGo and reasoning LLMs." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "Judge", s: "asks questions", c: "acc" }, [{ t: "Hidden human", s: "terminal A" }, { t: "Hidden machine", s: "terminal B", c: "hi" }], { t: "Verdict", s: "which is the machine?", c: "alt" }], { label: "Turing test" }), caption: "The imitation game. Modern variants: LMArena pairwise votes, and three-party Turing tests run on GPT-4-class models." },
    { svg: D.flow([{ t: "Start state", c: "acc" }, { t: "Expand node", s: "lowest f = g + h" }, { t: "Push neighbours", s: "priority queue" }, { t: "Goal?", c: "hi" }], { loop: "repeat until goal popped" }), caption: "A* search loop. Replace 'h' with a neural network and you get the core of AlphaGo-style planning." },
  ],
  code: [
    { title: "A* path-finding on a grid", intro: "A* is still asked in AI-engineering interviews and still used inside agents (planning) and games. The heuristic here is Manhattan distance, which is admissible on a 4-connected grid.",
      py: R`
import heapq

def astar(grid, start, goal):
    """grid: list of strings, '#' is a wall. Returns the shortest path as a list of (r, c)."""
    h = lambda p: abs(p[0] - goal[0]) + abs(p[1] - goal[1])  # Manhattan heuristic
    open_heap = [(h(start), 0, start)]            # (f, g, node)
    came_from, g_cost = {}, {start: 0}
    while open_heap:
        f, g, node = heapq.heappop(open_heap)
        if node == goal:
            path = [node]
            while node in came_from:
                node = came_from[node]
                path.append(node)
            return path[::-1]
        r, c = node
        for nr, nc in ((r+1, c), (r-1, c), (r, c+1), (r, c-1)):
            if 0 <= nr < len(grid) and 0 <= nc < len(grid[0]) and grid[nr][nc] != "#":
                ng = g + 1
                if ng < g_cost.get((nr, nc), float("inf")):
                    g_cost[(nr, nc)] = ng
                    came_from[(nr, nc)] = node
                    heapq.heappush(open_heap, (ng + h((nr, nc)), ng, (nr, nc)))
    return None

grid = ["....#...",
        ".##.#.#.",
        "....#.#.",
        ".#....#.",
        "...##..."]
print(astar(grid, (0, 0), (4, 7)))
`,
      rs: R`
use std::cmp::Reverse;
use std::collections::{BinaryHeap, HashMap};

type P = (i32, i32);

fn astar(grid: &[&str], start: P, goal: P) -> Option<Vec<P>> {
    let h = |p: P| (p.0 - goal.0).abs() + (p.1 - goal.1).abs();
    let rows = grid.len() as i32;
    let cols = grid[0].len() as i32;
    let mut open = BinaryHeap::new();          // max-heap, so wrap in Reverse
    open.push(Reverse((h(start), 0, start)));
    let mut came: HashMap<P, P> = HashMap::new();
    let mut g_cost: HashMap<P, i32> = HashMap::from([(start, 0)]);

    while let Some(Reverse((_f, g, node))) = open.pop() {
        if node == goal {
            let mut path = vec![node];
            let mut cur = node;
            while let Some(&prev) = came.get(&cur) { path.push(prev); cur = prev; }
            path.reverse();
            return Some(path);
        }
        for (dr, dc) in [(1, 0), (-1, 0), (0, 1), (0, -1)] {
            let (nr, nc) = (node.0 + dr, node.1 + dc);
            if nr < 0 || nc < 0 || nr >= rows || nc >= cols { continue; }
            if grid[nr as usize].as_bytes()[nc as usize] == b'#' { continue; }
            let ng = g + 1;
            if ng < *g_cost.get(&(nr, nc)).unwrap_or(&i32::MAX) {
                g_cost.insert((nr, nc), ng);
                came.insert((nr, nc), node);
                open.push(Reverse((ng + h((nr, nc)), ng, (nr, nc))));
            }
        }
    }
    None
}

fn main() {
    let grid = ["....#...", ".##.#.#.", "....#.#.", ".#....#.", "...##..."];
    println!("{:?}", astar(&grid, (0, 0), (4, 7)));
}
` },
    { title: "ELIZA in 20 lines: why pattern matching is not understanding", intro: "A tiny ELIZA shows the 'ELIZA effect': people project understanding onto fluent text. Keep this in mind when you evaluate LLMs; fluency is not correctness.",
      py: R`
import re, random
RULES = [
    (r"I need (.*)", ["Why do you need {0}?", "Would it really help you to get {0}?"]),
    (r"I am (.*)",   ["How long have you been {0}?", "Why do you think you are {0}?"]),
    (r"(.*) mother(.*)", ["Tell me more about your family."]),
    (r"(.*)\?",      ["Why do you ask that?", "What do you think?"]),
    (r"(.*)",        ["Please go on.", "I see. And how does that make you feel?"]),
]
def eliza(text):
    for pattern, answers in RULES:
        m = re.match(pattern, text.strip(), re.I)
        if m:
            return random.choice(answers).format(*m.groups())
print(eliza("I am worried about my exam"))
`,
      rs: R`
// Cargo.toml: regex = "1"
use regex::Regex;

fn eliza(text: &str) -> String {
    let rules: Vec<(&str, &str)> = vec![
        (r"(?i)^I need (.*)", "Why do you need $1?"),
        (r"(?i)^I am (.*)", "How long have you been $1?"),
        (r"(?i).*mother.*", "Tell me more about your family."),
        (r".*\?$", "Why do you ask that?"),
        (r".*", "Please go on."),
    ];
    for (pat, reply) in rules {
        let re = Regex::new(pat).unwrap();
        if re.is_match(text) {
            return re.replace(text, reply).to_string();
        }
    }
    unreachable!()
}

fn main() { println!("{}", eliza("I am worried about my exam")); }
` },
  ],
  syntax: [
    ["Priority queue", "heapq.heappush(h, x)", "BinaryHeap::push(Reverse(x))", "Python's heapq is a min-heap; Rust's BinaryHeap is a max-heap, so wrap in <code>Reverse</code>."],
    ["Dictionary", "d = {}; d.get(k, default)", "HashMap::new(); d.get(&k).unwrap_or(&default)", "Rust returns <code>Option</code>; you must handle the missing case."],
    ["Optional result", "return None", "Option<T> / None", "Rust has no null; <code>Option</code> forces handling."],
    ["while-let", "while heap: x = heappop(heap)", "while let Some(x) = heap.pop() {}", "Pattern-matching loop ends when <code>pop</code> returns None."],
  ],
  scenario: R`<div class="who">Scenario · AI engineer at a warehouse robotics company</div>
<p>Your robots must route through aisles that change as pallets move. A pure neural policy sometimes walks into walls; a pure A* planner is slow when the warehouse is large because Manhattan distance is a weak heuristic around obstacles. The 2026 answer combines both: a small neural network predicts a better cost-to-go <code>h(n)</code> from a map image (learned heuristic), and A* guarantees validity and collision-free paths. An LLM agent sits on top, turning "move all urgent orders to dock 3 before 5 pm" into goals. You use search for guarantees, learning for intuition, and language models for intent.</p>`,
  why: [
    ["Why did Turing replace 'Can machines think?' with a behavioural test?", "<p>'Think' has no agreed definition, so the question cannot be settled. Behaviour can be observed and compared. This pragmatic move is why AI is judged by benchmarks and evaluations to this day, and also why critics argue benchmarks measure imitation, not understanding.</p>"],
    ["Why did symbolic AI dominate for 30 years and then stall?", "<p>It worked well in closed, well-defined worlds (logic puzzles, chess, theorem proving) where rules are complete. Real-world perception and language are full of ambiguity and exceptions that cannot be listed by hand (the 'knowledge acquisition bottleneck'). Learning from data scales; hand-writing rules does not.</p>"],
    ["Why does A* need an admissible heuristic to be optimal?", "<p>If h never overestimates, then when the goal is popped from the queue no unexplored path can be cheaper, because every other frontier node already has f = g + h ≤ its true total cost, and those f values are at least the goal's cost. Overestimating may make A* skip the true best path.</p>"],
    ["Why is the 'ELIZA effect' still relevant in 2026?", "<p>Users over-trust fluent systems. LLMs are vastly more capable than ELIZA, but they still produce confident, fluent errors (hallucinations). As an AI engineer you must design evaluation, grounding (RAG, citations) and UX that calibrate trust.</p>"],
  ],
  side: [
    { t: "LISP and the history of AI languages", d: "LISP (1958) → Prolog (1972, logic programming) → Python (NumPy 2006, PyTorch 2016) → Mojo/Rust for performance. Each era's language matched its paradigm." },
    { t: "Game trees: minimax and alpha-beta", d: "Search for two-player games; Deep Blue (1997) beat Kasparov with alpha-beta search on custom chips and a hand-tuned evaluation." },
    { t: "Chinese Room argument (Searle, 1980)", d: "Philosophical counter to the Turing test: syntax manipulation is not semantics. Useful for debates on whether LLMs understand." },
  ],
});

ATLAS.add({
  id: "perceptron", era: "foundations", year: 1958, date: "1958 · 1969", major: true,
  title: "The perceptron learns, then the XOR critique freezes the field",
  short: "Rosenblatt builds a machine that learns its own weights from errors; Minsky and Papert prove single-layer perceptrons cannot compute XOR, contributing to the first AI winter.",
  tags: ["perceptron", "learning rule", "AI winter"],
  summary: "Frank Rosenblatt's perceptron was the first neuron that <b>learned its weights from examples</b>, with a convergence proof. It was hyped by the New York Times as the embryo of a computer that would 'walk, talk, see, write, reproduce itself and be conscious'. In 1969 Minsky and Papert's book <i>Perceptrons</i> rigorously showed what one layer cannot do, and funding for neural networks largely dried up for over a decade.",
  learn: R`
<h2>The perceptron learning rule</h2>
<p>Take the M-P neuron but let the weights be real numbers and add a bias: <code>ŷ = step(w·x + b)</code>. For each training example with label <code>y ∈ {0,1}</code>:</p>
<div class="callout"><span class="label">Perceptron update</span><code>w ← w + η (y − ŷ) x</code> and <code>b ← b + η (y − ŷ)</code>. If the prediction is right, nothing changes. If it said 0 but should say 1, add the input to the weights (pull the boundary toward it). If it said 1 but should say 0, subtract it.</div>
<p>This is <mark>error-driven learning</mark>, the conceptual ancestor of gradient descent. The <b>perceptron convergence theorem</b> (Novikoff 1962) proves that if the data are linearly separable with margin γ and all inputs have norm ≤ R, the algorithm makes at most <code>(R/γ)²</code> mistakes, then stops. A real guarantee, rare in AI.</p>
<h2>The Mark I Perceptron</h2>
<p>Rosenblatt built hardware: a 20×20 grid of photocells (400 pixels) wired randomly to "association units", with weights stored in motor-driven potentiometers. It learned to tell simple shapes apart. It was the first <b>trainable pattern recogniser</b>.</p>
<h2>What one layer cannot do</h2>
<p>A perceptron's decision boundary is a hyperplane. Minsky and Papert showed formally that single-layer perceptrons cannot compute <b>XOR</b> or <b>parity</b>, and cannot decide whether a figure is <b>connected</b> without units that see the whole image. They knew multi-layer networks could represent these functions, but there was <b>no known way to train the hidden layers</b>. The book's pessimism, plus Lighthill's 1973 report in the UK, contributed to cuts in funding: the <b>first AI winter</b>.</p>
<h2>The lesson in hindsight</h2>
<p>The real blocker was not the perceptron, it was the missing training algorithm for hidden layers. Backpropagation (1970 Linnainmaa as reverse-mode differentiation, 1974 Werbos, popularised 1986 by Rumelhart, Hinton &amp; Williams) solved it. Use the interactive demo below: the perceptron solves AND and OR in a few epochs but loops forever on XOR.</p>
<h2>Perceptron vs logistic regression vs SVM</h2>
<table><thead><tr><th></th><th>Perceptron (1958)</th><th>Logistic regression</th><th>SVM (1995)</th></tr></thead><tbody>
<tr><td>Output</td><td>Hard 0/1</td><td>Probability via sigmoid</td><td>Sign of margin</td></tr>
<tr><td>Learns from</td><td>Mistakes only</td><td>Every example (log-loss gradient)</td><td>Points near the boundary (support vectors)</td></tr>
<tr><td>Which line?</td><td>Any separating line</td><td>Max likelihood line</td><td>Max-margin line (best generalisation)</td></tr>
<tr><td>Non-separable data</td><td>Never converges</td><td>Converges</td><td>Soft margin + kernels</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Learning from errors with a convergence guarantee.</b> The perceptron rule is the first instance of 'update weights proportional to error × input', which is exactly the gradient of a loss for a linear model.",
    "<b>Representational limits made precise.</b> Minsky and Papert's analysis showed depth matters, an insight that took until 1986 (backprop) and 2012 (AlexNet) to be fully exploited.",
  ],
  papers: [
    { title: "The Perceptron: A Probabilistic Model for Information Storage and Organization in the Brain", authors: "F. Rosenblatt", venue: "Psychological Review 65(6)", year: 1958, url: "https://psycnet.apa.org/record/1959-09865-001",
      core: ["Sensory (S), association (A) and response (R) units", "Random fixed S→A connections, learned A→R weights", "Reinforcement-style weight changes based on correct/incorrect response", "Probabilistic analysis of storage capacity"],
      helped: "Introduced trainable neural networks and the idea of learning from labelled examples." },
    { title: "Perceptrons: An Introduction to Computational Geometry", authors: "M. Minsky, S. Papert", venue: "MIT Press (book)", year: 1969, url: "https://mitpress.mit.edu/9780262630221/perceptrons/",
      core: ["Order of a predicate: how many inputs a unit must see", "Parity and connectedness require global (high-order) units", "XOR is not linearly separable", "Discussion (later debated) of multi-layer networks' prospects"],
      helped: "Made the limits of shallow networks rigorous. Shifted funding to symbolic AI; neural work continued quietly (Grossberg, Fukushima, Kohonen, Werbos)." },
    { title: "On Convergence Proofs for Perceptrons", authors: "A. Novikoff", venue: "Symposium on Mathematical Theory of Automata", year: 1962, url: "https://cs.uwaterloo.ca/~y328yu/classics/novikoff.pdf",
      core: ["Mistake bound (R/γ)² for linearly separable data", "Margin γ as the key quantity, foreshadowing SVMs"],
      helped: "Gave learning theory its first clean result; 'margin' became central to SVMs and generalisation theory." },
  ],
  diagrams: [
    { svg: D.flow([["x₁", "x₂", "1 (bias)"], { t: "w·x + b", c: "acc" }, { t: "step()", s: "0 or 1" }, { t: "ŷ" }, { t: "error = y − ŷ", s: "update w += η·err·x", c: "hi" }], { loop: "learning loop" }), caption: "Perceptron: compute, compare with the label, nudge the weights. Replace step() with sigmoid and the update becomes logistic regression's gradient." },
    { svg: D.raw(520, 230, (id) => {
        const pt = (x, y, on) => `<circle cx="${x}" cy="${y}" r="9" style="fill:${on ? "var(--series-1)" : "var(--surface-1)"};stroke:var(--series-1);stroke-width:2"/>`;
        let s = `<text x="120" y="18" class="dg-text" text-anchor="middle">AND: one line works</text><text x="390" y="18" class="dg-text" text-anchor="middle">XOR: no single line</text>`;
        s += pt(50, 190, 0) + pt(190, 190, 0) + pt(50, 50, 0) + pt(190, 50, 1) + `<line x1="90" y1="30" x2="230" y2="140" style="stroke:var(--hl);stroke-width:2"/>`;
        s += pt(320, 190, 0) + pt(460, 190, 1) + pt(320, 50, 1) + pt(460, 50, 0) + `<line x1="290" y1="140" x2="490" y2="100" style="stroke:var(--series-8);stroke-width:2;stroke-dasharray:6 5"/>`;
        s += `<text x="120" y="218" class="dg-sub" text-anchor="middle">filled = output 1</text><text x="390" y="218" class="dg-sub" text-anchor="middle">any line misclassifies at least one point</text>`;
        return s; }, "AND vs XOR separability"), caption: "Linear separability: AND's single 'on' corner can be cut off by one line; XOR's two 'on' corners are diagonal, so a single perceptron cannot separate them." },
  ],
  demo: {
    title: "train a perceptron on AND, OR and XOR",
    html: R`<p class="small">Pick a dataset and press Train. Watch the line (decision boundary). On XOR it never stops making mistakes, which is exactly Minsky and Papert's point.</p>
<div class="controls"><label>Dataset <select id="pdata"><option>AND</option><option>OR</option><option>XOR</option><option value="CLOUD">Random separable cloud</option></select></label>
<label>Learning rate η <input id="plr" type="range" min="0.01" max="1" step="0.01" value="0.2"> <span id="plrv">0.2</span></label>
<button id="ptrain">Train 1 epoch</button><button class="ghost" id="prun">Run 50 epochs</button><button class="ghost" id="preset">Reset</button></div>
<canvas id="pcanvas" width="420" height="320" style="background:var(--surface-2);border-radius:10px"></canvas>
<div class="mono" id="plog" style="margin-top:8px"></div>`,
    mount(root) {
      const cv = root.querySelector("#pcanvas"), ctx = cv.getContext("2d"), log = root.querySelector("#plog");
      let w, b, data, epoch;
      const gates = { AND: [0, 0, 0, 1], OR: [0, 1, 1, 1], XOR: [0, 1, 1, 0] };
      const css = (v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
      function reset() {
        const k = root.querySelector("#pdata").value;
        if (k === "CLOUD") {
          data = []; for (let i = 0; i < 40; i++) { const x = Math.random(), y = Math.random(); if (Math.abs(y - (0.3 + 0.5 * x)) < 0.06) continue; data.push([x, y, y > 0.3 + 0.5 * x ? 1 : 0]); }
        } else data = [[0, 0], [0, 1], [1, 0], [1, 1]].map(([x, y], i) => [x * 0.8 + 0.1, y * 0.8 + 0.1, gates[k][i]]);
        w = [Math.random() - 0.5, Math.random() - 0.5]; b = 0; epoch = 0; draw(); log.textContent = "epoch 0 · press Train";
      }
      const px = (x) => x * cv.width, py = (y) => cv.height - y * cv.height;
      function draw() {
        ctx.clearRect(0, 0, cv.width, cv.height);
        // boundary w0 x + w1 y + b = 0
        ctx.strokeStyle = css("--hl"); ctx.lineWidth = 2; ctx.beginPath();
        if (Math.abs(w[1]) > 1e-6) { ctx.moveTo(px(0), py(-b / w[1])); ctx.lineTo(px(1), py((-b - w[0]) / w[1])); }
        else if (Math.abs(w[0]) > 1e-6) { ctx.moveTo(px(-b / w[0]), py(0)); ctx.lineTo(px(-b / w[0]), py(1)); }
        ctx.stroke();
        data.forEach(([x, y, l]) => { ctx.beginPath(); ctx.arc(px(x), py(y), 9, 0, 7); ctx.fillStyle = l ? css("--series-1") : css("--surface-1"); ctx.fill(); ctx.strokeStyle = css("--series-1"); ctx.lineWidth = 2; ctx.stroke(); });
      }
      function trainEpoch() {
        const lr = +root.querySelector("#plr").value; let errs = 0;
        data.forEach(([x, y, l]) => { const yh = w[0] * x + w[1] * y + b >= 0 ? 1 : 0; const e = l - yh; if (e) { errs++; w[0] += lr * e * x; w[1] += lr * e * y; b += lr * e; } });
        epoch++; draw();
        log.textContent = `epoch ${epoch} · mistakes this epoch: ${errs} · w = [${w[0].toFixed(2)}, ${w[1].toFixed(2)}], b = ${b.toFixed(2)}` + (errs === 0 ? "  ✓ converged" : "");
        return errs;
      }
      root.querySelector("#ptrain").onclick = trainEpoch;
      root.querySelector("#prun").onclick = () => { for (let i = 0; i < 50; i++) if (!trainEpoch()) break; };
      root.querySelector("#preset").onclick = reset;
      root.querySelector("#pdata").onchange = reset;
      root.querySelector("#plr").oninput = (e) => (root.querySelector("#plrv").textContent = e.target.value);
      reset();
    },
  },
  code: [
    { title: "Perceptron from scratch", intro: "The whole algorithm is five lines inside the loop. Notice the Rust version stores data as a fixed-size array of tuples; Rust's ownership rules mean <code>w</code> must be declared <code>mut</code> to be updated.",
      py: R`
import numpy as np

def train_perceptron(X, y, lr=0.1, epochs=100):
    w = np.zeros(X.shape[1]); b = 0.0
    for epoch in range(epochs):
        mistakes = 0
        for xi, yi in zip(X, y):
            y_hat = 1 if xi @ w + b >= 0 else 0
            err = yi - y_hat
            if err != 0:
                w += lr * err * xi
                b += lr * err
                mistakes += 1
        if mistakes == 0:
            print(f"converged after {epoch + 1} epochs")
            return w, b
    print("did NOT converge (data not linearly separable?)")
    return w, b

X = np.array([[0, 0], [0, 1], [1, 0], [1, 1]], dtype=float)
train_perceptron(X, np.array([0, 0, 0, 1]))   # AND -> converges
train_perceptron(X, np.array([0, 1, 1, 0]))   # XOR -> never converges
`,
      rs: R`
fn train(x: &[[f64; 2]], y: &[i32], lr: f64, epochs: usize) -> ([f64; 2], f64, bool) {
    let mut w = [0.0_f64; 2];
    let mut b = 0.0_f64;
    for _ in 0..epochs {
        let mut mistakes = 0;
        for (xi, &yi) in x.iter().zip(y) {
            let y_hat = if w[0] * xi[0] + w[1] * xi[1] + b >= 0.0 { 1 } else { 0 };
            let err = (yi - y_hat) as f64;
            if err != 0.0 {
                w[0] += lr * err * xi[0];
                w[1] += lr * err * xi[1];
                b += lr * err;
                mistakes += 1;
            }
        }
        if mistakes == 0 { return (w, b, true); }
    }
    (w, b, false)
}

fn main() {
    let x = [[0.0, 0.0], [0.0, 1.0], [1.0, 0.0], [1.0, 1.0]];
    println!("AND: {:?}", train(&x, &[0, 0, 0, 1], 0.1, 100));
    println!("XOR: {:?}", train(&x, &[0, 1, 1, 0], 0.1, 100)); // converged = false
}
` },
    { title: "Fix XOR with a feature (the kernel idea)", intro: "Add the product feature <code>x₁·x₂</code> and XOR becomes linearly separable in 3-D. This trick, mapping data to a richer feature space, is the heart of kernel SVMs (1990s) and, in a learned form, of every hidden layer in a neural network.",
      py: R`
X3 = np.c_[X, X[:, 0] * X[:, 1]]        # [x1, x2, x1*x2]
w, b = train_perceptron(X3, np.array([0, 1, 1, 0]))
print(w, b)   # e.g. [ 0.1  0.1 -0.2] -0.0  -> x1 + x2 - 2*x1*x2 > 0 is XOR
`,
      rs: R`
// Same trick in Rust: extend each input with x1*x2 and train a 3-weight perceptron.
let x3: Vec<[f64; 3]> = x.iter().map(|v| [v[0], v[1], v[0] * v[1]]).collect();
` },
  ],
  scenario: R`<div class="who">Scenario · fraud analyst building a first model</div>
<p>You have two features per card transaction: amount (scaled) and distance from home (scaled). Fraud is mostly "large amount AND far away". A linear model (perceptron or logistic regression) separates this well. Then a new fraud ring appears doing <i>small</i> purchases <i>far</i> away and <i>large</i> purchases <i>close</i> to home: an XOR-like pattern. Your linear model's accuracy collapses. Two fixes: engineer an interaction feature (amount × distance), or move to a model that learns its own features (a gradient-boosted tree or a small neural network). Recognising "my data is not linearly separable" is a daily skill.</p>`,
  why: [
    ["Why does the perceptron only update on mistakes, and what does that cost?", "<p>Its loss is zero when correct, so there is no signal. It stops at the first separating line, which may sit very close to some points and generalise poorly. Logistic regression and SVMs keep pushing for confidence or margin, giving more robust boundaries.</p>"],
    ["Why is the 'margin' γ in the convergence theorem so important?", "<p>A big margin means the classes are far apart relative to the data's size R, so few mistakes are needed. Margin also predicts generalisation: SVMs explicitly maximise it. In LLM alignment, DPO's loss also pushes a 'margin' between preferred and rejected responses.</p>"],
    ["Why did the XOR result hurt the whole field even though multi-layer networks could solve XOR?", "<p>Without a way to train hidden layers, multi-layer networks were a theoretical curiosity. Funders read the book as 'neural networks are a dead end', and money moved to symbolic AI. Science is social: a credible negative result can stall a direction for a decade.</p>"],
    ["Why are hidden layers equivalent to 'learned features'?", "<p>Each hidden unit computes a non-linear function of the inputs, which the next layer then uses as a feature. Adding <code>x₁·x₂</code> by hand fixed XOR; a hidden layer can discover such features automatically from data.</p>"],
  ],
  side: [
    { t: "AI winters", d: "First winter ~1974–1980 (Lighthill report, perceptron critique, DARPA cuts). Second ~1987–1993 (collapse of LISP machine market and expert systems). Lesson: hype cycles are real; build things that work." },
    { t: "Adaline and the delta rule (Widrow & Hoff, 1960)", d: "Like the perceptron but trained on the linear output with squared error: the first use of gradient descent (LMS) in neural nets. Still used in adaptive filters and modems." },
    { t: "Linear algebra you need now", d: "Dot product, hyperplanes, norms, projections. Gilbert Strang's MIT 18.06 or '3Blue1Brown: Essence of Linear Algebra' are the best starts." },
  ],
});
})();
