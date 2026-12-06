/* Subject: GPUs, TPUs and AI accelerators */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "accelerators", title: "GPUs, TPUs & accelerators", icon: "GPU", group: "Computing & infrastructure",
  blurb: "Why AI runs on GPUs, how a GPU is organised, CUDA and Triton programming, tensor cores and precision, HBM and interconnects, multi-GPU clusters, TPUs and other accelerators, and how to choose hardware.",
  whyLearn: "Compute is the most expensive line item in AI. Knowing how accelerators work lets you pick the right hardware, get 2–5× more out of it, read papers about kernels like FlashAttention, and understand the industry's chip race, including China's.",
  outcomes: ["Explain why GPUs suit deep learning better than CPUs", "Describe GPU architecture: SMs, warps, threads, shared memory, HBM, tensor cores", "Write simple CUDA-style kernels in Triton and understand kernel fusion", "Use the roofline model to classify workloads", "Explain NVLink, InfiniBand and multi-GPU communication (all-reduce)", "Compare NVIDIA, AMD, Google TPU, AWS Trainium, Huawei Ascend and others, and choose hardware"],
  chapters: [
  {
    id: "why-gpu", title: "Why GPUs: throughput over latency",
    lead: "A CPU is a few very smart cores; a GPU is thousands of simple ones. Neural networks need the second.",
    body: `<p>CPUs optimise <b>latency</b>: finishing one complicated task fast (big caches, branch prediction, out-of-order execution). GPUs optimise <b>throughput</b>: doing the same simple operation on huge amounts of data at once. Matrix multiplication, convolution and attention are exactly that.</p>
<p>A modern data-centre GPU has ~130–160 <b>streaming multiprocessors (SMs)</b>, each running many threads, plus <b>tensor cores</b> specialised for small matrix multiply-accumulate operations in low precision. Result: roughly 1–2.5 petaFLOP/s of dense BF16 compute per GPU (more in FP8/FP4), versus a few teraFLOP/s for a CPU.</p>
<p><b>History:</b> GPUs were built for graphics (millions of pixels, same shader). CUDA (2007) made them programmable for general computing; AlexNet (2012) trained on two consumer GPUs and started the deep-learning boom; NVIDIA then added tensor cores (Volta, 2017) and has optimised each generation for Transformers.</p>`,
    code: { title: "CPU vs GPU matmul", py: R`
import torch, time
def bench(dev, n=4096, dtype=torch.float32):
    a = torch.randn(n, n, device=dev, dtype=dtype); b = torch.randn(n, n, device=dev, dtype=dtype)
    for _ in range(2): a @ b
    if dev == "cuda": torch.cuda.synchronize()
    t = time.perf_counter(); reps = 10
    for _ in range(reps): a @ b
    if dev == "cuda": torch.cuda.synchronize()
    sec = (time.perf_counter() - t) / reps
    return 2 * n**3 / sec / 1e12
print(f"CPU fp32: {bench('cpu'):.2f} TFLOP/s")
if torch.cuda.is_available():
    print(f"GPU fp32: {bench('cuda'):.1f} TFLOP/s   bf16 (tensor cores): {bench('cuda', dtype=torch.bfloat16):.1f} TFLOP/s")
` },
    recall: [["CPU vs GPU design goal?", "CPU: low latency for complex serial work; GPU: high throughput for massively parallel work."], ["What are tensor cores?", "Units that perform small matrix multiply-accumulate operations in low precision very fast."], ["Which 2012 result launched GPU deep learning?", "AlexNet on ImageNet."]],
    next: ["gpu-imagenet", "alexnet"],
  },
  {
    id: "architecture", title: "Inside a GPU: SMs, warps, memory",
    lead: "The programming model maps onto the hardware. Understanding both explains why some code is fast.",
    body: `<p><b>Execution:</b> a kernel launches a <b>grid</b> of <b>thread blocks</b>; each block runs on one SM; threads execute in groups of 32 called <b>warps</b> that perform the same instruction together (SIMT). If threads in a warp take different branches, they serialise (divergence).</p>
<p><b>Memory hierarchy:</b> registers (per thread) → <b>shared memory / L1</b> (per SM, ~100–256 KB, programmer-managed, very fast) → L2 cache (tens of MB, shared) → <b>HBM</b> (high-bandwidth memory stacked next to the chip: 80–288 GB at 3–8 TB/s). Moving data from HBM is the usual bottleneck.</p>
<p><b>Rules for fast kernels:</b> <b>coalesced</b> memory access (neighbouring threads read neighbouring addresses), <b>tiling</b> (load a block into shared memory once and reuse it many times, as in matmul and FlashAttention), enough parallel work to keep all SMs busy (occupancy), and <b>fusion</b> (do several operations per load instead of writing intermediates back to HBM).</p>
<p><b>FlashAttention</b> is the canonical example: it tiles Q, K and V through shared memory and computes softmax incrementally, never writing the n×n attention matrix to HBM. Same maths, several times faster, and linear memory.</p>`,
    code: { title: "Kernel fusion with Triton: fused add + ReLU", py: R`
# pip install triton  (Linux + NVIDIA/AMD GPU)
import torch, triton, triton.language as tl

@triton.jit
def add_relu_kernel(x_ptr, y_ptr, out_ptr, n, BLOCK: tl.constexpr):
    pid = tl.program_id(0)
    offs = pid * BLOCK + tl.arange(0, BLOCK)          # each program handles BLOCK elements
    mask = offs < n
    x = tl.load(x_ptr + offs, mask=mask)              # coalesced loads
    y = tl.load(y_ptr + offs, mask=mask)
    tl.store(out_ptr + offs, tl.maximum(x + y, 0.0), mask=mask)   # one write instead of two passes

def add_relu(x, y):
    out = torch.empty_like(x); n = x.numel()
    add_relu_kernel[(triton.cdiv(n, 1024),)](x, y, out, n, BLOCK=1024)
    return out

if torch.cuda.is_available():
    x, y = torch.randn(50_000_000, device="cuda"), torch.randn(50_000_000, device="cuda")
    assert torch.allclose(add_relu(x, y), torch.relu(x + y))
    ms_fused = triton.testing.do_bench(lambda: add_relu(x, y))
    ms_eager = triton.testing.do_bench(lambda: torch.relu(x + y))
    print(f"fused {ms_fused:.2f} ms vs eager {ms_eager:.2f} ms")
` },
    recall: [["What is a warp?", "A group of 32 threads executing the same instruction together."], ["Why is shared memory important?", "It lets a block reuse data loaded once from slow HBM (tiling)."], ["Key idea of FlashAttention?", "Tile attention through on-chip memory with online softmax so the n×n matrix never hits HBM."]],
  },
  {
    id: "cuda", title: "The software stack: CUDA, ROCm, Triton, compilers",
    lead: "Most engineers never write raw CUDA, but every framework stands on it.",
    body: `<p><b>Layers (NVIDIA):</b> driver → <b>CUDA</b> runtime and language (C++ kernels) → libraries: <b>cuBLAS</b> (matmul), <b>cuDNN</b> (neural-network primitives), <b>NCCL</b> (multi-GPU communication), CUTLASS (templated kernels) → frameworks (PyTorch, JAX, TensorFlow) → inference engines (TensorRT-LLM, vLLM, SGLang).</p>
<p><b>AMD:</b> <b>ROCm</b> with HIP (CUDA-like; hipify converts code), rocBLAS/hipBLASLt, MIOpen, RCCL. PyTorch, vLLM and SGLang support ROCm.</p>
<p><b>Higher-level kernel languages:</b> <b>Triton</b> (Python, block-level, used by torch.compile), Pallas (JAX), ThunderKittens, CuTe DSL, TileLang (used by DeepSeek), Mojo. <b>Compilers</b> (XLA, TorchInductor, TVM, MLIR-based stacks) fuse and generate kernels automatically.</p>
<p><b>The CUDA moat:</b> NVIDIA's advantage is as much software (15+ years of CUDA libraries and developer familiarity) as hardware. Competitors invest heavily in compatibility layers and compilers to close the gap.</p>
<p><b>Version matching:</b> driver ≥ the CUDA version your PyTorch wheel was built for; check with <code>nvidia-smi</code> (driver's max CUDA) and <code>torch.version.cuda</code>.</p>`,
    code: { title: "Check your stack", sh: R`
nvidia-smi                                   # driver version and max supported CUDA
python -c "import torch; print(torch.__version__, torch.version.cuda, torch.backends.cudnn.version(), torch.cuda.is_available())"
python -c "import torch; print(torch.cuda.get_device_properties(0))"   # SM count, memory
nvcc --version                               # only if the CUDA toolkit is installed (needed to compile kernels)
` },
    recall: [["NVIDIA library for multi-GPU collectives?", "NCCL (AMD: RCCL)."], ["AMD's CUDA equivalent?", "ROCm with HIP."], ["What does torch.compile generate kernels in?", "Triton (via TorchInductor)."]],
  },
  {
    id: "roofline", title: "Performance thinking: FLOPs, bandwidth, MFU",
    lead: "Two numbers per chip predict most performance: peak FLOP/s and memory bandwidth.",
    body: `<div class="eq">attainable FLOP/s = min(peak FLOP/s, bandwidth × arithmetic intensity)</div>
<p>The ridge point (peak ÷ bandwidth) is ~300 FLOPs/byte for an H100 in BF16. Below it, a kernel is memory-bound; above, compute-bound.</p>
<ul><li><b>LLM decode</b> at small batch: each token reads every active weight once (~2 FLOPs per weight byte at FP8, ~1 at BF16) → heavily memory-bound. Batching many users raises intensity, which is why serving engines batch aggressively.</li>
<li><b>Training and prefill</b>: large matmuls → compute-bound.</li></ul>
<p><b>MFU (model FLOPs utilisation)</b> = achieved useful FLOPs ÷ peak. Good large-scale training reaches 35–55% MFU; below 20% suggests data-loading, communication or kernel problems.</p>
<p><b>Memory budget for training</b> (mixed precision with Adam): ~16–20 bytes per parameter (weights, gradients, FP32 master copy, two Adam moments) plus activations, so a 7B model needs ~120+ GB before activations: multiple GPUs or sharding (FSDP/ZeRO).</p>`,
    code: { title: "Estimate MFU and training time", py: R`
params = 8e9; tokens = 15e12
gpus = 1024; peak = 989e12          # H100 dense BF16 FLOP/s
achieved_tokens_per_s = 3.6e6       # measured throughput of the whole cluster
mfu = 6 * params * achieved_tokens_per_s / (gpus * peak)
days = tokens / achieved_tokens_per_s / 86400
print(f"MFU {mfu:.1%}, training time {days:.0f} days")
print(f"training memory for {params/1e9:.0f}B with AdamW mixed precision ≈ {params * 18 / 1e9:.0f} GB + activations")
` },
    recall: [["Roofline formula?", "min(peak FLOP/s, bandwidth × arithmetic intensity)."], ["What is MFU?", "Achieved model FLOPs per second divided by hardware peak."], ["Bytes per parameter for Adam mixed-precision training?", "≈16–20 (plus activations)."]],
  },
  {
    id: "interconnect", title: "Multi-GPU: NVLink, InfiniBand and collectives",
    lead: "Frontier models train on tens of thousands of GPUs. Communication becomes as important as compute.",
    body: `<p><b>Inside a server / rack:</b> <b>NVLink</b> and NVSwitch connect GPUs at ~0.9–1.8 TB/s per GPU, far faster than PCIe (~64–128 GB/s). <b>GB200/GB300 NVL72</b> racks join 72 Blackwell GPUs into one NVLink domain, so tensor and expert parallelism can span a whole rack. AMD uses Infinity Fabric; Google TPUs use inter-chip interconnect (ICI) in 3-D torus 'pods'.</p>
<p><b>Between servers:</b> <b>InfiniBand</b> or RDMA Ethernet (RoCE, Ultra Ethernet) at 400–800 Gb/s per GPU, in fat-tree or rail-optimised topologies.</p>
<p><b>Collective operations</b> (implemented by NCCL/RCCL): <b>all-reduce</b> (sum gradients across data-parallel GPUs), all-gather and reduce-scatter (FSDP), all-to-all (MoE expert routing), broadcast. Ring and tree algorithms make all-reduce cost ~2× the data size per GPU regardless of GPU count.</p>
<p><b>Overlap</b> communication with computation (start all-reducing layer N's gradients while computing layer N−1). DeepSeek's DualPipe and custom all-to-all kernels (DeepEP) are famous examples of squeezing efficiency from limited interconnect bandwidth.</p>
<p><b>Reliability:</b> at 10,000+ GPUs, hardware fails daily; frequent checkpointing and fast restart are essential.</p>`,
    code: { title: "All-reduce, the heart of data parallelism", py: R`
# torchrun --nproc_per_node=2 allreduce.py   (works on CPU with gloo, or GPUs with nccl)
import torch, torch.distributed as dist, os
dist.init_process_group("nccl" if torch.cuda.is_available() else "gloo")
rank, world = dist.get_rank(), dist.get_world_size()
dev = f"cuda:{rank}" if torch.cuda.is_available() else "cpu"
grad = torch.full((4,), float(rank + 1), device=dev)        # each rank has a different gradient
dist.all_reduce(grad, op=dist.ReduceOp.SUM); grad /= world     # now every rank holds the average
print(f"rank {rank}: averaged gradient {grad.tolist()}")
dist.destroy_process_group()
` },
    recall: [["NVLink vs InfiniBand?", "NVLink connects GPUs within a server/rack at very high bandwidth; InfiniBand connects servers."], ["Collective used by MoE expert routing?", "All-to-all."], ["What does all-reduce do in data parallelism?", "Sums/averages gradients so every GPU has the same update."]],
  },
  {
    id: "landscape", title: "The accelerator landscape (late 2026)",
    lead: "NVIDIA leads, but TPUs, AMD, custom cloud chips and Chinese accelerators matter more every year.",
    body: `<table class="mini-table"><thead><tr><th>Vendor</th><th>Chips</th><th>Notes</th></tr></thead><tbody>
<tr><td>NVIDIA</td><td>A100 (2020) → H100/H200 (Hopper) → B200/B300, GB200/GB300 NVL72 (Blackwell) → Rubin generation from 2026</td><td>~80–288 GB HBM per GPU; FP8/FP4 tensor cores; dominant software ecosystem; export-restricted variants for China</td></tr>
<tr><td>AMD</td><td>MI300X, MI325X, MI350/MI355X, MI400 series</td><td>large HBM (192–288 GB), ROCm improving; used by Meta, Microsoft, OpenAI, Oracle</td></tr>
<tr><td>Google</td><td>TPU v4, v5e/v5p, Trillium (v6e), Ironwood (v7)</td><td>systolic-array matrix units, pods of thousands of chips; trains Gemini; also rented to Anthropic and others</td></tr>
<tr><td>AWS</td><td>Trainium 2/3, Inferentia 2</td><td>used heavily by Anthropic (Project Rainier); Neuron SDK</td></tr>
<tr><td>Microsoft, Meta</td><td>Maia, MTIA</td><td>in-house inference/training chips</td></tr>
<tr><td>China</td><td>Huawei Ascend 910B/910C → 950 series (CloudMatrix superpods), Cambricon, Hygon, Alibaba, Baidu Kunlun</td><td>driven by US export controls; Chinese labs (DeepSeek, Qwen) increasingly optimise for domestic chips and FP8/UE8M0 formats</td></tr>
<tr><td>Others</td><td>Cerebras (wafer-scale), Groq (LPU), SambaNova, Tenstorrent, Etched</td><td>very fast inference niches</td></tr>
<tr><td>Edge</td><td>Apple Neural Engine + GPU, Qualcomm Hexagon NPU, Intel/AMD NPUs, NVIDIA Jetson</td><td>on-device models</td></tr></tbody></table>
<p><b>TPU design:</b> a <b>systolic array</b> passes data rhythmically through a grid of multiply-accumulate units, so each value is loaded once and reused across the whole grid: excellent for dense matmuls with low control overhead. Programmed through XLA (JAX, TensorFlow, PyTorch/XLA).</p>`,
    recall: [["What is a systolic array?", "A grid of MAC units through which data flows rhythmically, reusing each loaded value many times (TPU design)."], ["Google's 2025 TPU generation?", "Ironwood (TPU v7)."], ["China's main domestic AI accelerator line?", "Huawei Ascend."]],
    next: ["frontier-arch-2026"],
  },
  {
    id: "choosing", title: "Choosing and renting hardware",
    lead: "Match the hardware to the job and do the arithmetic before you rent.",
    body: `<ul><li><b>Learning and small experiments:</b> a laptop GPU, Apple silicon (MLX), Google Colab / Kaggle notebooks, or a single cloud GPU by the hour (L4, A10, RTX 4090/5090).</li>
<li><b>Fine-tuning 7–14B with LoRA/QLoRA:</b> one 24–80 GB GPU.</li>
<li><b>Serving a 70B dense or ~100B MoE model:</b> 2–8 high-memory GPUs (H100/H200/MI300X) or quantised on fewer.</li>
<li><b>Serving trillion-parameter MoE models</b> (DeepSeek, Kimi, Qwen flagships): a full 8-GPU node or more, or use an API.</li>
<li><b>Pretraining:</b> clusters of hundreds to tens of thousands of GPUs/TPUs.</li></ul>
<p><b>Checklist:</b> does the model fit in memory (weights + KV cache + activations)? Is the workload memory- or compute-bound (pick bandwidth vs FLOPs)? Does the software stack support it (CUDA vs ROCm vs XLA)? Interconnect needs? Spot vs on-demand vs reserved pricing? Data egress costs?</p>`,
    code: { title: "Which GPU do I need to serve this model?", py: R`
GPUS = {"L4": 24, "RTX 5090": 32, "A100-80": 80, "H100": 80, "H200": 141, "MI300X": 192, "B200": 192, "MI355X": 288}
def need_gb(params_b, bits, ctx_tokens, users, kv_bytes_per_token_mb):
    weights = params_b * bits / 8
    kv = ctx_tokens * users * kv_bytes_per_token_mb / 1024
    return weights * 1.1 + kv                                   # 10% overhead
req = need_gb(params_b=70, bits=8, ctx_tokens=16_000, users=16, kv_bytes_per_token_mb=0.31)
print(f"need ≈ {req:.0f} GB")
for g, mem in GPUS.items():
    n = -(-req // mem)
    print(f"{g:9s} x{int(n)}")
` },
    recall: [["Hardware for LoRA fine-tuning a 7B model?", "One 24–80 GB GPU (QLoRA fits in ~24 GB)."], ["Three things that must fit in GPU memory for serving?", "Weights, KV cache, activations/overhead."], ["Cheap ways to learn on GPUs?", "Colab, Kaggle, hourly cloud GPUs, Apple silicon with MLX."]],
  },
  ],
  cheats: [
    ["GPU vs CPU", "throughput vs latency; thousands of simple cores + tensor cores"],
    ["Hierarchy", "registers → shared/L1 (per SM) → L2 → HBM (3–8 TB/s)"],
    ["Fast kernels", "coalescing · tiling · occupancy · fusion (FlashAttention)"],
    ["Stack", "CUDA · cuBLAS · cuDNN · NCCL · Triton · ROCm/HIP · XLA"],
    ["Roofline", "min(peak, BW × intensity); ridge ≈ 300 FLOP/B on H100"],
    ["MFU", "6·N·tokens/s ÷ (GPUs × peak); good 35–55%"],
    ["Train memory", "≈16–20 B/param (AdamW mixed precision) + activations"],
    ["Interconnect", "NVLink/NVSwitch (NVL72) · InfiniBand/RoCE · all-reduce · all-to-all"],
    ["Landscape", "NVIDIA H/B/Rubin · AMD MI3xx/4xx · TPU v5/v6/Ironwood · Trainium · Ascend"],
  ],
  projects: [["Triton tutorials", "Work through the official Triton tutorials (vector add, fused softmax, matmul) and benchmark against PyTorch."], ["Profile a training step", "Use torch.profiler to find the top 5 kernels in a small Transformer training step and try torch.compile."]],
  resources: [["How to Scale Your Model (Google DeepMind, JAX/TPU book)", "https://jax-ml.github.io/scaling-book/"], ["Triton tutorials", "https://triton-lang.org/main/getting-started/tutorials/"], ["CUDA C++ Programming Guide", "https://docs.nvidia.com/cuda/cuda-c-programming-guide/"], ["Making Deep Learning Go Brrrr (Horace He)", "https://horace.io/brrr_intro.html"], ["GPU MODE lectures", "https://github.com/gpu-mode/lectures"]],
});
})();
