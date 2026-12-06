/* Subject: Deep learning frameworks: PyTorch, TensorFlow/Keras, JAX */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "frameworks", title: "PyTorch, TensorFlow & JAX", icon: "TF", group: "Core machine learning",
  blurb: "The three frameworks side by side: tensors, autograd, models, data pipelines, training loops, GPUs and compilation, saving and exporting, distributed training and the Hugging Face ecosystem on top.",
  whyLearn: "Research and most open models are PyTorch-first; TensorFlow and Keras still run a great deal of production and on-device ML (TFLite/LiteRT, TF Serving); JAX trains Google's Gemini and many research models on TPUs. Being able to read and translate between them is a real job skill.",
  outcomes: ["Create and manipulate tensors and use autograd in PyTorch and TensorFlow", "Define models with nn.Module and with Keras (Sequential, Functional, subclassing)", "Build efficient input pipelines with DataLoader and tf.data", "Write custom training loops and use high-level fit()/Trainer APIs", "Speed up with GPUs, mixed precision, torch.compile and XLA", "Save, export and serve models (state_dict, SavedModel, ONNX, TFLite), and scale with DDP/FSDP or tf.distribute"],
  chapters: [
  {
    id: "landscape", title: "The landscape: which framework, when",
    lead: "Same mathematics, different philosophies. Pick by ecosystem and deployment target, not by benchmarks.",
    body: `<table class="mini-table"><thead><tr><th></th><th>PyTorch</th><th>TensorFlow + Keras</th><th>JAX</th></tr></thead><tbody>
<tr><td>Style</td><td>eager, Pythonic, define-by-run</td><td>eager by default (TF2), graphs via tf.function; Keras high-level API</td><td>functional, pure functions + transformations (grad, jit, vmap, pmap)</td></tr>
<tr><td>Strengths</td><td>research, open models, Hugging Face, vLLM/SGLang, huge community</td><td>production pipelines, TF Serving, TFLite/LiteRT on mobile and edge, TF.js in browsers</td><td>TPUs, very large-scale training, XLA compilation, clean maths</td></tr>
<tr><td>Compile</td><td>torch.compile (Inductor/Triton)</td><td>tf.function + XLA</td><td>jax.jit (XLA)</td></tr>
<tr><td>Distributed</td><td>DDP, FSDP2, DeepSpeed, Megatron, torchtitan</td><td>tf.distribute strategies</td><td>sharding with jax.sharding / pjit, Pathways</td></tr>
<tr><td>Who uses it</td><td>Meta, most labs and open-weight models (Llama, Qwen, DeepSeek)</td><td>many enterprises, Android / edge</td><td>Google DeepMind (Gemini), Anthropic (partly), xAI and research groups</td></tr></tbody></table>
<p><b>Keras 3</b> is multi-backend: the same Keras model code can run on TensorFlow, JAX or PyTorch. That makes Keras a good place to learn concepts and then pick the backend.</p>
<p><b>Advice for an AI engineer in 2026:</b> learn PyTorch deeply (it is the lingua franca of open models), learn Keras/TensorFlow well enough to train, export and deploy (especially to mobile), and learn enough JAX to read research code.</p>`,
    recall: [["Which framework do most open-weight LLMs ship in?", "PyTorch (weights in safetensors, loaded with Hugging Face Transformers)."], ["What is special about Keras 3?", "Multi-backend: runs on TensorFlow, JAX or PyTorch."], ["JAX's four core transformations?", "grad, jit, vmap, pmap (plus sharding APIs)."]],
  },
  {
    id: "tensors", title: "Tensors, devices and autograd",
    lead: "Both frameworks give you NumPy-like tensors that can live on a GPU and remember how they were computed.",
    body: `<p><b>Creating and moving tensors:</b> dtype (float32, bfloat16, int64), shape, and device (CPU, CUDA GPU, Apple MPS, TPU). Operations between tensors on different devices fail; move them explicitly.</p>
<p><b>Autograd:</b> PyTorch records operations on tensors with <code>requires_grad=True</code> into a graph and <code>loss.backward()</code> fills <code>.grad</code>. TensorFlow records inside a <code>tf.GradientTape</code> context and you ask the tape for gradients. JAX has no tape: <code>jax.grad(f)</code> returns a new function that computes the gradient of a pure function.</p>
<p><b>Gotchas:</b> PyTorch accumulates gradients (zero them each step); in-place operations can break autograd; <code>.detach()</code> / <code>tf.stop_gradient</code> cut the graph; <code>.item()</code> and <code>.numpy()</code> force a GPU sync, which slows training loops if called every step.</p>`,
    code: { title: "Same gradient, three frameworks", tabs: [["PyTorch", "py", R`
import torch
device = "cuda" if torch.cuda.is_available() else "cpu"
w = torch.tensor([2.0, -1.0], requires_grad=True, device=device)
x = torch.tensor([3.0, 4.0], device=device)
loss = (w @ x - 1.0) ** 2           # (6 - 4 - 1)^2 = 1
loss.backward()
print(loss.item(), w.grad)          # dL/dw = 2(w·x - 1) x = [6, 8]
`], ["TensorFlow", "py", R`
import tensorflow as tf
w = tf.Variable([2.0, -1.0])
x = tf.constant([3.0, 4.0])
with tf.GradientTape() as tape:
    loss = (tf.tensordot(w, x, 1) - 1.0) ** 2
grad = tape.gradient(loss, w)
print(float(loss), grad.numpy())    # 1.0 [6. 8.]
print(tf.config.list_physical_devices("GPU"))
`], ["JAX", "py", R`
import jax, jax.numpy as jnp
def loss(w, x): return (w @ x - 1.0) ** 2
w, x = jnp.array([2.0, -1.0]), jnp.array([3.0, 4.0])
print(loss(w, x), jax.grad(loss)(w, x))     # 1.0 [6. 8.]
fast = jax.jit(jax.grad(loss))              # compiled with XLA
batched = jax.vmap(jax.grad(loss), in_axes=(None, 0))   # per-example grads for free
print(batched(w, jnp.ones((3, 2))))
`]] },
    recall: [["How does TF record operations for gradients?", "Inside a tf.GradientTape context."], ["Why zero gradients in PyTorch?", "backward() accumulates into .grad."], ["What does jax.vmap do?", "Vectorises a function over a batch axis automatically."]],
  },
  {
    id: "models", title: "Defining models: nn.Module and Keras",
    lead: "Package parameters and the forward computation in a reusable object.",
    body: `<p><b>PyTorch:</b> subclass <code>nn.Module</code>, create layers in <code>__init__</code> (they register their parameters automatically), and write <code>forward</code>. Compose modules freely; <code>model.parameters()</code> finds every weight.</p>
<p><b>Keras</b> offers three styles: <b>Sequential</b> (a plain stack), the <b>Functional API</b> (a graph of layers with multiple inputs/outputs and skip connections, with automatic shape checking and a model summary), and <b>subclassing</b> <code>keras.Model</code> (full flexibility, like PyTorch). Keras layers build their weights lazily the first time they see an input shape.</p>
<p>Both give you <code>summary()</code>-style introspection (<code>torchinfo</code> for PyTorch). Always check the parameter count against your expectation.</p>`,
    code: { title: "A text classifier with an embedding and a residual MLP", tabs: [["PyTorch", "py", R`
import torch, torch.nn as nn
class TextClassifier(nn.Module):
    def __init__(self, vocab=20_000, d=128, n_classes=4):
        super().__init__()
        self.emb = nn.Embedding(vocab, d, padding_idx=0)
        self.mlp = nn.Sequential(nn.LayerNorm(d), nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))
        self.head = nn.Linear(d, n_classes)
    def forward(self, ids):                       # ids: (B, T)
        mask = (ids != 0).unsqueeze(-1).float()
        h = (self.emb(ids) * mask).sum(1) / mask.sum(1).clamp(min=1)   # mean pool over real tokens
        h = h + self.mlp(h)                        # residual
        return self.head(h)
m = TextClassifier()
print(m(torch.randint(1, 20_000, (8, 50))).shape, sum(p.numel() for p in m.parameters()))
`], ["Keras (Functional)", "py", R`
import keras
from keras import layers
ids = keras.Input(shape=(None,), dtype="int32")
x = layers.Embedding(20_000, 128, mask_zero=True)(ids)
h = layers.GlobalAveragePooling1D()(x)            # respects the mask
r = layers.LayerNormalization()(h)
r = layers.Dense(512, activation="gelu")(r)
r = layers.Dense(128)(r)
h = layers.Add()([h, r])                          # residual
out = layers.Dense(4)(h)                          # logits
model = keras.Model(ids, out)
model.summary()
`], ["Keras (Sequential)", "py", R`
import keras
from keras import layers
model = keras.Sequential([
    layers.Input(shape=(None,), dtype="int32"),
    layers.Embedding(20_000, 128, mask_zero=True),
    layers.GlobalAveragePooling1D(),
    layers.Dense(256, activation="relu"),
    layers.Dropout(0.2),
    layers.Dense(4),
])
model.summary()      # no skip connections possible in Sequential
`]] },
    recall: [["Three ways to define a Keras model?", "Sequential, Functional API, subclassing keras.Model."], ["Where do PyTorch layers register parameters?", "When assigned as attributes in __init__ of an nn.Module."], ["When can you not use Sequential?", "Multiple inputs/outputs, skip connections, shared layers."]],
  },
  {
    id: "data", title: "Input pipelines: DataLoader and tf.data",
    lead: "A GPU waiting for data is wasted money. Feed it in parallel, in batches, with prefetching.",
    body: `<p><b>PyTorch:</b> a <code>Dataset</code> (map-style with <code>__getitem__</code>, or iterable for streams) plus a <code>DataLoader</code> that batches, shuffles, collates and loads with <code>num_workers</code> background processes; <code>pin_memory=True</code> speeds host-to-GPU copies. A custom <code>collate_fn</code> pads variable-length sequences.</p>
<p><b>TensorFlow:</b> <code>tf.data.Dataset</code> builds a lazy pipeline: <code>from_tensor_slices</code> or TFRecord files → <code>map</code> (with <code>num_parallel_calls=tf.data.AUTOTUNE</code>) → <code>cache</code> → <code>shuffle</code> → <code>batch</code> / <code>padded_batch</code> → <code>prefetch</code>.</p>
<p><b>Hugging Face datasets</b> sits on top of both: Arrow-backed, memory-mapped, streaming from the Hub, with <code>map</code> for tokenisation and <code>with_format("torch")</code> or <code>to_tf_dataset</code>.</p>`,
    code: { title: "Pad variable-length token sequences into batches", tabs: [["PyTorch", "py", R`
import torch
from torch.utils.data import Dataset, DataLoader
from torch.nn.utils.rnn import pad_sequence

class Tokens(Dataset):
    def __init__(self, seqs, labels): self.seqs, self.labels = seqs, labels
    def __len__(self): return len(self.seqs)
    def __getitem__(self, i): return torch.tensor(self.seqs[i]), self.labels[i]

def collate(batch):
    seqs, labels = zip(*batch)
    return pad_sequence(seqs, batch_first=True, padding_value=0), torch.tensor(labels)

ds = Tokens([[5, 8, 2], [7, 1], [3, 3, 3, 9]], [0, 1, 1])
dl = DataLoader(ds, batch_size=2, shuffle=True, collate_fn=collate, num_workers=0, pin_memory=torch.cuda.is_available())
for ids, y in dl: print(ids, y)
`], ["tf.data", "py", R`
import tensorflow as tf
seqs = tf.ragged.constant([[5, 8, 2], [7, 1], [3, 3, 3, 9]])
labels = tf.constant([0, 1, 1])
ds = (tf.data.Dataset.from_tensor_slices((seqs, labels))
        .map(lambda s, y: (s, y), num_parallel_calls=tf.data.AUTOTUNE)
        .shuffle(1000)
        .padded_batch(2, padded_shapes=([None], []))
        .prefetch(tf.data.AUTOTUNE))
for ids, y in ds: print(ids.numpy(), y.numpy())
`]] },
    recall: [["What does pin_memory do?", "Allocates page-locked host memory so CPU→GPU copies are faster and can be async."], ["tf.data step that overlaps preprocessing with training?", "prefetch(AUTOTUNE)."], ["Where do you pad variable-length sequences in PyTorch?", "A custom collate_fn (e.g. pad_sequence)."]],
  },
  {
    id: "training", title: "Training loops: custom and high-level",
    lead: "Write the loop yourself once so you understand it; then use fit(), Lightning or Trainer for most work.",
    body: `<p>Every loop does the same: for each batch, forward, compute loss, backward, clip, optimiser step, scheduler step, log; periodically evaluate and checkpoint.</p>
<p><b>Keras <code>model.compile(...)</code> + <code>model.fit(...)</code></b> handles loops, metrics, validation and callbacks (EarlyStopping, ModelCheckpoint, ReduceLROnPlateau, TensorBoard). <b>PyTorch Lightning</b> and <b>Hugging Face Accelerate / Trainer</b> give PyTorch the same conveniences plus multi-GPU with no code changes. Custom loops remain common for research and RL.</p>`,
    code: { title: "One training job, two ways", tabs: [["PyTorch loop", "py", R`
import torch, torch.nn as nn
torch.manual_seed(0)
X, y = torch.randn(2000, 20), torch.randint(0, 3, (2000,))
model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 3))
opt = torch.optim.AdamW(model.parameters(), lr=3e-3, weight_decay=0.01)
sched = torch.optim.lr_scheduler.OneCycleLR(opt, max_lr=3e-3, total_steps=10 * 16)
best = float("inf")
for epoch in range(10):
    model.train()
    for xb, yb in zip(X[:1600].split(100), y[:1600].split(100)):
        loss = nn.functional.cross_entropy(model(xb), yb)
        opt.zero_grad(set_to_none=True); loss.backward()
        nn.utils.clip_grad_norm_(model.parameters(), 1.0); opt.step(); sched.step()
    model.eval()
    with torch.no_grad():
        val = nn.functional.cross_entropy(model(X[1600:]), y[1600:]).item()
    if val < best: best = val; torch.save(model.state_dict(), "best.pt")
    print(epoch, round(val, 4))
`], ["Keras fit", "py", R`
import numpy as np, keras
rng = np.random.default_rng(0)
X, y = rng.normal(size=(2000, 20)).astype("float32"), rng.integers(0, 3, 2000)
model = keras.Sequential([keras.Input((20,)), keras.layers.Dense(64, activation="relu"), keras.layers.Dense(3)])
model.compile(optimizer=keras.optimizers.AdamW(3e-3, weight_decay=0.01, clipnorm=1.0),
              loss=keras.losses.SparseCategoricalCrossentropy(from_logits=True), metrics=["accuracy"])
model.fit(X, y, validation_split=0.2, epochs=10, batch_size=100,
          callbacks=[keras.callbacks.EarlyStopping(patience=3, restore_best_weights=True),
                     keras.callbacks.ModelCheckpoint("best.keras", save_best_only=True)])
`]] },
    recall: [["Order of calls in a PyTorch step?", "forward → loss → zero_grad → backward → clip → step → scheduler.step."], ["Keras callback to stop when validation stops improving?", "EarlyStopping (restore_best_weights=True)."], ["Why from_logits=True?", "The model outputs raw logits; the loss applies a stable softmax internally."]],
  },
  {
    id: "performance", title: "GPUs, mixed precision and compilation",
    lead: "The same model can run 2–5× faster with the right settings. These are the first knobs to turn.",
    body: `<ul><li><b>Mixed precision:</b> compute in bfloat16 (or float16 with loss scaling) using tensor cores; keep master weights in float32. PyTorch: <code>torch.autocast</code>. Keras: <code>keras.mixed_precision.set_global_policy("mixed_bfloat16")</code>.</li>
<li><b>Compilation:</b> <code>torch.compile(model)</code> traces the model and generates fused kernels (TorchInductor → Triton); <code>tf.function(jit_compile=True)</code> and <code>jax.jit</code> use XLA. Fusing element-wise ops avoids round-trips to GPU memory.</li>
<li><b>Fused attention:</b> <code>F.scaled_dot_product_attention</code> dispatches to FlashAttention-style kernels automatically.</li>
<li><b>Batch size and data loading:</b> increase batch until GPU memory is ~80–90% used; make sure the data loader is not the bottleneck (GPU utilisation near 100%).</li>
<li><b>Memory savers:</b> gradient checkpointing (recompute activations in backward), gradient accumulation, 8-bit optimisers, and FSDP sharding.</li>
<li><b>Profile:</b> <code>torch.profiler</code>, TensorBoard profiler, Nsight Systems.</li></ul>`,
    code: { title: "Measure the effect of autocast and torch.compile", py: R`
import time, torch, torch.nn as nn
dev = "cuda" if torch.cuda.is_available() else "cpu"
model = nn.Sequential(*[nn.Sequential(nn.Linear(2048, 2048), nn.GELU()) for _ in range(8)]).to(dev)
x = torch.randn(256, 2048, device=dev)

def bench(fn, n=20):
    for _ in range(3): fn()
    if dev == "cuda": torch.cuda.synchronize()
    t = time.perf_counter()
    for _ in range(n): fn()
    if dev == "cuda": torch.cuda.synchronize()
    return (time.perf_counter() - t) / n * 1000

print("fp32      %.2f ms" % bench(lambda: model(x)))
if dev == "cuda":
    with torch.autocast("cuda", dtype=torch.bfloat16):
        print("bf16      %.2f ms" % bench(lambda: model(x)))
    cm = torch.compile(model)
    with torch.autocast("cuda", dtype=torch.bfloat16):
        print("bf16+comp %.2f ms" % bench(lambda: cm(x)))
` },
    recall: [["What does torch.compile generate?", "Fused kernels via TorchInductor (Triton on GPU)."], ["What is gradient checkpointing?", "Storing fewer activations and recomputing them in the backward pass to save memory."], ["Keras mixed-precision policy for TPUs/modern GPUs?", "mixed_bfloat16."]],
  },
  {
    id: "export", title: "Saving, exporting and deploying",
    lead: "A model that cannot leave the notebook is not a product.",
    body: `<table class="mini-table"><thead><tr><th>Need</th><th>PyTorch</th><th>TensorFlow / Keras</th></tr></thead><tbody>
<tr><td>Checkpoint to resume training</td><td><code>state_dict</code> of model + optimiser + scheduler (torch.save)</td><td><code>.keras</code> file or tf.train.Checkpoint</td></tr>
<tr><td>Share weights safely</td><td>safetensors (Hugging Face standard)</td><td>.keras / .weights.h5</td></tr>
<tr><td>Serving graph</td><td>torch.export / TorchScript (legacy), TorchServe, vLLM for LLMs</td><td>SavedModel → TF Serving</td></tr>
<tr><td>Cross-framework</td><td>ONNX (torch.onnx.export) → ONNX Runtime, TensorRT</td><td>tf2onnx → ONNX Runtime</td></tr>
<tr><td>Mobile / edge</td><td>ExecuTorch</td><td>TFLite / LiteRT (quantised), TF.js for browsers</td></tr>
<tr><td>Apple devices</td><td>Core ML via coremltools, MLX</td><td>Core ML via coremltools</td></tr></tbody></table>
<p>Before exporting: call <code>model.eval()</code>, fix input shapes or declare dynamic axes, and compare exported outputs with the original on real inputs (tolerance ~1e-4 for FP32, looser after quantisation).</p>`,
    code: { title: "Export to ONNX and TFLite", tabs: [["PyTorch → ONNX", "py", R`
import torch, torch.nn as nn, numpy as np
model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 3)).eval()
x = torch.randn(1, 20)
torch.onnx.export(model, (x,), "clf.onnx", input_names=["x"], output_names=["logits"],
                  dynamic_axes={"x": {0: "batch"}, "logits": {0: "batch"}})
import onnxruntime as ort
sess = ort.InferenceSession("clf.onnx")
out = sess.run(None, {"x": x.numpy()})[0]
print("max diff vs torch:", np.abs(out - model(x).detach().numpy()).max())
`], ["Keras → TFLite", "py", R`
import tensorflow as tf, keras, numpy as np
model = keras.Sequential([keras.Input((20,)), keras.layers.Dense(64, activation="relu"), keras.layers.Dense(3)])
model.export("saved_clf")                                    # SavedModel for TF Serving
conv = tf.lite.TFLiteConverter.from_saved_model("saved_clf")
conv.optimizations = [tf.lite.Optimize.DEFAULT]              # dynamic-range int8 quantisation
open("clf.tflite", "wb").write(conv.convert())
interp = tf.lite.Interpreter("clf.tflite"); interp.allocate_tensors()
i, o = interp.get_input_details()[0], interp.get_output_details()[0]
x = np.random.randn(1, 20).astype("float32"); interp.set_tensor(i["index"], x); interp.invoke()
print(interp.get_tensor(o["index"]), model(x).numpy())
`]] },
    recall: [["What to save to resume training exactly?", "Model, optimiser, scheduler state dicts, step, RNG states."], ["Cross-framework model format?", "ONNX."], ["TensorFlow format for mobile?", "TFLite (LiteRT)."]],
  },
  {
    id: "distributed", title: "Distributed training and the Hugging Face stack",
    lead: "When one GPU is not enough, and the libraries that sit on top of the frameworks.",
    body: `<p><b>Data parallel (DDP):</b> each GPU holds a full copy, processes different data, and gradients are all-reduced. <b>FSDP / ZeRO:</b> shard parameters, gradients and optimiser state across GPUs so models larger than one GPU's memory fit. <b>Tensor parallel</b> splits matrices across GPUs within a node; <b>pipeline parallel</b> splits layers across nodes; <b>expert parallel</b> places MoE experts on different GPUs; <b>context parallel</b> splits very long sequences. Big runs combine them (3-D/4-D parallelism) with Megatron-LM, DeepSpeed, torchtitan or JAX sharding. TensorFlow's equivalents are <code>MirroredStrategy</code>, <code>MultiWorkerMirroredStrategy</code> and <code>TPUStrategy</code>.</p>
<p><b>Hugging Face ecosystem:</b> <code>transformers</code> (models and tokenizers), <code>datasets</code>, <code>tokenizers</code> (Rust), <code>accelerate</code> (multi-device), <code>peft</code> (LoRA etc.), <code>trl</code> (SFT, DPO, GRPO), <code>evaluate</code>, the Hub for weights, and <code>safetensors</code>. Most LLM fine-tuning code you will read uses these.</p>`,
    code: { title: "DDP in a few lines (launch with torchrun)", py: R`
# torchrun --nproc_per_node=4 train_ddp.py
import os, torch, torch.nn as nn, torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP
from torch.utils.data import DataLoader, TensorDataset, DistributedSampler

dist.init_process_group("nccl" if torch.cuda.is_available() else "gloo")
rank, local = dist.get_rank(), int(os.environ.get("LOCAL_RANK", 0))
dev = torch.device(f"cuda:{local}" if torch.cuda.is_available() else "cpu")
model = DDP(nn.Linear(20, 3).to(dev), device_ids=[local] if dev.type == "cuda" else None)
ds = TensorDataset(torch.randn(4096, 20), torch.randint(0, 3, (4096,)))
dl = DataLoader(ds, batch_size=64, sampler=DistributedSampler(ds))   # each rank gets a different shard
opt = torch.optim.AdamW(model.parameters(), 1e-3)
for epoch in range(2):
    dl.sampler.set_epoch(epoch)
    for x, y in dl:
        loss = nn.functional.cross_entropy(model(x.to(dev)), y.to(dev))
        opt.zero_grad(); loss.backward(); opt.step()       # gradients all-reduced inside backward
    if rank == 0: print("epoch", epoch, loss.item())
dist.destroy_process_group()
` },
    recall: [["DDP vs FSDP?", "DDP replicates the full model on each GPU; FSDP shards params, grads and optimiser state."], ["Five kinds of parallelism?", "Data, tensor, pipeline, expert, context (sequence)."], ["HF library for SFT/DPO/GRPO?", "trl."]],
    next: ["serving"],
  },
  ],
  cheats: [
    ["Autograd", "PyTorch backward() · TF GradientTape · JAX grad(f)"],
    ["Model", "nn.Module(__init__, forward) · Keras Sequential / Functional / subclass"],
    ["Data", "Dataset + DataLoader(num_workers, pin_memory, collate_fn) · tf.data map→shuffle→batch→prefetch"],
    ["Loop", "forward → loss → zero_grad → backward → clip → step → sched"],
    ["High level", "Keras fit + callbacks · Lightning · HF Trainer / Accelerate"],
    ["Speed", "bf16 autocast · torch.compile / XLA · SDPA · checkpointing"],
    ["Save", "state_dict / safetensors · .keras · SavedModel"],
    ["Export", "ONNX · TensorRT · TFLite/LiteRT · ExecuTorch · Core ML"],
    ["Scale", "DDP · FSDP/ZeRO · TP · PP · EP · CP; tf.distribute"],
    ["HF stack", "transformers · datasets · tokenizers · accelerate · peft · trl · Hub"],
  ],
  projects: [["Port a model", "Implement the same CNN in PyTorch and Keras, train both on CIFAR-10, and match accuracy within 1%."], ["Ship to a phone", "Train an image classifier, export to TFLite with int8 quantisation, and run it in an Android or iOS sample app."], ["Multi-GPU fine-tune", "Fine-tune a small LLM with Accelerate + FSDP on 2 GPUs (or a cloud notebook) and compare throughput to one GPU."]],
  resources: [["PyTorch tutorials", "https://pytorch.org/tutorials/"], ["Keras guides", "https://keras.io/guides/"], ["TensorFlow tutorials", "https://www.tensorflow.org/tutorials"], ["JAX documentation", "https://docs.jax.dev/"], ["Hugging Face course", "https://huggingface.co/learn"], ["The Ultra-Scale Playbook (training on GPU clusters)", "https://huggingface.co/spaces/nanotron/ultrascale-playbook"]],
});
})();
