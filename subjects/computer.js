/* Subject: Computer architecture and operating systems */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "computer", title: "Computers: CPU, memory & OS", icon: "CPU", group: "Computing & infrastructure",
  blurb: "What actually happens when code runs: bits and number formats, the CPU and its pipeline, caches and the memory hierarchy, parallelism (cores, SIMD), operating systems, processes and threads, storage, and how to reason about performance.",
  whyLearn: "AI performance is a hardware story: why float16 loses precision, why a vectorised loop is 50× faster, why data loading starves a GPU, why memory bandwidth limits LLM decoding. These fundamentals make GPU and systems topics easy.",
  outcomes: ["Represent integers and floating-point numbers, including fp16, bf16, fp8 and int4", "Explain how a CPU executes instructions and why caches matter", "Reason about the memory hierarchy and latency numbers", "Distinguish processes, threads, cores, SIMD and hyper-threading", "Understand what an operating system does: scheduling, virtual memory, I/O", "Identify compute-bound vs memory-bound vs I/O-bound workloads"],
  chapters: [
  {
    id: "numbers", title: "Bits, bytes and number formats",
    lead: "Everything is bits. How numbers are encoded decides precision, range and speed.",
    body: `<p>A <b>bit</b> is 0 or 1; a <b>byte</b> is 8 bits. Units: KB, MB, GB (powers of 1000) vs KiB, MiB, GiB (powers of 1024). Model sizes are usually quoted in decimal GB.</p>
<p><b>Integers:</b> unsigned n-bit values range 0 … 2ⁿ−1; signed (two's complement) −2ⁿ⁻¹ … 2ⁿ⁻¹−1. An int8 holds −128…127. Overflow wraps around in many languages (Rust panics in debug builds).</p>
<p><b>Floating point</b> (IEEE 754) stores sign, exponent (range) and mantissa (precision): value = (−1)^s × 1.mantissa × 2^(exponent − bias).</p>
<table class="mini-table"><thead><tr><th>Format</th><th>Bits (sign/exp/mantissa)</th><th>Range ~</th><th>Precision</th><th>Used for</th></tr></thead><tbody>
<tr><td>FP32</td><td>1/8/23</td><td>1e±38</td><td>~7 decimal digits</td><td>master weights, optimiser states</td></tr>
<tr><td>FP16</td><td>1/5/10</td><td>6e4 max</td><td>~3 digits</td><td>inference; training needs loss scaling</td></tr>
<tr><td>BF16</td><td>1/8/7</td><td>same as FP32</td><td>~2 digits</td><td>standard training format</td></tr>
<tr><td>FP8 (E4M3 / E5M2)</td><td>1/4/3, 1/5/2</td><td>448 / 57344</td><td>very low</td><td>training and inference on Hopper/Blackwell with scaling</td></tr>
<tr><td>FP4 / NVFP4, MXFP4</td><td>1/2/1 + block scales</td><td>tiny</td><td>very low</td><td>Blackwell inference, some open releases (e.g. gpt-oss in MXFP4)</td></tr>
<tr><td>INT8 / INT4</td><td>integers + scale factors</td><td>—</td><td>—</td><td>quantised weights (GPTQ, AWQ, GGUF)</td></tr></tbody></table>
<p><b>Quantisation</b> maps floats to fewer bits using a scale (and zero point): q = round(x / s). Per-block scales (e.g. every 32 or 128 values) keep outliers from ruining precision.</p>`,
    code: { title: "See precision loss and quantisation error", py: R`
import numpy as np, torch
x = 1 + 2**-9
print("fp32:", np.float32(x), " fp16:", np.float16(x), " bf16:", torch.tensor(x, dtype=torch.bfloat16).item())
print("fp16 max:", np.finfo(np.float16).max, "-> 70000 in fp16 =", np.float16(70000))     # inf: overflow

def quantize_int8(w, block=32):
    w = w.reshape(-1, block)
    scale = np.abs(w).max(axis=1, keepdims=True) / 127
    q = np.round(w / scale).astype(np.int8)
    return q, scale
w = np.random.default_rng(0).normal(0, 0.02, 4096).astype(np.float32)
w[7] = 0.5                                                  # one outlier
q, s = quantize_int8(w)
err = np.abs((q * s).ravel() - w).mean()
print(f"int8 block-32 mean abs error {err:.2e}, memory {w.nbytes} -> {q.nbytes + s.astype(np.float16).nbytes} bytes")
` },
    recall: [["Why is BF16 preferred to FP16 for training?", "BF16 keeps FP32's exponent range, avoiding overflow/underflow; less mantissa precision is acceptable."], ["Quantisation formula?", "q = round(x/scale) (+ zero point); dequantise x ≈ q·scale."], ["Why block-wise scales?", "Outliers only affect their own block, preserving precision elsewhere."]],
  },
  {
    id: "cpu", title: "How a CPU executes code",
    lead: "Fetch, decode, execute, billions of times a second, with tricks to do several things at once.",
    body: `<p>A CPU core repeatedly <b>fetches</b> an instruction from memory, <b>decodes</b> it, <b>executes</b> it (arithmetic in the ALU, loads and stores to memory, branches) and writes results to <b>registers</b> (a few dozen ultra-fast storage slots). Clock speed (GHz) is cycles per second.</p>
<p><b>Tricks for speed:</b> <b>pipelining</b> (overlap stages of consecutive instructions); <b>superscalar / out-of-order</b> execution (run independent instructions in parallel, reorder around stalls); <b>branch prediction</b> (guess which way an if goes; mispredictions cost ~15 cycles); <b>SIMD</b> vector instructions (AVX2/AVX-512 on x86, NEON/SVE on ARM) process 8–16 floats per instruction; <b>matrix extensions</b> (Intel AMX, Apple AMX/SME) accelerate small matmuls.</p>
<p><b>Instruction sets:</b> x86-64 (Intel, AMD), ARM64 (Apple M-series, AWS Graviton, NVIDIA Grace, phones), RISC-V (open, growing). Binaries and Docker images are built per architecture (amd64 vs arm64).</p>
<p><b>Why Python loops are slow:</b> each Python operation runs hundreds of CPU instructions of interpreter overhead. NumPy runs one compiled SIMD loop instead.</p>`,
    code: { title: "Branch prediction and SIMD, seen from Python", py: R`
import numpy as np, time
a = np.random.default_rng(0).integers(0, 256, 5_000_000)
for name, arr in (("random order", a), ("sorted", np.sort(a))):
    t = time.perf_counter()
    total = int(np.sum(arr[arr >= 128]))        # vectorised: compiled, SIMD
    print(f"{name:12s} vectorised {time.perf_counter() - t:.3f}s")
small = a[:300_000]
t = time.perf_counter(); s = 0
for v in small:                                  # interpreted: ~100x slower per element
    if v >= 128: s += v
print(f"python loop on 6% of the data {time.perf_counter() - t:.3f}s")
` },
    recall: [["What is SIMD?", "Single Instruction, Multiple Data: one instruction processes a vector of values."], ["What does branch prediction do?", "Guesses branch outcomes to keep the pipeline full; wrong guesses cost cycles."], ["amd64 vs arm64?", "x86-64 (Intel/AMD) vs 64-bit ARM (Apple silicon, Graviton, Grace)."]],
  },
  {
    id: "memory", title: "The memory hierarchy and latency numbers",
    lead: "Computation is cheap; moving data is expensive. Performance is mostly about keeping data close to the compute.",
    body: `<table class="mini-table"><thead><tr><th>Level</th><th>Typical size</th><th>Latency</th><th>Bandwidth</th></tr></thead><tbody>
<tr><td>Registers</td><td>&lt; 1 KB</td><td>~0.3 ns</td><td>—</td></tr>
<tr><td>L1 cache (per core)</td><td>32–192 KB</td><td>~1 ns</td><td>TB/s</td></tr>
<tr><td>L2 cache</td><td>1–16 MB</td><td>~4 ns</td><td></td></tr>
<tr><td>L3 cache (shared)</td><td>32–512 MB</td><td>~10–40 ns</td><td></td></tr>
<tr><td>DRAM (RAM)</td><td>16 GB – 2+ TB</td><td>~80–100 ns</td><td>50–800 GB/s</td></tr>
<tr><td>GPU HBM</td><td>80–288 GB per GPU</td><td>~µs-scale access</td><td>3–8 TB/s</td></tr>
<tr><td>NVMe SSD</td><td>TBs</td><td>~20–100 µs</td><td>3–14 GB/s</td></tr>
<tr><td>Network (same datacentre)</td><td>—</td><td>~0.5 ms round trip</td><td>10–400+ Gb/s</td></tr>
<tr><td>Network (cross-continent)</td><td>—</td><td>~150 ms</td><td></td></tr></tbody></table>
<p>Caches work because of <b>locality</b>: programs reuse recent data (temporal) and access neighbouring addresses (spatial). Data moves in 64-byte <b>cache lines</b>, so iterating along contiguous memory is fast and jumping around (strided or random access) is slow. Row-major arrays (NumPy, C) should be traversed row by row.</p>
<p><b>Arithmetic intensity</b> = FLOPs per byte moved. Low-intensity work (element-wise ops, LLM decoding at batch size 1) is <b>memory-bound</b>; high-intensity work (large matmuls) is <b>compute-bound</b>. The <b>roofline model</b> plots both limits.</p>`,
    code: { title: "Cache effects: row vs column traversal", py: R`
import numpy as np, time
A = np.random.rand(6000, 6000)            # row-major (C order)
t = time.perf_counter(); s = sum(A[i, :].sum() for i in range(6000)); r = time.perf_counter() - t
t = time.perf_counter(); s = sum(A[:, j].sum() for j in range(6000)); c = time.perf_counter() - t
print(f"rows {r:.2f}s  columns {c:.2f}s  -> columns are {c / r:.1f}x slower (strided access)")

# arithmetic intensity of y = W x for a 4096x4096 fp16 matrix (one token, batch 1)
flops = 2 * 4096 * 4096; bytes_moved = 4096 * 4096 * 2
print("FLOPs per byte:", flops / bytes_moved, "-> memory-bound; batching 64 tokens raises it to", 64 * flops / bytes_moved)
` },
    recall: [["Approximate DRAM latency?", "~100 ns."], ["What is arithmetic intensity?", "FLOPs performed per byte moved from memory."], ["Why is column traversal of a row-major array slow?", "Strided access wastes cache lines; little spatial locality."]],
  },
  {
    id: "parallel", title: "Cores, threads and parallelism",
    lead: "Modern chips have many cores. Using them needs the right kind of parallelism.",
    body: `<p><b>Cores</b> run instruction streams independently. <b>Hyper-threading / SMT</b> lets one core interleave two threads to hide stalls (not 2× the speed). Server CPUs have 64–192+ cores (AMD EPYC, Intel Xeon, ARM Graviton/Grace).</p>
<p><b>Kinds of parallelism:</b> instruction-level (pipelines), data-level (SIMD, GPUs), thread-level (cores), and distributed (many machines). <b>Amdahl's law:</b> if a fraction p of the work parallelises across n workers, speed-up = 1 / ((1 − p) + p/n). With 5% serial work, the maximum speed-up is 20× no matter how many cores.</p>
<p><b>Concurrency hazards:</b> race conditions (two threads update shared data), deadlocks (each waits for the other's lock), and false sharing (threads writing different variables in the same cache line). Rust prevents data races at compile time; Python's GIL serialises Python bytecode.</p>
<p><b>NUMA:</b> on multi-socket servers, memory attached to the other CPU socket is slower; pin data loaders and GPU processes to the right socket for best throughput.</p>`,
    code: { title: "Amdahl's law and a process pool", py: R`
from concurrent.futures import ProcessPoolExecutor
import os, time, math
def amdahl(p, n): return 1 / ((1 - p) + p / n)
for n in (2, 8, 64, 1024):
    print(f"{n:>5} cores, 95% parallel -> speed-up {amdahl(0.95, n):.1f}x")

def work(k): return sum(math.sqrt(i) for i in range(k))
if __name__ == "__main__":
    jobs = [3_000_000] * 8
    t = time.perf_counter(); [work(j) for j in jobs]; seq = time.perf_counter() - t
    t = time.perf_counter()
    with ProcessPoolExecutor(os.cpu_count()) as ex: list(ex.map(work, jobs))
    print(f"sequential {seq:.2f}s, {os.cpu_count()} processes {time.perf_counter() - t:.2f}s")
` },
    recall: [["Amdahl's law?", "Speed-up = 1/((1−p) + p/n)."], ["What is a race condition?", "Result depends on timing of unsynchronised access to shared data."], ["What is NUMA?", "Non-uniform memory access: memory near another socket is slower."]],
  },
  {
    id: "os", title: "Operating systems: processes, virtual memory, scheduling and I/O",
    lead: "The OS shares the hardware safely among programs. Its abstractions explain many 'mysterious' behaviours.",
    body: `<p><b>Kernel vs user space:</b> the kernel controls hardware; programs ask it for services via <b>system calls</b> (open, read, write, mmap, fork, socket).</p>
<p><b>Processes</b> have their own <b>virtual address space</b>: the OS maps virtual pages (4 KB, or 2 MB/1 GB huge pages) to physical memory. Benefits: isolation, and tricks like <b>memory-mapping</b> files (<code>mmap</code>) so huge datasets and model weights (safetensors, Arrow, GGUF) load lazily and are shared between processes. When RAM runs out, pages are swapped to disk (very slow) or the OOM killer stops a process.</p>
<p><b>Threads</b> share their process's memory. The <b>scheduler</b> decides which thread runs on which core and when (time slices, priorities).</p>
<p><b>I/O:</b> reading files goes through the <b>page cache</b> (recently read data stays in RAM, so the second epoch is faster). Asynchronous I/O (epoll, io_uring) lets servers handle thousands of connections per thread.</p>
<p><b>Containers</b> are just processes with isolated views (namespaces) and resource limits (cgroups), sharing the host kernel. <b>Virtual machines</b> run a whole separate kernel on a hypervisor.</p>`,
    code: { title: "Memory-map a large array instead of loading it", py: R`
import numpy as np, os, time
path = "big_embeddings.f32"
N, D = 2_000_000, 256                                           # ~2 GB
if not os.path.exists(path):
    mm = np.memmap(path, dtype=np.float32, mode="w+", shape=(N, D)); mm[:1000] = 1.0; mm.flush(); del mm
t = time.perf_counter()
emb = np.memmap(path, dtype=np.float32, mode="r", shape=(N, D))   # instant: nothing read yet
print("opened in", round(time.perf_counter() - t, 4), "s")
print(emb[123_456].sum(), emb[:1000].mean())                    # pages load on demand
` },
    recall: [["What is a system call?", "A request from a user program to the kernel for a privileged service."], ["Why use mmap for model weights?", "Lazy loading, no copy into process memory, and sharing between processes via the page cache."], ["Container vs VM?", "Container: isolated processes sharing the host kernel; VM: full guest OS on a hypervisor."]],
  },
  {
    id: "storage", title: "Storage and file systems",
    lead: "Datasets and checkpoints are large. Where they live determines how fast you can train and recover.",
    body: `<p><b>Devices:</b> HDDs (cheap, slow random access), SATA SSDs, NVMe SSDs (fast, local to the machine), network file systems (NFS, Lustre, GPFS, Weka on clusters), and <b>object storage</b> (S3, GCS, Azure Blob, Cloudflare R2): virtually unlimited, cheap, accessed over HTTP by key, high throughput in parallel but higher latency per request.</p>
<p><b>Formats for throughput:</b> many tiny files are slow (metadata overhead); pack into shards (WebDataset tar files, Parquet, Arrow, TFRecord, MosaicML MDS) and stream them. Columnar formats (Parquet) read only needed columns.</p>
<p><b>Checkpoints:</b> large models need fast parallel writes; write asynchronously, keep the last N, and copy to object storage for durability. Use checksums to verify.</p>
<p><b>RAID and durability:</b> redundancy protects against disk failure, but backups (separate copies) protect against mistakes.</p>`,
    code: { title: "Shard a dataset into Parquet files and read selectively", py: R`
import polars as pl, numpy as np, pathlib
out = pathlib.Path("shards"); out.mkdir(exist_ok=True)
rng = np.random.default_rng(0)
for i in range(4):
    df = pl.DataFrame({"id": np.arange(i * 250_000, (i + 1) * 250_000), "text_len": rng.integers(10, 4000, 250_000),
                       "lang": rng.choice(["en", "hi", "zh", "es"], 250_000), "score": rng.random(250_000)})
    df.write_parquet(out / f"part-{i:05d}.parquet", compression="zstd")
q = (pl.scan_parquet("shards/*.parquet")                      # lazy: reads only needed columns/rows
       .filter((pl.col("lang") == "hi") & (pl.col("score") > 0.9))
       .select("id", "text_len").collect())
print(q.shape)
` },
    recall: [["Why avoid millions of tiny files?", "Per-file metadata/open overhead dominates; shard into larger files."], ["Object storage strengths?", "Cheap, durable, scalable, high parallel throughput (but per-request latency)."], ["Why Parquet for analytics?", "Columnar and compressed: read only the needed columns."]],
  },
  ],
  cheats: [
    ["Formats", "FP32 1/8/23 · FP16 1/5/10 · BF16 1/8/7 · FP8 E4M3/E5M2 · FP4 · INT8/INT4 + scales"],
    ["Quantise", "q = round(x/s); per-block scales for outliers"],
    ["CPU tricks", "pipeline · out-of-order · branch prediction · SIMD (AVX/NEON) · AMX"],
    ["Latency ladder", "L1 1ns · RAM 100ns · NVMe 50µs · DC network 0.5ms · cross-continent 150ms"],
    ["Bound", "intensity = FLOPs/byte; low → memory-bound, high → compute-bound (roofline)"],
    ["Parallelism", "SIMD · threads/cores · processes · distributed; Amdahl 1/((1−p)+p/n)"],
    ["OS", "syscalls · virtual memory · mmap · page cache · scheduler · namespaces + cgroups"],
    ["Storage", "NVMe local · NFS/Lustre · object storage; shard into Parquet/WebDataset"],
  ],
  projects: [["Precision explorer", "Run a small model in FP32, BF16, FP16, INT8 and INT4 and chart accuracy vs memory and speed."], ["Roofline", "Benchmark element-wise add vs large matmul on your CPU/GPU and place them on a roofline chart."]],
  resources: [["Computer Systems: A Programmer's Perspective", "https://csapp.cs.cmu.edu/"], ["Operating Systems: Three Easy Pieces (free)", "https://pages.cs.wisc.edu/~remzi/OSTEP/"], ["Latency numbers every programmer should know", "https://colin-scott.github.io/personal_website/research/interactive_latency.html"], ["What every programmer should know about memory (Drepper)", "https://people.freebsd.org/~lstewart/articles/cpumemory.pdf"]],
});
})();
