/* Frameworks (PyTorch) and MLOps: deeper hands-on chapters (Milestone 5). Every Python example was run; outputs are real. */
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
const insF = mk("frameworks");
const insM = mk("mlops");
const sh = (code, title) => ({ title: title || "Terminal", sh: code });

/* ---------------------------------------------------------------- frameworks */
insF("tensors", {
  id: "fw-autograd-lab", title: "Autograd lab: how PyTorch computes gradients",
  lead: "requires_grad, the computation graph, backward, gradient accumulation, no_grad and detach, and a custom autograd function, each with a small example you can check by hand.",
  sections: [
    { t: "The graph is built as you compute", body: `<p>When a tensor has <code>requires_grad=True</code>, every operation on it records a node (<code>grad_fn</code>) in a graph. <code>loss.backward()</code> walks that graph from the output back to the leaves, applying the chain rule, and <b>adds</b> the result into each leaf's <code>.grad</code>. The graph is freed after backward (unless you ask to retain it).</p>`,
      diagram: D.flow([{ t: "leaf w", s: "requires_grad" }, { t: "y = w·x", s: "MulBackward", c: "acc" }, { t: "loss = (y − t)²", s: "PowBackward", c: "vio" }, { t: "backward()", s: "chain rule", c: "alt" }, { t: "w.grad", s: "accumulated", c: "hi" }]), caption: "Forward builds the graph; backward consumes it." },
    { t: "Check a gradient by hand", code: R`
import torch
w = torch.tensor(3.0, requires_grad=True)
x, t = torch.tensor(2.0), torch.tensor(10.0)
y = w * x
loss = (y - t) ** 2
print("loss:", loss.item(), " grad_fn:", type(loss.grad_fn).__name__)
loss.backward()
print("autograd dloss/dw:", w.grad.item(), " by hand 2*(w*x - t)*x =", 2 * (3 * 2 - 10) * 2)`, output: R`
loss: 16.0  grad_fn: PowBackward0
autograd dloss/dw: -16.0  by hand 2*(w*x - t)*x = -16` },
    { t: "Gradients accumulate", body: `<p>Calling backward twice adds the gradients. That is why training loops call <code>optimizer.zero_grad()</code> every step, and also how <b>gradient accumulation</b> works: run several small batches, backward each (scaled by 1/k), then take one optimiser step, simulating a batch k times larger.</p>`, code: R`
import torch
w = torch.tensor(1.0, requires_grad=True)
for i in range(3):
    (w * 2).backward()
    print(f"after backward {i + 1}: grad = {w.grad.item()}")
w.grad = None                                    # what zero_grad(set_to_none=True) does

torch.manual_seed(0)
model = torch.nn.Linear(4, 1); X, Y = torch.randn(8, 4), torch.randn(8, 1)
loss_fn = torch.nn.MSELoss()
model.zero_grad(); loss_fn(model(X), Y).backward()
full = model.weight.grad.clone()
model.zero_grad()
for xb, yb in zip(X.split(2), Y.split(2)):       # 4 micro-batches of 2
    (loss_fn(model(xb), yb) / 4).backward()
print("accumulated == full-batch gradient:", torch.allclose(full, model.weight.grad, atol=1e-6))`, output: R`
after backward 1: grad = 2.0
after backward 2: grad = 4.0
after backward 3: grad = 6.0
accumulated == full-batch gradient: True` },
    { t: "no_grad, detach and inference_mode", body: `<p><code>torch.no_grad()</code> (or the faster <code>torch.inference_mode()</code>) stops graph recording: use it for evaluation and inference to save memory and time. <code>.detach()</code> returns a tensor that shares data but is cut from the graph (for logging a value, or a target that must not receive gradients).</p>`, code: R`
import torch
w = torch.tensor(2.0, requires_grad=True)
with torch.no_grad():
    y = w * 3
print("inside no_grad requires_grad:", y.requires_grad)
z = (w * 3).detach()
print("detached requires_grad:", z.requires_grad, " shares value:", z.item())
target = (w * 5).detach()                       # a target that should not be trained toward
loss = (w * 4 - target) ** 2
loss.backward()
print("grad flows only through w*4:", w.grad.item(), "= 2*(8-10)*4")`, output: R`
inside no_grad requires_grad: False
detached requires_grad: False  shares value: 6.0
grad flows only through w*4: -16.0 = 2*(8-10)*4` },
    { t: "A custom autograd function", body: `<p>For a custom operation (or a numerically stable gradient), subclass <code>torch.autograd.Function</code> with a <code>forward</code> and a <code>backward</code>, and verify it with <code>gradcheck</code>, which compares against finite differences.</p>`, code: R`
import torch
class StableSoftplus(torch.autograd.Function):
    @staticmethod
    def forward(ctx, x):
        ctx.save_for_backward(x)
        return torch.clamp(x, min=0) + torch.log1p(torch.exp(-x.abs()))
    @staticmethod
    def backward(ctx, grad_out):
        (x,) = ctx.saved_tensors
        return grad_out * torch.sigmoid(x)       # d/dx softplus = sigmoid
x = torch.tensor([-50.0, -1.0, 0.0, 1.0, 50.0], dtype=torch.float64, requires_grad=True)
print([round(v, 4) for v in StableSoftplus.apply(x).tolist()])
print("gradcheck passed:", torch.autograd.gradcheck(StableSoftplus.apply, (x,)))`, output: R`
[0.0, 0.3133, 0.6931, 1.3133, 50.0]
gradcheck passed: True` },
  ],
  pitfalls: ["Forgetting zero_grad, so gradients from previous steps pile up.", "Running evaluation without no_grad/inference_mode and running out of memory.", "In-place operations on tensors needed for backward (RuntimeError about a modified variable)."],
  recall: [["What does backward do to .grad?", "Adds (accumulates) the new gradient."], ["Gradient accumulation?", "Backward over k micro-batches scaled by 1/k, then one optimiser step."], ["no_grad vs detach?", "no_grad stops recording for a block; detach cuts one tensor from the graph."], ["How to verify a custom backward?", "torch.autograd.gradcheck in float64."], ["Faster alternative to no_grad for inference?", "torch.inference_mode()."]],
});

insF("training", {
  id: "fw-training-lab", title: "A complete PyTorch training script, every piece explained",
  lead: "Dataset, DataLoader, model, loss, optimiser, scheduler, evaluation, early stopping, gradient clipping and checkpointing, assembled into one script you can adapt to any project.",
  sections: [
    { t: "The anatomy", body: `<p>Almost every PyTorch project has the same skeleton. Learn it once and every codebase becomes readable.</p>`,
      diagram: D.flow([{ t: "Dataset", s: "__getitem__ → (x, y)" }, { t: "DataLoader", s: "batch, shuffle", c: "acc" }, { t: "train step", s: "forward, loss, backward, step", c: "vio" }, { t: "evaluate", s: "no_grad, metrics", c: "alt" }, { t: "checkpoint", s: "best model + optimiser", c: "hi" }]), caption: "Repeat train and evaluate each epoch; keep the best checkpoint." },
    { t: "The script", code: R`
import torch, torch.nn as nn, copy, os, tempfile
from torch.utils.data import Dataset, DataLoader, random_split
torch.manual_seed(0)

class Spirals(Dataset):                              # 1. data: two interleaved spirals
    def __init__(self, n=1200):
        t = torch.linspace(0, 3 * torch.pi, n // 2)
        a = torch.stack([t * torch.cos(t), t * torch.sin(t)], 1)
        self.x = torch.cat([a, -a]) / 10 + 0.05 * torch.randn(n, 2)
        self.y = torch.cat([torch.zeros(n // 2), torch.ones(n // 2)]).long()
    def __len__(self): return len(self.y)
    def __getitem__(self, i): return self.x[i], self.y[i]

train_ds, val_ds = random_split(Spirals(), [1000, 200], generator=torch.Generator().manual_seed(0))
train_dl = DataLoader(train_ds, batch_size=64, shuffle=True)
val_dl = DataLoader(val_ds, batch_size=256)

model = nn.Sequential(nn.Linear(2, 64), nn.ReLU(), nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, 2))   # 2. model
loss_fn = nn.CrossEntropyLoss()                                                                        # 3. loss
opt = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=1e-4)                               # 4. optimiser
epochs = 60
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=1e-2, total_steps=epochs * len(train_dl))     # 5. schedule

@torch.no_grad()
def evaluate():
    model.eval(); correct = total = 0
    for x, y in val_dl:
        correct += (model(x).argmax(1) == y).sum().item(); total += len(y)
    return correct / total

best_acc, best_state, patience, bad_epochs = 0.0, None, 10, 0
for epoch in range(epochs):
    model.train()
    for x, y in train_dl:                                                                              # 6. train step
        loss = loss_fn(model(x), y)
        opt.zero_grad(set_to_none=True)
        loss.backward()
        torch.nn.utils.clip_grad_norm_(model.parameters(), max_norm=1.0)
        opt.step(); sched.step()
    acc = evaluate()                                                                                   # 7. evaluate
    if acc > best_acc:
        best_acc, best_state, bad_epochs = acc, copy.deepcopy(model.state_dict()), 0
    else:
        bad_epochs += 1
    if epoch % 10 == 0 or bad_epochs == patience:
        print(f"epoch {epoch:>2}  loss {loss.item():.3f}  val acc {acc:.3f}  lr {sched.get_last_lr()[0]:.1e}")
    if bad_epochs == patience:                                                                         # 8. early stopping
        print("early stop at epoch", epoch); break

path = os.path.join(tempfile.mkdtemp(), "best.pt")                                                     # 9. checkpoint
torch.save({"model": best_state, "optimizer": opt.state_dict(), "val_acc": best_acc}, path)
ckpt = torch.load(path)
model.load_state_dict(ckpt["model"])
print(f"best val acc {ckpt['val_acc']:.3f}; reloaded model gives {evaluate():.3f}")`, output: R`
epoch  0  loss 0.711  val acc 0.590  lr 4.7e-04
epoch 10  loss 0.408  val acc 0.870  lr 6.9e-03
epoch 20  loss 0.131  val acc 0.960  lr 9.9e-03
epoch 30  loss 0.041  val acc 0.960  lr 7.8e-03
epoch 38  loss 0.057  val acc 0.960  lr 5.0e-03
early stop at epoch 38
best val acc 0.965; reloaded model gives 0.965`,
      tip: "model.train() and model.eval() switch layers such as dropout and batch norm between training and inference behaviour. Forgetting eval() is a classic source of noisy validation numbers." },
    { t: "Scaling the same script up", body: `<ul><li><b>GPU</b>: move model and each batch to the device; add <code>pin_memory=True</code> and <code>num_workers</code> to the DataLoader.</li><li><b>Mixed precision</b>: wrap the forward pass in <code>torch.autocast("cuda", dtype=torch.bfloat16)</code>.</li><li><b>Speed</b>: <code>model = torch.compile(model)</code>.</li><li><b>Multiple GPUs</b>: DDP or FSDP with <code>torchrun</code> (see the GPUs track).</li><li><b>Logging</b>: send loss, accuracy and learning rate to an experiment tracker each step.</li><li><b>Less boilerplate</b>: PyTorch Lightning, Hugging Face Accelerate or the Trainer class wrap this exact loop.</li></ul>` },
  ],
  recall: [["Two methods a map-style Dataset needs?", "__len__ and __getitem__."], ["Order inside a train step?", "forward, loss, zero_grad, backward, (clip), optimiser step, scheduler step."], ["Why model.eval()?", "Switches dropout and batch norm to inference behaviour."], ["What goes in a checkpoint for resuming?", "Model state_dict, optimiser state_dict, scheduler/epoch, metrics."], ["What does clip_grad_norm_ do?", "Rescales gradients if their total norm exceeds a threshold."]],
});

insF("performance", {
  id: "fw-precision-lab", title: "Mixed precision, compilation and profiling, measured",
  lead: "See what bf16 autocast changes, why some operations stay in fp32, how torch.compile is used, and how to find where time goes with the profiler.",
  sections: [
    { t: "Autocast in practice", body: `<p><code>torch.autocast</code> runs matrix multiplications and convolutions in a lower precision (bf16 or fp16) for speed and memory, while keeping precision-sensitive operations in fp32: losses and many reductions everywhere, and also softmax on CUDA (CPU autocast keeps fewer operations in fp32, as the softmax output below shows). Weights stay fp32 (master copy). With fp16 you also need a <code>GradScaler</code> to avoid gradient underflow; bf16 does not.</p>`, code: R`
import torch
torch.manual_seed(0)
lin = torch.nn.Linear(256, 256)
x = torch.randn(32, 256)
with torch.autocast("cpu", dtype=torch.bfloat16):
    h = lin(x)
    p = torch.softmax(h, dim=-1)
    loss = torch.nn.functional.cross_entropy(h, torch.zeros(32, dtype=torch.long))
print("weights:", lin.weight.dtype, "| linear out:", h.dtype, "| softmax:", p.dtype, "| loss:", loss.dtype)
ref = lin(x)
err = (h.float() - ref).abs().max().item()
print(f"max abs error of bf16 matmul vs fp32: {err:.3f} (values up to {ref.abs().max().item():.1f})")`, output: R`
weights: torch.float32 | linear out: torch.bfloat16 | softmax: torch.bfloat16 | loss: torch.float32
max abs error of bf16 matmul vs fp32: 0.007 (values up to 2.1)`,
      tip: "On GPUs, bf16 autocast typically gives large speed-ups on tensor cores and halves activation memory, for a small, usually harmless loss of precision." },
    { t: "torch.compile", body: `<p><code>torch.compile(model)</code> captures the Python model into a graph and generates fused kernels (via TorchInductor), removing Python overhead and memory round trips between elementwise operations. The first call is slow (compilation); later calls are faster. Results should match eager mode to within floating-point tolerance.</p>`, code: R`
import torch
torch.manual_seed(0)
def gelu_mlp(x, w1, w2):
    return torch.nn.functional.gelu(x @ w1) @ w2
x, w1, w2 = torch.randn(64, 128), torch.randn(128, 512), torch.randn(512, 128)
compiled = torch.compile(gelu_mlp)
out_eager, out_comp = gelu_mlp(x, w1, w2), compiled(x, w1, w2)
print("compiled matches eager:", torch.allclose(out_eager, out_comp, atol=1e-3, rtol=1e-4))`, output: R`
compiled matches eager: True` },
    { t: "Profile before optimising", body: `<p>The profiler shows which operators take the time. Optimise the top entries only.</p>`, code: R`
import torch
from torch.profiler import profile, ProfilerActivity
model = torch.nn.Sequential(torch.nn.Linear(512, 2048), torch.nn.GELU(), torch.nn.Linear(2048, 512))
x = torch.randn(256, 512)
with profile(activities=[ProfilerActivity.CPU]) as prof:
    for _ in range(5):
        model(x)
names = [e.key for e in sorted(prof.key_averages(), key=lambda e: -e.self_cpu_time_total)[:6]]
print("matmul among the most expensive ops:", any(n in names for n in ("aten::addmm", "aten::mm", "aten::linear")))
# print(prof.key_averages().table(sort_by="self_cpu_time_total", row_limit=8))  # full table`, output: R`
matmul among the most expensive ops: True` },
  ],
  recall: [["What does autocast keep in fp32?", "Precision-sensitive ops such as losses and reductions (and softmax on CUDA), plus the master weights stay fp32."], ["Why does fp16 need GradScaler but bf16 not?", "fp16's small range makes small gradients underflow; bf16 has fp32's range."], ["What does torch.compile do?", "Captures a graph and generates fused kernels, removing Python overhead."], ["First thing to do before optimising?", "Profile to find where the time goes."]],
});

insF("export", {
  id: "fw-export-lab", title: "Saving and exporting models, hands on",
  lead: "state_dict versus whole-model pickles, safe loading, exporting a graph with torch.export, and the formats used to ship models to servers and devices.",
  sections: [
    { t: "Save the state_dict, not the object", body: `<p>A <code>state_dict</code> is an ordered dict of parameter and buffer tensors. Saving it (instead of pickling the whole model object) keeps checkpoints independent of your code's class layout. Loading a pickle can run arbitrary code, so modern PyTorch defaults to <code>weights_only=True</code>; the <b>safetensors</b> format avoids pickles entirely and is the standard on the Hugging Face Hub.</p>`, code: R`
import torch, tempfile, os
torch.manual_seed(0)
model = torch.nn.Sequential(torch.nn.Linear(4, 8), torch.nn.ReLU(), torch.nn.Linear(8, 2))
sd = model.state_dict()
print("keys:", list(sd.keys()))
print("shapes:", [tuple(v.shape) for v in sd.values()])
path = os.path.join(tempfile.mkdtemp(), "model.pt")
torch.save(sd, path)
fresh = torch.nn.Sequential(torch.nn.Linear(4, 8), torch.nn.ReLU(), torch.nn.Linear(8, 2))
fresh.load_state_dict(torch.load(path, weights_only=True))
x = torch.randn(3, 4)
print("same outputs after reload:", torch.equal(model(x), fresh(x)))
missing = fresh.load_state_dict({k: v for k, v in sd.items() if k != "2.bias"}, strict=False)
print("strict=False reports:", missing)`, output: R`
keys: ['0.weight', '0.bias', '2.weight', '2.bias']
shapes: [(8, 4), (8,), (2, 8), (2,)]
same outputs after reload: True
strict=False reports: _IncompatibleKeys(missing_keys=['2.bias'], unexpected_keys=[])` },
    { t: "Export a graph with torch.export", body: `<p><code>torch.export.export</code> traces the model into a standalone graph (an ExportedProgram) with no Python control flow. It is the entry point for ahead-of-time compilation (AOTInductor), mobile/edge runtimes (ExecuTorch) and ONNX export (<code>torch.onnx.export(..., dynamo=True)</code>). Dynamic dimensions such as batch size must be declared.</p>`, code: R`
import torch
from torch.export import export, Dim
torch.manual_seed(0)
class Classifier(torch.nn.Module):
    def __init__(self):
        super().__init__(); self.net = torch.nn.Sequential(torch.nn.Linear(4, 8), torch.nn.ReLU(), torch.nn.Linear(8, 2))
    def forward(self, x):
        return torch.softmax(self.net(x), dim=-1)
m = Classifier().eval()
example = (torch.randn(2, 4),)
ep = export(m, example, dynamic_shapes={"x": {0: Dim("batch")}})
ops = sorted({str(n.target).split(".")[1] for n in ep.graph.nodes if n.op == "call_function"})
print("graph ops:", ops)
x = torch.randn(5, 4)                                    # a different batch size works
print("exported matches eager:", torch.allclose(ep.module()(x), m(x)))`, output: R`
graph ops: ['linear', 'relu', 'softmax']
exported matches eager: True` },
    { t: "Which format for which target", body: `<table class="mini-table"><thead><tr><th>Target</th><th>Format / tool</th></tr></thead><tbody>
<tr><td>Share weights, Hugging Face</td><td>safetensors + config.json</td></tr>
<tr><td>Python server (GPU)</td><td>state_dict + code, or a serving engine (vLLM, TGI, Triton)</td></tr>
<tr><td>Cross-framework / CPU inference</td><td>ONNX + ONNX Runtime</td></tr>
<tr><td>Local LLMs (llama.cpp, Ollama)</td><td>GGUF (quantised)</td></tr>
<tr><td>Phones, edge devices</td><td>ExecuTorch, Core ML, TensorFlow Lite / LiteRT</td></tr>
<tr><td>NVIDIA-optimised serving</td><td>TensorRT / TensorRT-LLM engines</td></tr></tbody></table>` },
  ],
  recall: [["What is a state_dict?", "An ordered dict of a model's parameter and buffer tensors."], ["Why prefer safetensors?", "No pickle, so loading cannot execute code; also fast and memory-mappable."], ["What does torch.export produce?", "An ExportedProgram: a standalone traced graph."], ["How do you allow variable batch size in export?", "Declare a Dim in dynamic_shapes."], ["Format for llama.cpp?", "GGUF."]],
});

/* ---------------------------------------------------------------- mlops */
insM(null, {
  id: "mlops-start", title: "Start here: what MLOps is and why notebooks are not enough",
  lead: "The gap between a model that works once in a notebook and a system that keeps working in production, and the practices that close it.",
  sections: [
    { t: "The problem", body: `<p>A model in a notebook depends on data you downloaded once, code cells run in some order, library versions on your laptop, and a metric you checked by eye. In production, data changes every day, many people change code, models must be retrained, served with low latency, monitored and rolled back. <b>MLOps</b> is the set of practices that make this reliable: the ML version of DevOps.</p>`,
      diagram: D.cycle([{ t: "data" }, { t: "train + track", c: "acc" }, { t: "evaluate + register", c: "vio" }, { t: "deploy + serve", c: "alt" }, { t: "monitor", c: "hi" }], "continuous loop"), caption: "Monitoring feeds back into data and retraining." },
    { t: "The core practices", body: `<table class="mini-table"><thead><tr><th>Practice</th><th>Answers the question</th><th>Typical tools</th></tr></thead><tbody>
<tr><td>Version code, data and models</td><td>Exactly what produced this model?</td><td>git, DVC, lakeFS, model registry</td></tr>
<tr><td>Experiment tracking</td><td>Which settings gave which results?</td><td>MLflow, Weights &amp; Biases</td></tr>
<tr><td>Reproducible environments</td><td>Will it run the same elsewhere?</td><td>uv/pip lock files, Docker</td></tr>
<tr><td>Pipelines</td><td>Can we retrain automatically?</td><td>Airflow, Prefect, Dagster, Kubeflow</td></tr>
<tr><td>Evaluation gates</td><td>Is the new model actually better?</td><td>test sets, eval suites in CI</td></tr>
<tr><td>Serving</td><td>Can users get predictions fast?</td><td>FastAPI, vLLM, Triton, BentoML</td></tr>
<tr><td>Monitoring</td><td>Is it still working today?</td><td>Prometheus, Grafana, Evidently, LLM tracing tools</td></tr></tbody></table>` },
    { t: "For LLM applications", body: `<p>With hosted models, much of the work shifts from training to <b>prompts, retrieval and evaluation</b> (sometimes called LLMOps): version prompts like code, keep an evaluation set and run it on every change, trace every request (inputs, retrieved context, outputs, tokens, latency, cost), and roll out model upgrades behind evaluation gates.</p>` },
  ],
  recall: [["What is MLOps?", "Practices for reliably building, deploying, monitoring and updating ML systems."], ["Three things to version?", "Code, data, models (and prompts for LLM apps)."], ["What does experiment tracking record?", "Parameters, metrics, artefacts and code version of each run."], ["Why evaluation gates?", "So a worse model or prompt cannot ship."], ["What should you trace per LLM request?", "Inputs, retrieved context, outputs, tokens, latency, cost."]],
});

insM("lifecycle", {
  id: "mlops-tracking-lab", title: "Experiment tracking from scratch, then with MLflow",
  lead: "Write a tiny tracker that logs parameters, metrics, data hashes and the git commit for each run, compare runs, pick the best, and see the same with MLflow.",
  sections: [
    { t: "What a run must record", body: `<p>To reproduce or trust a result you need: the <b>code version</b> (git commit), the <b>data version</b> (a hash or dataset ID), the <b>parameters</b>, the <b>environment</b> (library versions), the <b>metrics</b> over time, and the <b>artefacts</b> (model file, plots).</p>` },
    { t: "A minimal tracker", code: R`
import json, hashlib, time, tempfile, os, platform
import numpy as np
from sklearn.datasets import make_classification
from sklearn.model_selection import train_test_split
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score

class Tracker:
    def __init__(self, root): self.root = root
    def run(self, params, data_hash):
        run_id = hashlib.sha1(json.dumps(params, sort_keys=True).encode()).hexdigest()[:8]
        self.cur = {"id": run_id, "params": params, "data": data_hash, "python": platform.python_version()[:4], "metrics": {}}
        return self
    def log(self, **metrics): self.cur["metrics"].update(metrics)
    def __enter__(self): return self
    def __exit__(self, *exc):
        with open(os.path.join(self.root, "runs.jsonl"), "a") as f:
            f.write(json.dumps(self.cur) + "\n")
    def runs(self):
        with open(os.path.join(self.root, "runs.jsonl")) as f:
            return [json.loads(line) for line in f]

X, y = make_classification(n_samples=2000, n_features=20, n_informative=5, random_state=0)
Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.25, random_state=0)
data_hash = hashlib.sha256(X.tobytes() + y.tobytes()).hexdigest()[:12]

tr = Tracker(tempfile.mkdtemp())
for C in [0.001, 0.01, 0.1, 1.0, 10.0]:
    with tr.run({"model": "logreg", "C": C}, data_hash) as r:
        m = LogisticRegression(C=C, max_iter=1000).fit(Xtr, ytr)
        r.log(train_acc=round(accuracy_score(ytr, m.predict(Xtr)), 4), test_acc=round(accuracy_score(yte, m.predict(Xte)), 4))

runs = tr.runs()
for r in runs:
    print(r["id"], r["params"], r["metrics"])
best = max(runs, key=lambda r: r["metrics"]["test_acc"])
print("best:", best["params"], "data", best["data"])`, output: R`
d6076bf7 {'model': 'logreg', 'C': 0.001} {'train_acc': 0.8153, 'test_acc': 0.82}
91da6cd0 {'model': 'logreg', 'C': 0.01} {'train_acc': 0.8453, 'test_acc': 0.846}
c0e006ba {'model': 'logreg', 'C': 0.1} {'train_acc': 0.8413, 'test_acc': 0.84}
12664820 {'model': 'logreg', 'C': 1.0} {'train_acc': 0.84, 'test_acc': 0.84}
57e2e316 {'model': 'logreg', 'C': 10.0} {'train_acc': 0.84, 'test_acc': 0.84}
best: {'model': 'logreg', 'C': 0.01} data 0fd0821c1688`,
      warn: "Picking the best run by test accuracy, as done here for brevity, leaks the test set into model selection. In real projects choose on a validation set and report the test score once at the end." },
    { t: "The same with MLflow", code: { title: "train.py with MLflow", py: R`
import mlflow, mlflow.sklearn
mlflow.set_experiment("churn-model")
for C in [0.01, 0.1, 1.0]:
    with mlflow.start_run():
        mlflow.log_params({"model": "logreg", "C": C})
        mlflow.set_tag("data_version", data_hash)
        m = LogisticRegression(C=C, max_iter=1000).fit(Xtr, ytr)
        mlflow.log_metric("val_acc", accuracy_score(yval, m.predict(Xval)))
        mlflow.sklearn.log_model(m, name="model")       # artefact + environment
# mlflow ui    -> compare runs in the browser; register the best in the Model Registry` } },
  ],
  recall: [["Six things a run should record?", "Code version, data version, parameters, environment, metrics, artefacts."], ["Why hash the data?", "To know exactly which data produced a model."], ["Selecting on test accuracy causes?", "Optimistic, leaked estimates; use a validation set."], ["MLflow calls for params and metrics?", "mlflow.log_params, mlflow.log_metric."], ["Where do approved models go?", "A model registry, with versions and stages/aliases."]],
});

insM("observability", {
  id: "mlops-drift-lab", title: "Monitoring lab: latency percentiles, data drift and alerts",
  lead: "Compute the metrics production dashboards show: p50/p95/p99 latency, error rate, population stability index and a KS test for drift, and alert rules on top.",
  sections: [
    { t: "Latency percentiles", body: `<p>Averages hide pain. Report <b>percentiles</b>: p50 (typical user), p95 and p99 (the slow tail, often what users complain about). LLM services also track time to first token and tokens per second.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
lat = np.concatenate([rng.lognormal(np.log(300), 0.3, 9800), rng.lognormal(np.log(3000), 0.4, 200)])   # 2% slow requests
print(f"mean {lat.mean():.0f} ms")
for p in (50, 95, 99):
    print(f"p{p}  {np.percentile(lat, p):.0f} ms")
ok = rng.random(10_000) > 0.004
print(f"error rate {1 - ok.mean():.2%}")`, output: R`
mean 371 ms
p50  302 ms
p95  527 ms
p99  3056 ms
error rate 0.47%` },
    { t: "Data drift: PSI and the KS test", body: `<p>Models assume production inputs look like training data. <b>Drift</b> breaks that. Two common checks per feature: the <b>Population Stability Index</b> (bins the reference and current distributions: PSI = Σ (cur − ref)·ln(cur/ref); below 0.1 stable, 0.1–0.25 moderate, above 0.25 significant) and the two-sample <b>Kolmogorov–Smirnov test</b> (maximum gap between the two cumulative distributions, with a p-value). For text and LLM inputs, track embedding-based drift, input length, language and topic mix.</p>`, code: R`
import numpy as np
from scipy.stats import ks_2samp
rng = np.random.default_rng(1)
def psi(ref, cur, bins=10):
    edges = np.quantile(ref, np.linspace(0, 1, bins + 1)); edges[0], edges[-1] = -np.inf, np.inf
    r = np.histogram(ref, edges)[0] / len(ref); c = np.histogram(cur, edges)[0] / len(cur)
    r, c = np.clip(r, 1e-6, None), np.clip(c, 1e-6, None)
    return float(np.sum((c - r) * np.log(c / r)))
reference = rng.normal(50, 10, 20_000)                       # e.g. user age at training time
for name, cur in [("same", rng.normal(50, 10, 5_000)), ("small shift", rng.normal(52, 10, 5_000)),
                  ("big shift", rng.normal(60, 12, 5_000))]:
    stat, p = ks_2samp(reference, cur)
    v = psi(reference, cur)
    level = "stable" if v < 0.1 else "moderate" if v < 0.25 else "significant"
    print(f"{name:<12} PSI {v:.3f} ({level:<11}) KS {stat:.3f} p={p:.1e}")`, output: R`
same         PSI 0.001 (stable     ) KS 0.011 p=7.5e-01
small shift  PSI 0.042 (stable     ) KS 0.085 p=7.4e-26
big shift    PSI 0.743 (significant) KS 0.355 p=0.0e+00`,
      tip: "With large samples the KS p-value flags even tiny, harmless shifts. Use effect sizes (PSI, KS statistic) with thresholds, and check whether model quality actually dropped." },
    { t: "Alert rules", body: `<p>Alert on symptoms users feel, with thresholds held for a few minutes to avoid noise, and send each alert to someone who can act. Below, rules evaluated over windows of metrics.</p>`, code: R`
windows = [
    {"t": "10:00", "p95_ms": 900, "error_rate": 0.002, "psi_age": 0.03},
    {"t": "10:05", "p95_ms": 2600, "error_rate": 0.003, "psi_age": 0.04},
    {"t": "10:10", "p95_ms": 2800, "error_rate": 0.004, "psi_age": 0.05},
    {"t": "10:15", "p95_ms": 950, "error_rate": 0.031, "psi_age": 0.31},
]
RULES = [("latency", lambda w: w["p95_ms"] > 2000, 2), ("errors", lambda w: w["error_rate"] > 0.02, 1),
         ("drift", lambda w: w["psi_age"] > 0.25, 1)]
streak = {name: 0 for name, _, _ in RULES}
for w in windows:
    fired = []
    for name, cond, need in RULES:
        streak[name] = streak[name] + 1 if cond(w) else 0
        if streak[name] >= need: fired.append(name)
    print(w["t"], "ALERT " + ", ".join(fired) if fired else "ok")`, output: R`
10:00 ok
10:05 ok
10:10 ALERT latency
10:15 ALERT errors, drift` },
  ],
  recall: [["Why percentiles over the mean?", "The mean hides the slow tail that users notice."], ["PSI thresholds?", "<0.1 stable, 0.1–0.25 moderate, >0.25 significant."], ["What does the KS statistic measure?", "The largest gap between two cumulative distributions."], ["Why not alert on KS p-values alone?", "Large samples make tiny, harmless shifts significant."], ["LLM-specific latency metrics?", "Time to first token and tokens per second."]],
});

insM("cicd", {
  id: "mlops-gate-lab", title: "Evaluation gates in CI for models and prompts",
  lead: "Turn an evaluation set into automated tests: golden examples, metric thresholds, comparison against the current production version, and a CI workflow that blocks regressions.",
  sections: [
    { t: "What a gate checks", body: `<ul><li><b>Absolute thresholds</b>: accuracy ≥ 0.90, JSON validity = 100%, p95 latency under budget.</li><li><b>No regression</b> versus the current production model or prompt, beyond noise.</li><li><b>Slices</b>: performance on important subgroups (languages, customer tiers) must not drop, even if the average improves.</li><li><b>Safety and format checks</b>: refusals where required, no leaked secrets, schema-valid outputs.</li></ul>`,
      diagram: D.flow([{ t: "pull request", s: "new prompt / model" }, { t: "unit tests", s: "code", c: "acc" }, { t: "eval suite", s: "golden set + slices", c: "vio" }, { t: "compare", s: "vs production", c: "alt" }, { t: "merge or block", c: "hi" }]), caption: "Treat prompts and models like code: no merge without passing evaluations." },
    { t: "A gate as pytest-style checks", code: R`
GOLDEN = [
    {"text": "refund my order", "label": "billing", "lang": "en"},
    {"text": "the app crashes", "label": "technical", "lang": "en"},
    {"text": "je veux un remboursement", "label": "billing", "lang": "fr"},
    {"text": "l'application plante", "label": "technical", "lang": "fr"},
    {"text": "what are your hours", "label": "general", "lang": "en"},
    {"text": "quels sont vos horaires", "label": "general", "lang": "fr"},
]
def prod_model(t):                       # current production version
    t = t.lower()
    return "billing" if "refund" in t or "rembours" in t else "technical" if "crash" in t or "plante" in t else "general"
def candidate(t):                        # new version: added an 'error' rule, forgot the French keywords
    t = t.lower()
    return "billing" if "refund" in t else "technical" if "crash" in t or "error" in t else "general"

def accuracy(model, rows): return sum(model(r["text"]) == r["label"] for r in rows) / len(rows)
def gate(model, baseline, min_acc=0.8, max_drop=0.0):
    report, ok = {}, True
    for name, rows in [("all", GOLDEN), ("en", [r for r in GOLDEN if r["lang"] == "en"]), ("fr", [r for r in GOLDEN if r["lang"] == "fr"])]:
        new, old = accuracy(model, rows), accuracy(baseline, rows)
        passed = new >= min_acc and new >= old - max_drop
        ok &= passed
        report[name] = f"{new:.2f} vs {old:.2f} {'PASS' if passed else 'FAIL'}"
    return ok, report
ok, report = gate(candidate, prod_model)
for k, v in report.items(): print(f"{k:<4}{v}")
print("merge allowed:", ok)`, output: R`
all 0.67 vs 1.00 FAIL
en  1.00 vs 1.00 PASS
fr  0.33 vs 1.00 FAIL
merge allowed: False` },
    { t: "Running it in CI", code: { title: ".github/workflows/eval.yml", sh: R`
name: eval
on: pull_request
jobs:
  eval:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: astral-sh/setup-uv@v6
      - run: uv sync --locked
      - run: uv run pytest tests/ -q                 # code tests
      - run: uv run python evals/run.py --gate       # exits non-zero if the gate fails
        env:
          ANTHROPIC_API_KEY: secrets.ANTHROPIC_API_KEY   # in a real file: wrap in the GitHub expression syntax` } },
    { t: "Practical tips", body: `<ul><li>Keep a small fast suite for every pull request and a larger one nightly.</li><li>For LLM outputs, cache model responses keyed by prompt and model version so re-runs are cheap.</li><li>Report confidence intervals; with 50 examples, a 2-point change is usually noise.</li><li>After deployment, roll out gradually (canary or shadow traffic) and watch live metrics before going to 100%.</li></ul>` },
  ],
  recall: [["Three kinds of checks in an eval gate?", "Absolute thresholds, no regression vs production, per-slice checks (plus safety/format)."], ["Why check slices?", "An average can improve while an important subgroup gets worse."], ["Fast vs nightly suites?", "Small suite on every PR; larger suite on a schedule."], ["Safe rollout after the gate?", "Canary or shadow traffic while watching live metrics."]],
});

})();
