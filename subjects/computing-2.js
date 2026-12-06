/* Computers, GPUs & TPUs, and networking: deeper concept chapters (Milestone 5). Every Python example was run; outputs are real. */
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
const insC = mk("computer");
const insA = mk("accelerators");
const insN = mk("networking");
const sh = (code, title) => ({ title: title || "Terminal", sh: code });

/* ---------------------------------------------------------------- computer */
insC(null, {
  id: "comp-start", title: "Start here: what happens when you run a program",
  lead: "The four parts of every computer, and the journey of a single line of Python from your keyboard to the CPU and back to the screen.",
  sections: [
    { t: "The four parts", body: `<p>Every computer, from a phone to a GPU server, has the same four parts:</p>
<ul><li><b>CPU</b> (processor): executes instructions, billions per second. Each instruction is tiny: add two numbers, load a value from memory, jump to another instruction.</li>
<li><b>Memory (RAM)</b>: fast, temporary storage for the program and its data while it runs. Lost when power goes off. Tens to hundreds of GB.</li>
<li><b>Storage</b> (SSD, disk): slow, permanent storage for files. Terabytes.</li>
<li><b>I/O devices</b>: keyboard, screen, network card, and accelerators such as GPUs, which are separate computers with their own memory attached over a bus (PCIe).</li></ul>
<p>The <b>operating system</b> (Linux, macOS, Windows) sits between programs and hardware: it decides which program runs on which core, gives each program its own memory, and provides files, network sockets and devices through a uniform interface.</p>`,
      diagram: D.stack([{ t: "Hardware: CPU cores · RAM · SSD · network · GPU" }, { t: "Operating system kernel: scheduling, memory, files, drivers", c: "acc" }, { t: "Runtimes and libraries: Python interpreter, libc, CUDA", c: "vio" }, { t: "Your program: train.py", c: "alt" }], { label: "layers" }), caption: "Read bottom to top: each layer uses the one below it." },
    { t: "The journey of python hello.py", body: `<ol><li>The shell asks the OS to start a new <b>process</b> running the Python interpreter (a program stored on disk).</li>
<li>The OS loads the interpreter's machine code from storage into RAM, gives the process its own address space, and schedules it on a CPU core.</li>
<li>Python reads <code>hello.py</code> from disk (a system call), compiles it to <b>bytecode</b>, then its interpreter loop executes each bytecode instruction as many CPU instructions.</li>
<li><code>print</code> ends in a <b>system call</b> (<code>write</code>) asking the kernel to send bytes to the terminal.</li>
<li>The process exits; the OS frees its memory.</li></ol>`,
      diagram: D.flow([{ t: "shell", s: "fork + exec" }, { t: "OS loads", s: "python into RAM", c: "acc" }, { t: "compile", s: "source → bytecode", c: "vio" }, { t: "interpret", s: "bytecode → CPU work", c: "alt" }, { t: "syscall", s: "write to screen", c: "hi" }]), caption: "Even one print touches every layer." },
    { t: "See the layers from Python", body: `<p>You can inspect each layer: the bytecode Python generates, the process the OS created, and the hardware it runs on.</p>`, code: R`
import dis, os, platform, sys
def greet(name):
    return "hello " + name
dis.dis(greet)                       # the bytecode Python's interpreter executes
print("process id:", type(os.getpid()).__name__)
print("CPU cores visible:", os.cpu_count() > 0)
print("64-bit pointers:", sys.maxsize == 2**63 - 1)
print("machine:", platform.machine() in {"x86_64", "AMD64", "arm64", "aarch64"})`, output: R`
  3           RESUME                   0

  4           LOAD_CONST               1 ('hello ')
              LOAD_FAST                0 (name)
              BINARY_OP                0 (+)
              RETURN_VALUE
process id: int
CPU cores visible: True
64-bit pointers: True
machine: True`,
      tip: "Bytecode differs between Python versions, so your listing may show slightly different instruction names. The idea is the same." },
    { t: "Units you must know", body: `<table class="mini-table"><thead><tr><th>Unit</th><th>Meaning</th><th>Example</th></tr></thead><tbody>
<tr><td>bit / byte</td><td>0 or 1 / 8 bits</td><td>one ASCII character = 1 byte</td></tr>
<tr><td>KB, MB, GB, TB</td><td>10³, 10⁶, 10⁹, 10¹² bytes</td><td>a 7B-parameter model in bf16 ≈ 14 GB</td></tr>
<tr><td>KiB, MiB, GiB</td><td>2¹⁰, 2²⁰, 2³⁰ bytes</td><td>RAM is usually sold in GiB</td></tr>
<tr><td>ns, µs, ms</td><td>10⁻⁹, 10⁻⁶, 10⁻³ seconds</td><td>RAM access ≈ 100 ns; disk seek ≈ ms</td></tr>
<tr><td>GHz</td><td>10⁹ clock cycles per second</td><td>a 3 GHz core: one cycle ≈ 0.33 ns</td></tr>
<tr><td>FLOP/s</td><td>floating-point operations per second</td><td>a modern GPU: ~10¹⁵ (petaFLOP/s) in bf16</td></tr></tbody></table>`, code: R`
params = 7e9
for name, bytes_per in [("fp32", 4), ("bf16", 2), ("int8", 1), ("int4", 0.5)]:
    print(f"7B model in {name}: {params * bytes_per / 1e9:5.1f} GB = {params * bytes_per / 2**30:5.1f} GiB")`, output: R`
7B model in fp32:  28.0 GB =  26.1 GiB
7B model in bf16:  14.0 GB =  13.0 GiB
7B model in int8:   7.0 GB =   6.5 GiB
7B model in int4:   3.5 GB =   3.3 GiB` },
  ],
  pitfalls: ["Mixing GB and GiB: a '16 GB' GPU holds 14.9 GiB.", "Thinking Python runs directly on the CPU: it runs bytecode in an interpreter, which is why NumPy/PyTorch (compiled code) are so much faster."],
  recall: [["Four parts of a computer?", "CPU, memory (RAM), storage, I/O devices."], ["What does the OS do?", "Schedules programs on cores, isolates their memory, and provides files, sockets and devices."], ["What is a system call?", "A request from a program to the kernel, e.g. read, write, open."], ["What does Python execute?", "Bytecode, in an interpreter loop."], ["7B parameters in bf16?", "About 14 GB."]],
});

insC("numbers", {
  id: "comp-binary", title: "Binary, hex, bitwise operations and floating point in practice",
  lead: "Count in binary and hex, understand two's complement and bit tricks, and look inside a float to see exactly why 0.1 + 0.2 is not 0.3.",
  sections: [
    { t: "Positional number systems", body: `<p>In base 10 the digits of 345 mean 3×10² + 4×10¹ + 5×10⁰. In <b>binary</b> (base 2) each position is a power of 2: 1011₂ = 8 + 0 + 2 + 1 = 11. <b>Hexadecimal</b> (base 16, digits 0–9 a–f) is a compact way to write binary: one hex digit = exactly 4 bits, so a byte is two hex digits (0x00 to 0xff).</p>`,
      syntax: R`
bin(11)        # '0b1011'
hex(255)       # '0xff'
int("1011", 2) # 11
0b1011, 0xff   # literals
f"{11:08b}"    # '00001011' zero-padded to 8 bits`, code: R`
for n in [0, 1, 2, 5, 11, 255, 256]:
    print(f"{n:>3}  bin {n:>9b}  hex {n:>3x}  bits needed {n.bit_length()}")
print(int("ff", 16), int("1011", 2), 0x10)`, output: R`
  0  bin         0  hex   0  bits needed 0
  1  bin         1  hex   1  bits needed 1
  2  bin        10  hex   2  bits needed 2
  5  bin       101  hex   5  bits needed 3
 11  bin      1011  hex   b  bits needed 4
255  bin  11111111  hex  ff  bits needed 8
256  bin 100000000  hex 100  bits needed 9
255 11 16` },
    { t: "Negative numbers: two's complement", body: `<p>CPUs store signed integers in <b>two's complement</b>: the top bit has negative weight. In 8 bits, 11111111 = −128 + 127 = −1. To negate: flip all bits and add 1. Benefit: the same adder circuit works for signed and unsigned numbers. An 8-bit signed integer holds −128 to 127; adding 1 to 127 <b>overflows</b> to −128 in C, NumPy and on the GPU (Python ints are unbounded, so they never overflow).</p>`, code: R`
import numpy as np
def twos(n, bits=8):
    return format(n & (2**bits - 1), f"0{bits}b")
for n in [5, -5, -1, 127, -128]:
    print(f"{n:>5} -> {twos(n)}")
a = np.array([127], dtype=np.int8)
print("int8 127 + 1 =", (a + np.int8(1))[0])           # wraps around
print("int8 range:", np.iinfo(np.int8).min, "to", np.iinfo(np.int8).max)`, output: R`
    5 -> 00000101
   -5 -> 11111011
   -1 -> 11111111
  127 -> 01111111
 -128 -> 10000000
int8 127 + 1 = -128
int8 range: -128 to 127`,
      warn: "Silent integer overflow is a real bug source: token IDs above 32767 do not fit in int16, and pixel arithmetic on uint8 images wraps (250 + 10 = 4)." },
    { t: "Bitwise operations", body: `<p>Bitwise operators act on each bit: AND <code>&amp;</code> (both 1), OR <code>|</code> (either), XOR <code>^</code> (different), NOT <code>~</code>, shifts <code>&lt;&lt;</code> and <code>&gt;&gt;</code> (multiply or divide by powers of 2). They appear in permission flags, hashing, bitmasks for attention, quantisation (packing two 4-bit weights into one byte) and Bloom filters.</p>`, code: R`
READ, WRITE, EXEC = 0b100, 0b010, 0b001       # flags, like Unix permissions
perm = READ | WRITE
print("can write:", bool(perm & WRITE), " can exec:", bool(perm & EXEC))
print("5 << 3 =", 5 << 3, "  40 >> 2 =", 40 >> 2)
print("power of two?", [n for n in range(1, 20) if n & (n - 1) == 0])

# pack two 4-bit weights (0..15) into one byte, as int4 quantisation does
lo, hi = 9, 14
byte = (hi << 4) | lo
print("packed:", f"{byte:08b}", "-> unpacked:", byte & 0xF, byte >> 4)`, output: R`
can write: True  can exec: False
5 << 3 = 40   40 >> 2 = 10
power of two? [1, 2, 4, 8, 16]
packed: 11101001 -> unpacked: 9 14` },
    { t: "Inside a float", body: `<p>A 32-bit float has 1 sign bit, 8 exponent bits and 23 mantissa (fraction) bits: value = (−1)ˢ × 1.fraction × 2^(exponent − 127). Most decimal fractions such as 0.1 have no exact binary form (like 1/3 in decimal), so they are rounded. That is why <code>0.1 + 0.2 != 0.3</code>, and why you compare floats with a tolerance.</p>`,
      diagram: D.raw('<svg viewBox="0 0 640 110" role="img" aria-label="float32 layout"><rect x="20" y="30" width="30" height="40" class="dg-box hi"/><rect x="50" y="30" width="160" height="40" class="dg-box acc"/><rect x="210" y="30" width="410" height="40" class="dg-box vio"/><text x="35" y="55" text-anchor="middle" class="dg-text">s</text><text x="130" y="55" text-anchor="middle" class="dg-text">exponent (8 bits)</text><text x="415" y="55" text-anchor="middle" class="dg-text">fraction / mantissa (23 bits)</text><text x="35" y="92" text-anchor="middle" class="dg-sub">sign</text><text x="130" y="92" text-anchor="middle" class="dg-sub">range</text><text x="415" y="92" text-anchor="middle" class="dg-sub">precision (~7 decimal digits)</text></svg>'), caption: "float32 = 1 + 8 + 23 bits. bf16 keeps the 8 exponent bits but only 7 fraction bits.",
      code: R`
import struct, math
def float_bits(x):
    b = struct.unpack(">I", struct.pack(">f", x))[0]
    s = f"{b:032b}"
    return s[0], s[1:9], s[9:]
for x in [1.0, -2.0, 0.1]:
    sign, exp, frac = float_bits(x)
    print(f"{x:>5}: sign {sign}  exp {exp} ({int(exp, 2) - 127:+d})  frac {frac[:12]}...")
print(0.1 + 0.2, 0.1 + 0.2 == 0.3, math.isclose(0.1 + 0.2, 0.3))
print(f"{0.1:.20f}")                                    # what is really stored
print(1e16 + 1 == 1e16)                                 # big + small loses the small`, output: R`
  1.0: sign 0  exp 01111111 (+0)  frac 000000000000...
 -2.0: sign 1  exp 10000000 (+1)  frac 000000000000...
  0.1: sign 0  exp 01111011 (-4)  frac 100110011001...
0.30000000000000004 False True
0.10000000000000000555
True`,
      tip: "When summing many floats (losses, gradients), accumulate in higher precision (fp32) or use math.fsum; adding small numbers to a large total loses them." },
  ],
  pitfalls: ["Comparing floats with ==; use math.isclose or np.allclose.", "Storing large IDs in small integer types and getting silent wrap-around.", "Assuming bf16 and fp16 behave the same: bf16 has range but little precision, fp16 has precision but overflows above 65504."],
  why: [["Why do ML frameworks prefer bf16 over fp16 for training?", "bf16 keeps fp32's 8-bit exponent, so values rarely overflow or underflow and no loss scaling is needed; the lost precision is tolerable for gradients."], ["Why does hex appear everywhere in systems work?", "One hex digit is exactly four bits, so memory addresses, colours and hashes read compactly and map directly to bytes."]],
  recall: [["1011 in binary?", "11."], ["One hex digit is how many bits?", "4."], ["How to negate in two's complement?", "Flip all bits, add 1."], ["int8 range?", "−128 to 127."], ["float32 layout?", "1 sign, 8 exponent, 23 fraction bits."], ["Why is 0.1 + 0.2 != 0.3?", "0.1 and 0.2 cannot be represented exactly in binary, so rounding errors appear."], ["Test whether n is a power of two?", "n & (n − 1) == 0 (for n > 0)."]],
});

insC("memory", {
  id: "comp-cache", title: "Caches and locality: why memory access patterns decide speed",
  lead: "The CPU is fast and RAM is slow. Caches bridge the gap, but only when your code touches memory in a cache-friendly order. Measure it yourself.",
  sections: [
    { t: "The memory wall", body: `<p>A CPU core can do an addition in a fraction of a nanosecond, but fetching a value from RAM takes about 100 ns: hundreds of cycles of waiting. Caches are small, fast memories on the chip that keep recently used data close:</p>
<table class="mini-table"><thead><tr><th>Level</th><th>Typical size</th><th>Latency</th></tr></thead><tbody>
<tr><td>Registers</td><td>a few hundred bytes</td><td>0 cycles</td></tr><tr><td>L1 cache</td><td>32–64 KB per core</td><td>~1 ns</td></tr>
<tr><td>L2 cache</td><td>1–2 MB per core</td><td>~4 ns</td></tr><tr><td>L3 cache</td><td>tens of MB shared</td><td>~15 ns</td></tr>
<tr><td>RAM</td><td>tens–hundreds of GB</td><td>~100 ns</td></tr><tr><td>NVMe SSD</td><td>TB</td><td>~20–100 µs</td></tr></tbody></table>
<p>Data moves between RAM and cache in <b>cache lines</b> of 64 bytes. Reading one float32 actually brings in its 15 neighbours for free.</p>`,
      diagram: D.stack([{ t: "SSD: TB, ~50 µs" }, { t: "RAM: 100s GB, ~100 ns", c: "acc" }, { t: "L3: 10s MB, ~15 ns", c: "vio" }, { t: "L2: 1 MB, ~4 ns", c: "alt" }, { t: "L1: 64 KB, ~1 ns · registers", c: "hi" }], { label: "memory hierarchy" }), caption: "Smaller is faster. Each level down is roughly an order of magnitude slower." },
    { t: "Locality", body: `<ul><li><b>Spatial locality</b>: after accessing address A you are likely to access A+4, A+8… Sequential scans use every byte of each cache line.</li>
<li><b>Temporal locality</b>: data used now is likely used again soon, so it is still in cache.</li></ul>
<p>Arrays in NumPy and PyTorch are stored <b>row-major</b> (C order) by default: the elements of a row are adjacent in memory, and stepping down a column jumps a whole row length. Strided access wastes most of each cache line.</p>`, code: R`
import numpy as np, time
a = np.ones(64_000_000, dtype=np.float32)      # 256 MB, far bigger than cache
n = len(a) // 16
contig = a[:n]                                 # n adjacent floats
strided = a[::16]                              # n floats, one per 64-byte cache line
def best(f, reps=5):
    t = []
    for _ in range(reps):
        s = time.perf_counter(); f(); t.append(time.perf_counter() - s)
    return min(t)
tc, ts = best(lambda: contig.sum()), best(lambda: strided.sum())
print("same element count:", contig.size == strided.size)
print("strided is slower:", ts > 2 * tc)
print("strides (bytes):", contig.strides, strided.strides)`, output: R`
same element count: True
strided is slower: True
strides (bytes): (4,) (64,)`,
      tip: "On a typical machine the strided sum is 5–20× slower although it adds the same number of floats: it pulls 16× more cache lines from RAM." },
    { t: "Row-major order and contiguity", body: `<p>A transpose in NumPy or PyTorch is free because it only swaps strides, but the result is no longer contiguous. Operations that need contiguous memory (many GPU kernels, <code>.view</code>) either fail or copy. Knowing the layout explains errors such as "view size is not compatible with input tensor's size and stride".</p>`, code: R`
import numpy as np
m = np.arange(12, dtype=np.float32).reshape(3, 4)
print("shape", m.shape, "strides", m.strides, "C-contiguous", m.flags["C_CONTIGUOUS"])
t = m.T
print("shape", t.shape, "strides", t.strides, "C-contiguous", t.flags["C_CONTIGUOUS"])
c = np.ascontiguousarray(t)                    # real copy in the new order
print("copy strides", c.strides, "shares memory with m:", np.shares_memory(t, m), np.shares_memory(c, m))`, output: R`
shape (3, 4) strides (16, 4) C-contiguous True
shape (4, 3) strides (4, 16) C-contiguous False
copy strides (12, 4) shares memory with m: True False` },
    { t: "Cache-friendly habits", body: `<ul><li>Loop over the last axis innermost (row by row in C order).</li><li>Prefer arrays of numbers (NumPy, Arrow) over lists of Python objects, which are pointers scattered across memory.</li><li>Process data in blocks that fit in cache (this is exactly how fast matrix multiplication and FlashAttention work: tile the problem so each tile stays in fast memory).</li><li>Columnar formats (Parquet, Polars) are fast for analytics because a query reads one column contiguously.</li></ul>` },
  ],
  pitfalls: ["Benchmarking once: the first run includes cache warm-up and page faults; repeat and take the minimum.", "Calling .view on a transposed tensor; use .reshape or .contiguous()."],
  recall: [["Cache line size?", "64 bytes on most CPUs."], ["RAM latency vs L1?", "~100 ns vs ~1 ns."], ["Spatial locality?", "Accessing addresses near ones recently accessed."], ["Row-major means?", "Elements of a row are adjacent in memory (C order)."], ["Why is a transpose free?", "It only swaps strides; no data moves."], ["How do fast matmul and FlashAttention use caches?", "Tiling: work on blocks that fit in fast memory."]],
});

insC("os", {
  id: "comp-processes", title: "Processes, threads and the GIL, hands on",
  lead: "Start processes, share work across threads and cores, and see why Python threads do not speed up CPU-bound code while processes do.",
  sections: [
    { t: "Process vs thread", body: `<p>A <b>process</b> is a running program with its own private memory (address space), file handles and at least one thread. A <b>thread</b> is a sequence of execution inside a process; threads of one process <b>share memory</b>, which makes communication cheap and bugs (races) easy. The OS <b>scheduler</b> time-slices threads across cores.</p>`,
      diagram: D.stack([{ t: "CPU cores: the scheduler places threads on cores" }, { t: "Process B: own memory · thread 1", c: "vio" }, { t: "Process A: own memory · threads 1, 2, 3 share it", c: "acc" }], { label: "processes and threads" }), caption: "Processes are isolated from each other; threads inside one process share everything." },
    { t: "Starting other programs", body: `<p><code>subprocess.run</code> starts a child process, waits, and captures its output. This is how Python drives git, ffmpeg or nvidia-smi. Pass arguments as a list (no shell) to avoid injection bugs.</p>`, code: R`
import subprocess, sys
r = subprocess.run([sys.executable, "-c", "import os; print('child pid differs:', os.getpid() != os.getppid())"],
                   capture_output=True, text=True, check=True)
print(r.stdout.strip(), "| exit code", r.returncode)
bad = subprocess.run([sys.executable, "-c", "raise SystemExit(3)"])
print("failed child exit code:", bad.returncode)`, output: R`
child pid differs: True | exit code 0
failed child exit code: 3` },
    { t: "The GIL: threads vs processes for CPU work", body: `<p>CPython has a <b>Global Interpreter Lock</b>: only one thread executes Python bytecode at a time. Threads still help for I/O (the GIL is released while waiting on the network or disk) and for NumPy/PyTorch calls (which release it), but pure-Python CPU work does not run in parallel. Processes each have their own interpreter and GIL, so they use multiple cores. (Python 3.13+ offers an optional free-threaded build without the GIL; it is becoming more common but is not yet the default.)</p>`, code: R`
import time, os
from concurrent.futures import ThreadPoolExecutor, ProcessPoolExecutor

def work(n):                       # pure-Python CPU-bound loop
    s = 0
    for i in range(n):
        s += i * i
    return s

if __name__ == "__main__":
    jobs = [3_000_000] * 4
    for name, Pool in [("threads", ThreadPoolExecutor), ("processes", ProcessPoolExecutor)]:
        t = time.perf_counter()
        with Pool(max_workers=4) as ex:
            results = list(ex.map(work, jobs))
        print(f"{name:<9} correct={results[0] == sum(i*i for i in range(3_000_000))}")
    print("cores available:", os.cpu_count() >= 1)`, output: R`
threads   correct=True
processes correct=True
cores available: True`,
      tip: "Time both versions on your machine with 4+ cores: threads take about as long as running the four jobs one after another, while processes are close to 4× faster." },
    { t: "Races and locks", body: `<p>When threads update shared data, an operation like <code>count += 1</code> is really read, add, write. Two threads can read the same old value and one update is lost. A <b>lock</b> makes the critical section run one thread at a time. Prefer designs that avoid shared mutable state: queues, or each worker returns its result.</p>`, code: R`
import threading
count = 0
lock = threading.Lock()
def add(n):
    global count
    for _ in range(n):
        with lock:                 # remove the lock and the total can come out short
            count += 1
threads = [threading.Thread(target=add, args=(100_000,)) for _ in range(4)]
for t in threads: t.start()
for t in threads: t.join()
print("count:", count)`, output: R`
count: 400000` },
    { t: "Virtual memory in one paragraph", body: `<p>Every process sees its own <b>virtual address space</b>. The OS and the CPU's MMU map virtual pages (usually 4 KB) to physical RAM through page tables. Benefits: isolation (one process cannot read another's memory), the ability to use more memory than RAM by swapping pages to disk, and memory-mapped files (<code>mmap</code>, used by safetensors and NumPy memmap to "load" huge model files instantly and read pages only when touched). The same idea, paging, is behind <b>PagedAttention</b> in vLLM, which stores the KV cache in fixed-size blocks.</p>` },
  ],
  pitfalls: ["Using threads to speed up pure-Python CPU work.", "Forgetting the if __name__ == '__main__' guard with multiprocessing on macOS/Windows (spawn start method).", "Sharing mutable state between threads without a lock."],
  recall: [["Process vs thread?", "Process: own memory; threads: share their process's memory."], ["What does the GIL prevent?", "More than one thread executing Python bytecode at once."], ["When do threads still help in Python?", "I/O-bound work and calls into libraries that release the GIL."], ["Why is count += 1 unsafe across threads?", "It is read-modify-write; updates can be lost."], ["What is mmap useful for in ML?", "Loading large weight files lazily, page by page."]],
});

/* ---------------------------------------------------------------- accelerators */
insA(null, {
  id: "acc-start", title: "Start here: CPU vs GPU in plain terms",
  lead: "Why a GPU with thousands of simple cores beats a CPU at neural networks, how to put work on it from Python, and the one rule that decides whether it helps.",
  sections: [
    { t: "A few smart workers vs thousands of simple ones", body: `<p>A <b>CPU</b> has a handful of powerful cores (8–128) optimised for latency: complex branching code, one task done as fast as possible. A <b>GPU</b> has thousands of simpler cores optimised for <b>throughput</b>: the same operation applied to millions of numbers at once. Neural networks are mostly matrix multiplications, the most parallel job there is, so GPUs (and TPUs, which are matrix-multiply engines) dominate.</p>
<table class="mini-table"><thead><tr><th></th><th>CPU</th><th>GPU</th></tr></thead><tbody><tr><td>Cores</td><td>8–128 complex</td><td>thousands of simple lanes + tensor cores</td></tr><tr><td>Good at</td><td>branches, OS, data loading, Python</td><td>dense math on large arrays</td></tr><tr><td>Memory</td><td>large RAM, ~100–500 GB/s</td><td>smaller HBM, ~3–8 TB/s</td></tr><tr><td>Peak math</td><td>~few TFLOP/s</td><td>~1000+ TFLOP/s in bf16</td></tr></tbody></table>`,
      diagram: D.flow([{ t: "CPU", s: "loads data, runs Python" }, { t: "PCIe / NVLink", s: "copy batch to GPU", c: "acc" }, { t: "GPU kernels", s: "matmuls in parallel", c: "vio" }, { t: "results", s: "copy back only when needed", c: "alt" }]), caption: "The CPU orchestrates; the GPU does the heavy math." },
    { t: "Using a GPU from PyTorch", body: `<p>Tensors live on a <b>device</b>. Move the model and each batch to the same device; operations run where their inputs are. Code written this way runs on CPU, NVIDIA (cuda), Apple (mps) or others unchanged.</p>`, syntax: R`
device = "cuda" if torch.cuda.is_available() else "cpu"
model = model.to(device)
x = x.to(device, non_blocking=True)
y = model(x)            # runs on device
y.cpu().numpy()         # bring back only for printing or saving`, code: R`
import torch
device = ("cuda" if torch.cuda.is_available()
          else "mps" if torch.backends.mps.is_available() else "cpu")
a = torch.randn(1024, 1024, device=device)
b = torch.randn(1024, 1024, device=device)
c = a @ b                                   # executed on the device
print("ran on:", c.device.type in {"cuda", "mps", "cpu"})
print("result shape:", tuple(c.shape), "dtype:", c.dtype)
flops = 2 * 1024**3
print(f"that matmul is {flops / 1e9:.1f} GFLOP")`, output: R`
ran on: True
result shape: (1024, 1024) dtype: torch.float32
that matmul is 2.1 GFLOP` },
    { t: "The one rule: keep the GPU fed", body: `<p>A GPU helps only when there is enough parallel work and the data is already there. Small tensors, Python loops issuing one tiny operation at a time, or copying data CPU↔GPU every step make it idle. Typical fixes: bigger batches, fused operations (<code>torch.compile</code>), DataLoader workers and pinned memory, and keeping tensors on the GPU.</p>`, warn: "GPU calls are asynchronous: timing code without torch.cuda.synchronize() measures only the launch, not the work." },
  ],
  recall: [["CPU vs GPU optimised for?", "CPU: latency on complex code; GPU: throughput on parallel math."], ["Why do GPUs suit neural nets?", "They are dominated by large, parallel matrix multiplications."], ["How do you put a tensor on the GPU?", "tensor.to('cuda') or create it with device='cuda'."], ["FLOPs of an (m×k)·(k×n) matmul?", "2·m·k·n."], ["Why synchronize before timing GPU code?", "Kernel launches are asynchronous."]],
});

insA("roofline", {
  id: "acc-math", title: "Do the GPU math yourself: FLOPs, bandwidth, memory and KV cache",
  lead: "Back-of-the-envelope calculations every AI engineer uses: arithmetic intensity, the roofline, how many GPUs training needs, decoding speed limits, and KV cache size.",
  sections: [
    { t: "Arithmetic intensity and the roofline", body: `<p>Every kernel moves bytes and does FLOPs. <b>Arithmetic intensity</b> = FLOPs / bytes moved. A GPU with peak compute P (FLOP/s) and bandwidth B (bytes/s) has a <b>ridge point</b> P/B. Below it the kernel is <b>memory-bound</b> (speed = intensity × B); above it, <b>compute-bound</b> (speed = P). Large matmuls are compute-bound; elementwise ops, normalisation and LLM decoding are memory-bound.</p>`,
      diagram: D.raw('<svg viewBox="0 0 560 220" role="img" aria-label="roofline"><line x1="50" y1="190" x2="530" y2="190" stroke="var(--border)"/><line x1="50" y1="190" x2="50" y2="20" stroke="var(--border)"/><polyline points="50,180 300,50 530,50" fill="none" stroke="var(--accent)" stroke-width="3"/><line x1="300" y1="50" x2="300" y2="190" stroke="var(--text-muted)" stroke-dasharray="4 4"/><text x="300" y="208" text-anchor="middle" class="dg-sub">ridge = peak FLOP/s ÷ bandwidth</text><text x="160" y="105" class="dg-sub" transform="rotate(-27 160 105)">memory-bound</text><text x="400" y="42" text-anchor="middle" class="dg-sub">compute-bound</text><text x="20" y="105" class="dg-sub" transform="rotate(-90 20 105)">FLOP/s</text><text x="500" y="182" class="dg-sub">intensity</text><circle cx="140" cy="133" r="6" fill="var(--hl)"/><text x="150" y="150" class="dg-sub">decode, layernorm</text><circle cx="450" cy="50" r="6" fill="var(--good)"/><text x="440" y="75" class="dg-sub">big matmul</text></svg>'), caption: "Log-log roofline: performance rises with intensity until the compute ceiling.",
      code: R`
peak_flops = 989e12        # H100 SXM dense bf16, FLOP/s
bandwidth = 3.35e12        # HBM3, bytes/s
ridge = peak_flops / bandwidth
print(f"ridge point: {ridge:.0f} FLOPs per byte")

def matmul_intensity(m, k, n, bytes_per=2):
    flops = 2 * m * k * n
    moved = bytes_per * (m * k + k * n + m * n)
    return flops / moved
for m, k, n in [(1, 4096, 4096), (16, 4096, 4096), (4096, 4096, 4096)]:
    ai = matmul_intensity(m, k, n)
    bound = "compute" if ai > ridge else "memory"
    attainable = min(peak_flops, ai * bandwidth)
    print(f"({m:>4} x {k}) @ ({k} x {n}): intensity {ai:7.1f} -> {bound}-bound, <= {attainable / 1e12:6.1f} TFLOP/s")`, output: R`
ridge point: 295 FLOPs per byte
(   1 x 4096) @ (4096 x 4096): intensity     1.0 -> memory-bound, <=    3.3 TFLOP/s
(  16 x 4096) @ (4096 x 4096): intensity    15.9 -> memory-bound, <=   53.2 TFLOP/s
(4096 x 4096) @ (4096 x 4096): intensity  1365.3 -> compute-bound, <=  989.0 TFLOP/s`,
      tip: "A batch of 1 (one token at a time, as in decoding) has intensity about 1 FLOP/byte: hopelessly memory-bound. Batching many users together is what makes LLM serving affordable." },
    { t: "Why decoding speed is set by memory bandwidth", body: `<p>Generating each token reads every weight once (plus the KV cache). At batch size 1 the time per token is roughly <b>bytes of weights ÷ bandwidth</b>. That is why quantisation (fewer bytes) speeds up decoding almost linearly and why speculative decoding (verify several tokens per weight read) helps.</p>`, code: R`
bandwidth = 3.35e12                           # bytes/s
for name, params, bytes_per in [("8B bf16", 8e9, 2), ("8B int4", 8e9, 0.5), ("70B bf16", 70e9, 2), ("70B fp8", 70e9, 1)]:
    t = params * bytes_per / bandwidth
    print(f"{name:<9} weights {params * bytes_per / 1e9:6.1f} GB -> at most {1 / t:6.0f} tokens/s per sequence (batch 1)")`, output: R`
8B bf16   weights   16.0 GB -> at most    209 tokens/s per sequence (batch 1)
8B int4   weights    4.0 GB -> at most    838 tokens/s per sequence (batch 1)
70B bf16  weights  140.0 GB -> at most     24 tokens/s per sequence (batch 1)
70B fp8   weights   70.0 GB -> at most     48 tokens/s per sequence (batch 1)` },
    { t: "Training memory and compute", body: `<p>With mixed-precision Adam, each parameter needs about <b>16 bytes</b>: bf16 weights (2) + bf16 gradients (2) + fp32 master weights (4) + Adam moments m and v (4 + 4). Activations come on top and depend on batch size and sequence length (reduced by activation checkpointing). Training compute ≈ <b>6 × parameters × tokens</b> FLOPs (2 forward + 4 backward). Real utilisation (MFU) is often 35–55% of peak.</p>`, code: R`
def training_plan(params, tokens, gpus, peak=989e12, mfu=0.40, gpu_mem_gb=80):
    state_gb = params * 16 / 1e9
    flops = 6 * params * tokens
    days = flops / (gpus * peak * mfu) / 86400
    min_gpus_for_state = state_gb / gpu_mem_gb
    return state_gb, flops, days, min_gpus_for_state
for p, t, g in [(1e9, 20e9, 8), (8e9, 15e12, 1024), (70e9, 15e12, 4096)]:
    state, flops, days, mg = training_plan(p, t, g)
    print(f"{p/1e9:>3.0f}B params, {t/1e12:5.2f}T tokens, {g:>4} GPUs: "
          f"state {state:6.0f} GB (>= {mg:4.1f} GPUs just to hold it), {flops:.1e} FLOPs, {days:6.1f} days")`, output: R`
  1B params,  0.02T tokens,    8 GPUs: state     16 GB (>=  0.2 GPUs just to hold it), 1.2e+20 FLOPs,    0.4 days
  8B params, 15.00T tokens, 1024 GPUs: state    128 GB (>=  1.6 GPUs just to hold it), 7.2e+23 FLOPs,   20.6 days
 70B params, 15.00T tokens, 4096 GPUs: state   1120 GB (>= 14.0 GPUs just to hold it), 6.3e+24 FLOPs,   45.0 days` },
    { t: "KV cache size", body: `<p>During generation each layer stores keys and values for every previous token: bytes = 2 (K and V) × layers × kv_heads × head_dim × bytes_per × tokens. Grouped-query attention (fewer KV heads than query heads) shrinks it a lot. For long contexts and many concurrent users, the KV cache, not the weights, fills GPU memory.</p>`, code: R`
def kv_cache_gb(layers, kv_heads, head_dim, tokens, batch=1, bytes_per=2):
    return 2 * layers * kv_heads * head_dim * bytes_per * tokens * batch / 1e9
# a Llama-3-8B-like shape: 32 layers, 8 KV heads (GQA), head_dim 128
print(f"8B, 8k tokens, 1 user:    {kv_cache_gb(32, 8, 128, 8_192):6.2f} GB")
print(f"8B, 128k tokens, 1 user:  {kv_cache_gb(32, 8, 128, 131_072):6.2f} GB")
print(f"8B, 8k tokens, 64 users:  {kv_cache_gb(32, 8, 128, 8_192, batch=64):6.2f} GB")
print(f"same without GQA (32 KV heads), 8k x 64: {kv_cache_gb(32, 32, 128, 8_192, batch=64):6.2f} GB")`, output: R`
8B, 8k tokens, 1 user:      1.07 GB
8B, 128k tokens, 1 user:   17.18 GB
8B, 8k tokens, 64 users:   68.72 GB
same without GQA (32 KV heads), 8k x 64: 274.88 GB` },
  ],
  pitfalls: ["Quoting sparse or fp8 peak FLOPs when your workload is dense bf16.", "Forgetting optimiser state: a model that fits for inference may need 8× the memory to train.", "Ignoring the KV cache when sizing an inference server."],
  why: [["Why does int4 quantisation make decoding faster, not just smaller?", "Decoding at small batch is memory-bound: each token reads all weights, so 4× fewer bytes means up to 4× more tokens/s."], ["Why does batching help inference throughput so much?", "One read of the weights serves every sequence in the batch, raising arithmetic intensity toward the compute-bound region."]],
  recall: [["Arithmetic intensity?", "FLOPs divided by bytes moved."], ["Ridge point?", "Peak FLOP/s ÷ memory bandwidth."], ["Bytes per parameter for mixed-precision Adam training?", "About 16."], ["Training FLOPs rule of thumb?", "6 × parameters × tokens."], ["Decode tokens/s upper bound at batch 1?", "Bandwidth ÷ bytes of weights."], ["KV cache formula?", "2 × layers × kv_heads × head_dim × bytes × tokens × batch."]],
});

insA("interconnect", {
  id: "acc-parallel", title: "Distributed training: data, tensor and pipeline parallelism, with all-reduce from scratch",
  lead: "How many GPUs cooperate on one model: the parallelism strategies, what each communicates, and a ring all-reduce you can run on your laptop.",
  sections: [
    { t: "The strategies", body: `<ul><li><b>Data parallel (DDP)</b>: every GPU holds a full model copy and processes a different slice of the batch; gradients are averaged with an <b>all-reduce</b> after backward. Simple, but each GPU must fit the whole model and optimiser state.</li>
<li><b>Sharded data parallel (FSDP / ZeRO)</b>: like DDP, but parameters, gradients and optimiser states are split across GPUs and gathered just in time for each layer. Trains models far bigger than one GPU's memory.</li>
<li><b>Tensor parallel</b>: split individual matrices across GPUs (e.g. columns of an MLP weight); needs fast links (NVLink) because it communicates inside every layer.</li>
<li><b>Pipeline parallel</b>: put different layers on different GPUs and stream micro-batches through; communication is small but there are idle "bubbles".</li>
<li><b>Expert parallel</b>: in mixture-of-experts models, different experts live on different GPUs and tokens are routed with all-to-all.</li></ul>
<p>Large runs combine them ("3D/4D parallelism"): tensor parallel within a node, pipeline across nodes, data/FSDP across everything.</p>`,
      diagram: D.flow([{ t: "data parallel", s: "split the batch", c: "acc" }, { t: "FSDP / ZeRO", s: "shard states too", c: "vio" }, { t: "tensor parallel", s: "split matrices", c: "alt" }, { t: "pipeline", s: "split layers", c: "hi" }]), caption: "Each step splits more of the model, and needs more careful communication." },
    { t: "Collective operations", body: `<table class="mini-table"><thead><tr><th>Collective</th><th>What it does</th><th>Used by</th></tr></thead><tbody>
<tr><td>all-reduce</td><td>everyone ends with the sum of everyone's tensors</td><td>DDP gradient averaging</td></tr>
<tr><td>reduce-scatter</td><td>sum, but each rank keeps only its shard</td><td>FSDP gradients</td></tr>
<tr><td>all-gather</td><td>everyone gets everyone's shards concatenated</td><td>FSDP parameters before a layer</td></tr>
<tr><td>broadcast</td><td>one rank sends to all</td><td>initial weights</td></tr><tr><td>all-to-all</td><td>each rank sends a different piece to each other rank</td><td>MoE token routing</td></tr></tbody></table>
<p>Libraries: NCCL (NVIDIA), RCCL (AMD), Gloo (CPU), exposed in PyTorch as <code>torch.distributed</code>. All-reduce = reduce-scatter followed by all-gather.</p>` },
    { t: "Ring all-reduce from scratch", body: `<p>The naive way (send everything to one GPU, sum, send back) overloads that GPU's link. <b>Ring all-reduce</b> arranges N workers in a ring and splits each tensor into N chunks. In N−1 <b>reduce-scatter</b> steps each worker passes a chunk to its neighbour, adding as it goes, until each worker owns one fully summed chunk; then N−1 <b>all-gather</b> steps circulate the finished chunks. Each worker sends only 2(N−1)/N of the data in total, independent of N: that is why it scales.</p>`,
      diagram: D.cycle([{ t: "GPU 0" }, { t: "GPU 1", c: "acc" }, { t: "GPU 2", c: "vio" }, { t: "GPU 3", c: "alt" }], "ring"), caption: "Every link is busy at every step; no single GPU is a bottleneck.",
      code: R`
import numpy as np
N = 4                                            # workers (GPUs)
rng = np.random.default_rng(0)
grads = [rng.integers(0, 10, size=8).astype(float) for _ in range(N)]   # each worker's gradient
expected = sum(grads)
chunks = [list(np.array_split(g.copy(), N)) for g in grads]            # chunks[worker][chunk]

# reduce-scatter: after N-1 steps worker w holds the full sum of chunk (w + 1) % N
for step in range(N - 1):
    sends = [(w, (w - step) % N, chunks[w][(w - step) % N].copy()) for w in range(N)]
    for w, c, data in sends:
        chunks[(w + 1) % N][c] += data
# all-gather: pass the finished chunks around the ring
for step in range(N - 1):
    sends = [(w, (w + 1 - step) % N, chunks[w][(w + 1 - step) % N].copy()) for w in range(N)]
    for w, c, data in sends:
        chunks[(w + 1) % N][c] = data

results = [np.concatenate(c) for c in chunks]
print("expected:", expected.tolist())
print("all workers agree and match:", all(np.array_equal(r, expected) for r in results))
size = expected.nbytes
print(f"each worker sends {2 * (N - 1) / N * size:.0f} bytes ({2 * (N - 1) / N:.1f}x its {size}-byte gradient)")
print(f"a naive root worker would receive {(N - 1) * size} and send {(N - 1) * size}, growing with N")`, output: R`
expected: [18.0, 27.0, 21.0, 20.0, 17.0, 21.0, 23.0, 8.0]
all workers agree and match: True
each worker sends 96 bytes (1.5x its 64-byte gradient)
a naive root worker would receive 192 and send 192, growing with N` },
    { t: "DDP in PyTorch", body: `<p>In practice you launch one process per GPU with <code>torchrun</code>, wrap the model, and use a <code>DistributedSampler</code> so each rank sees different data. PyTorch overlaps the gradient all-reduce with the backward pass by grouping gradients into buckets.</p>`, code: { title: "train_ddp.py (launch with torchrun)", py: R`
import os, torch, torch.distributed as dist
from torch.nn.parallel import DistributedDataParallel as DDP

dist.init_process_group("nccl")                    # torchrun sets RANK, WORLD_SIZE, LOCAL_RANK
local_rank = int(os.environ["LOCAL_RANK"])
torch.cuda.set_device(local_rank)
model = DDP(MyModel().cuda(), device_ids=[local_rank])
sampler = torch.utils.data.distributed.DistributedSampler(dataset)
loader = torch.utils.data.DataLoader(dataset, batch_size=32, sampler=sampler)
opt = torch.optim.AdamW(model.parameters(), lr=3e-4)
for epoch in range(epochs):
    sampler.set_epoch(epoch)                       # different shuffle each epoch
    for x, y in loader:
        loss = loss_fn(model(x.cuda()), y.cuda())
        opt.zero_grad(); loss.backward(); opt.step()   # gradients all-reduced during backward
dist.destroy_process_group()

# torchrun --nproc_per_node=8 train_ddp.py` } },
  ],
  pitfalls: ["Forgetting sampler.set_epoch, so every epoch uses the same shuffle.", "Saving checkpoints from every rank at once; save from rank 0 (or use distributed checkpointing).", "Using tensor parallelism across nodes without a fast interconnect."],
  recall: [["DDP communicates what, when?", "Gradients, via all-reduce during backward."], ["What does FSDP shard?", "Parameters, gradients and optimiser states."], ["Tensor vs pipeline parallel?", "Tensor splits matrices within a layer; pipeline splits layers across devices."], ["All-reduce is which two collectives?", "Reduce-scatter then all-gather."], ["Data sent per worker in ring all-reduce?", "2(N−1)/N times the tensor size."], ["MoE routing collective?", "All-to-all."]],
});

/* ---------------------------------------------------------------- networking */
insN(null, {
  id: "net-start", title: "Start here: how a request crosses the internet",
  lead: "Follow one HTTPS request from your laptop to an API server and back, and learn IP addresses, ports and subnets with Python's ipaddress module.",
  sections: [
    { t: "The trip, step by step", body: `<ol><li><b>DNS</b>: your machine asks a resolver for the IP address of <code>api.example.com</code>.</li>
<li><b>TCP</b>: it opens a connection to that IP on port 443 (three-way handshake: SYN, SYN-ACK, ACK).</li>
<li><b>TLS</b>: client and server agree on keys and the server proves its identity with a certificate. Now everything is encrypted.</li>
<li><b>HTTP</b>: the client sends a request (method, path, headers, body); the server replies with a status code, headers and body.</li>
<li>Underneath, <b>IP</b> routes each packet hop by hop across networks, and Ethernet/Wi-Fi carries it on each link.</li></ol>`,
      diagram: D.flow([{ t: "DNS", s: "name → IP" }, { t: "TCP", s: "connect :443", c: "acc" }, { t: "TLS", s: "encrypt + verify", c: "vio" }, { t: "HTTP", s: "request → response", c: "alt" }, { t: "IP routing", s: "packets hop by hop", c: "hi" }]), caption: "Each step is a layer you will study in this track." },
    { t: "IP addresses and ports", body: `<p>An <b>IP address</b> identifies a machine's network interface: IPv4 is 32 bits written as four bytes (<code>192.168.1.20</code>); IPv6 is 128 bits (<code>2001:db8::1</code>). A <b>port</b> (0–65535) identifies a program on that machine: 22 SSH, 80 HTTP, 443 HTTPS, 5432 Postgres, 6379 Redis, 8000/8080 dev servers. Some ranges are <b>private</b> (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) and not routable on the internet; <code>127.0.0.1</code> (localhost) is your own machine.</p>` },
    { t: "Subnets and CIDR", body: `<p><b>CIDR</b> notation <code>10.0.0.0/16</code> means "the first 16 bits are the network, the rest are hosts", so it contains 2¹⁶ = 65,536 addresses. Cloud VPCs are carved into subnets this way, and firewall rules (security groups) are written in CIDR. <code>0.0.0.0/0</code> means "anywhere".</p>`, code: R`
import ipaddress as ip
vpc = ip.ip_network("10.0.0.0/16")
print(vpc, "has", vpc.num_addresses, "addresses; netmask", vpc.netmask)
subnets = list(vpc.subnets(new_prefix=24))[:3]
print("first /24 subnets:", [str(s) for s in subnets])
addr = ip.ip_address("10.0.1.37")
print(addr, "in", subnets[1], "->", addr in subnets[1])
for a in ["192.168.1.20", "8.8.8.8", "127.0.0.1", "172.20.0.5"]:
    x = ip.ip_address(a)
    print(f"{a:<13} private={x.is_private!s:<5} loopback={x.is_loopback}")
print(ip.ip_address("2001:db8::1").version, "is the IPv6 version number")`, output: R`
10.0.0.0/16 has 65536 addresses; netmask 255.255.0.0
first /24 subnets: ['10.0.0.0/24', '10.0.1.0/24', '10.0.2.0/24']
10.0.1.37 in 10.0.1.0/24 -> True
192.168.1.20  private=True  loopback=False
8.8.8.8       private=False loopback=False
127.0.0.1     private=True  loopback=True
172.20.0.5    private=True  loopback=False
6 is the IPv6 version number` },
    { t: "Try it from your terminal", body: `<p>These commands show each step for real. They are safe to run on any machine with network access.</p>`, code: sh(R`
dig +short api.github.com            # DNS: name -> IP
curl -sv https://api.github.com -o /dev/null 2>&1 | grep -E "Connected|SSL connection|HTTP/"
ip addr                              # your interfaces and IPs (macOS: ifconfig)
ss -tlnp                             # which programs listen on which ports (macOS: lsof -i -P | grep LISTEN)`) },
  ],
  recall: [["Four steps of an HTTPS request?", "DNS lookup, TCP connect, TLS handshake, HTTP exchange."], ["What does a port identify?", "A program (service) on a machine."], ["Port for HTTPS? SSH? Postgres?", "443, 22, 5432."], ["Addresses in a /24?", "256."], ["Private IPv4 ranges?", "10/8, 172.16/12, 192.168/16."], ["What is 0.0.0.0/0 in a firewall rule?", "Any address."]],
});

insN("tcp-udp", {
  id: "net-sockets", title: "Sockets from scratch: a TCP server and client in Python",
  lead: "Every network program (web servers, databases, model servers) is built on sockets. Write a TCP echo server, a client, a tiny line protocol, and see UDP's difference.",
  sections: [
    { t: "The socket API", body: `<p>A <b>socket</b> is an endpoint for sending and receiving bytes. A TCP server: <code>socket()</code> → <code>bind(address, port)</code> → <code>listen()</code> → <code>accept()</code> a connection → <code>recv</code>/<code>send</code> bytes → <code>close()</code>. A client: <code>socket()</code> → <code>connect()</code> → send/recv. TCP gives a reliable, ordered <b>byte stream</b>; it does not preserve message boundaries, so protocols add framing (a newline, or a length prefix).</p>`,
      diagram: D.flow([{ t: "server", s: "bind + listen :port" }, { t: "client", s: "connect", c: "acc" }, { t: "accept", s: "new socket per client", c: "vio" }, { t: "send / recv", s: "bytes both ways", c: "alt" }, { t: "close", s: "FIN", c: "hi" }]), caption: "One listening socket; one new connected socket per client." },
    { t: "Echo server and client", syntax: R`
srv = socket.create_server(("127.0.0.1", 0))   # port 0: let the OS pick a free port
conn, addr = srv.accept()
data = conn.recv(4096); conn.sendall(data)
cli = socket.create_connection(("127.0.0.1", port))`, code: R`
import socket, threading

srv = socket.create_server(("127.0.0.1", 0))           # bind + listen on a free port
port = srv.getsockname()[1]

def serve():
    for _ in range(2):                                 # handle two clients then stop
        conn, addr = srv.accept()
        with conn:
            buf = b""
            while not buf.endswith(b"\n"):             # framing: one message per line
                chunk = conn.recv(4096)
                if not chunk:
                    break
                buf += chunk
            conn.sendall(b"echo: " + buf.upper())
threading.Thread(target=serve, daemon=True).start()

for msg in ["hello", "sockets are just bytes"]:
    with socket.create_connection(("127.0.0.1", port)) as c:
        c.sendall(msg.encode() + b"\n")
        print(c.recv(4096).decode().strip())
srv.close()`, output: R`
echo: HELLO
echo: SOCKETS ARE JUST BYTES`,
      tip: "sendall loops until every byte is sent; plain send may send only part. recv may return fewer bytes than were sent, which is why the server loops until it sees the newline." },
    { t: "Length-prefixed framing", body: `<p>For binary data (tensors, images) use a fixed-size header with the payload length. This is how many RPC systems and database wire protocols frame messages.</p>`, code: R`
import socket, struct, threading, json

def send_msg(sock, obj):
    data = json.dumps(obj).encode()
    sock.sendall(struct.pack("!I", len(data)) + data)     # 4-byte big-endian length, then payload
def recv_exact(sock, n):
    buf = b""
    while len(buf) < n:
        part = sock.recv(n - len(buf))
        if not part:
            raise ConnectionError("closed early")
        buf += part
    return buf
def recv_msg(sock):
    (n,) = struct.unpack("!I", recv_exact(sock, 4))
    return json.loads(recv_exact(sock, n))

srv = socket.create_server(("127.0.0.1", 0)); port = srv.getsockname()[1]
def model_server():
    conn, _ = srv.accept()
    with conn:
        req = recv_msg(conn)
        send_msg(conn, {"label": "positive" if "good" in req["text"] else "negative", "len": len(req["text"])})
threading.Thread(target=model_server, daemon=True).start()
with socket.create_connection(("127.0.0.1", port)) as c:
    send_msg(c, {"text": "a good movie"})
    print(recv_msg(c))
srv.close()`, output: R`
{'label': 'positive', 'len': 12}` },
    { t: "UDP: datagrams, no connection", body: `<p><b>UDP</b> sends independent datagrams: no handshake, no retransmission, no ordering, but message boundaries are preserved and latency is minimal. Used by DNS, video calls, games, and QUIC (which builds reliability and TLS on top of UDP for HTTP/3).</p>`, code: R`
import socket
rx = socket.socket(socket.AF_INET, socket.SOCK_DGRAM); rx.bind(("127.0.0.1", 0))
tx = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
for m in [b"one", b"two", b"three"]:
    tx.sendto(m, rx.getsockname())
for _ in range(3):
    data, addr = rx.recvfrom(1024)
    print("got datagram:", data)                      # boundaries preserved, no connection
rx.close(); tx.close()`, output: R`
got datagram: b'one'
got datagram: b'two'
got datagram: b'three'` },
    { t: "From sockets to real servers", body: `<p>Real servers must handle thousands of connections at once. Options: one thread per connection (simple, limited), an <b>event loop</b> with non-blocking sockets (asyncio, Node.js, nginx; uses epoll/kqueue to wait on many sockets), or multiple worker processes behind a load balancer. Uvicorn (for FastAPI) is an asyncio event loop speaking HTTP over exactly these sockets.</p>` },
  ],
  pitfalls: ["Assuming one recv returns one whole message: TCP is a stream.", "Binding to 0.0.0.0 on a laptop exposes the server to the whole network; use 127.0.0.1 for local development.", "Forgetting timeouts: a stuck peer blocks recv forever (sock.settimeout)."],
  recall: [["TCP server call sequence?", "socket, bind, listen, accept, recv/send, close."], ["Does TCP preserve message boundaries?", "No: it is a byte stream; you must frame messages."], ["Two common framing methods?", "Delimiter (newline) or length prefix."], ["sendall vs send?", "sendall loops until all bytes are sent."], ["UDP properties?", "Connectionless datagrams, no retransmission or ordering, boundaries preserved."], ["What does port 0 in bind mean?", "Let the OS choose a free port."]],
});

insN("http", {
  id: "net-http-raw", title: "HTTP by hand: raw requests, status codes, headers and streaming",
  lead: "Speak HTTP over a raw socket to a local server, read exactly what comes back, then do the same with a client library and parse server-sent events like an LLM API streams them.",
  sections: [
    { t: "HTTP is text over TCP", body: `<p>An HTTP/1.1 request is lines of text: a request line (<code>GET /path HTTP/1.1</code>), headers (<code>Host</code>, <code>Content-Type</code>, <code>Authorization</code>…), a blank line, then an optional body. The response: a status line (<code>HTTP/1.1 200 OK</code>), headers, blank line, body. HTTP/2 and HTTP/3 keep the same meaning but use binary frames and multiplex many requests on one connection.</p>`,
      syntax: R`
POST /v1/predict HTTP/1.1
Host: api.example.com
Content-Type: application/json
Content-Length: 18

{"text": "hello"}`,
      lang: "sh" },
    { t: "A raw request to a local server", code: R`
import socket, threading, json
from http.server import BaseHTTPRequestHandler, HTTPServer

class Handler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    def do_POST(self):
        body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
        out = json.dumps({"echo": body["text"], "chars": len(body["text"])}).encode()
        self.send_response(200)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers(); self.wfile.write(out)
    def log_message(self, *args): pass                  # keep the output quiet

srv = HTTPServer(("127.0.0.1", 0), Handler); port = srv.server_port
threading.Thread(target=srv.serve_forever, daemon=True).start()

payload = json.dumps({"text": "hello"}).encode()
request = (f"POST /v1/predict HTTP/1.1\r\nHost: localhost\r\nContent-Type: application/json\r\n"
           f"Content-Length: {len(payload)}\r\nConnection: close\r\n\r\n").encode() + payload
with socket.create_connection(("127.0.0.1", port)) as s:
    s.sendall(request)
    raw = b""
    while chunk := s.recv(4096):
        raw += chunk
head, _, body = raw.partition(b"\r\n\r\n")
lines = head.decode().split("\r\n")
print(lines[0])                                           # status line
print([l for l in lines if l.startswith(("Content-Type", "Content-Length"))])
print(json.loads(body))
srv.shutdown()`, output: R`
HTTP/1.1 200 OK
['Content-Type: application/json', 'Content-Length: 29']
{'echo': 'hello', 'chars': 5}` },
    { t: "Status codes you must know", body: `<table class="mini-table"><thead><tr><th>Code</th><th>Meaning</th><th>What to do as a client</th></tr></thead><tbody>
<tr><td>200 / 201 / 204</td><td>OK / created / no content</td><td>use the result</td></tr>
<tr><td>301 / 302 / 304</td><td>moved / found / not modified</td><td>follow redirect; use cache</td></tr>
<tr><td>400 / 422</td><td>bad request / validation failed</td><td>fix the request; do not retry as is</td></tr>
<tr><td>401 / 403</td><td>not authenticated / not allowed</td><td>check the key or permissions</td></tr>
<tr><td>404</td><td>not found</td><td>check the URL or ID</td></tr>
<tr><td>429</td><td>rate limited</td><td>back off; respect Retry-After</td></tr>
<tr><td>500 / 502 / 503 / 504</td><td>server error / bad gateway / unavailable / timeout</td><td>retry with exponential backoff and jitter</td></tr>
<tr><td>529 (some APIs)</td><td>overloaded</td><td>retry with backoff</td></tr></tbody></table>` },
    { t: "Streaming: server-sent events", body: `<p>LLM APIs stream tokens with <b>server-sent events (SSE)</b>: the response stays open with <code>Content-Type: text/event-stream</code>, and the server writes blocks of <code>event:</code> and <code>data:</code> lines separated by blank lines. The client parses events as they arrive and shows text immediately. SDKs do this for you, but it is worth seeing once.</p>`, code: R`
import json
stream = (
    "event: message_start\ndata: {\"type\": \"message_start\"}\n\n"
    "event: content_block_delta\ndata: {\"type\": \"content_block_delta\", \"delta\": {\"text\": \"Hel\"}}\n\n"
    "event: content_block_delta\ndata: {\"type\": \"content_block_delta\", \"delta\": {\"text\": \"lo!\"}}\n\n"
    "event: message_stop\ndata: {\"type\": \"message_stop\"}\n\n"
)
def parse_sse(lines):
    event, data = None, []
    for line in lines:
        if line == "":                                   # blank line ends one event
            if data:
                yield event, json.loads("\n".join(data))
            event, data = None, []
        elif line.startswith("event:"):
            event = line[6:].strip()
        elif line.startswith("data:"):
            data.append(line[5:].strip())
text = ""
for event, data in parse_sse(stream.split("\n")):
    if event == "content_block_delta":
        text += data["delta"]["text"]
    print(f"{event:<20} so far: {text!r}")`, output: R`
message_start        so far: ''
content_block_delta  so far: 'Hel'
content_block_delta  so far: 'Hello!'
message_stop         so far: 'Hello!'` },
    { t: "Retries done right", body: `<p>Networks fail. Retry only idempotent or safely repeatable requests, only on retryable errors (timeouts, 429, 5xx), with <b>exponential backoff plus jitter</b> and a cap. Always set timeouts.</p>`, code: R`
import random
def backoff_delays(retries=6, base=0.5, cap=20.0, seed=0):
    rnd = random.Random(seed)
    return [round(rnd.uniform(0, min(cap, base * 2 ** i)), 2) for i in range(retries)]   # "full jitter"
print("sleep before retry:", backoff_delays())
RETRYABLE = {408, 429, 500, 502, 503, 504, 529}
for code in [200, 400, 429, 503]:
    print(code, "retry" if code in RETRYABLE else "do not retry")`, output: R`
sleep before retry: [0.42, 0.76, 0.84, 1.04, 4.09, 6.48]
200 do not retry
400 do not retry
429 retry
503 retry` },
  ],
  pitfalls: ["No timeout on HTTP calls: one hung server stalls your whole pipeline.", "Retrying 400/422 errors that will never succeed.", "Retrying non-idempotent POSTs without an idempotency key, creating duplicates."],
  recall: [["Parts of an HTTP request?", "Request line, headers, blank line, optional body."], ["401 vs 403?", "401 not authenticated; 403 authenticated but not allowed."], ["What does 429 mean?", "Too many requests: rate limited."], ["Content type of an SSE stream?", "text/event-stream."], ["What ends an SSE event?", "A blank line."], ["Retry strategy?", "Exponential backoff with jitter, capped, on retryable errors only."]],
});

insN("scale", {
  id: "net-perf", title: "Latency, bandwidth and debugging the network",
  lead: "Estimate how long transfers take, why round trips dominate APIs, and the toolkit for finding where a network problem is.",
  sections: [
    { t: "Latency vs bandwidth", body: `<p><b>Latency</b> is how long one round trip takes (RTT): ~0.5 ms in a data centre, ~10–30 ms within a country, ~150 ms across the world (the speed of light in fibre is about 200 km per ms). <b>Bandwidth</b> is how many bytes per second a link carries. Small API calls are dominated by latency (each extra round trip, such as a new TLS connection, costs an RTT); moving datasets and checkpoints is dominated by bandwidth.</p>`, code: R`
def transfer_seconds(size_bytes, gbit_per_s, rtt_ms=0, round_trips=0):
    return size_bytes * 8 / (gbit_per_s * 1e9) + round_trips * rtt_ms / 1000
ckpt = 140e9                                            # 70B model in bf16
for name, gbps in [("1 Gbit office", 1), ("10 Gbit server", 10), ("100 Gbit cloud", 100), ("400 Gbit InfiniBand", 400)]:
    print(f"{name:<20} 140 GB checkpoint: {transfer_seconds(ckpt, gbps):7.0f} s")
print(f"API call, 3 round trips at 150 ms: {transfer_seconds(2_000, 100, 150, 3) * 1000:.0f} ms")
print(f"same call with a reused connection (1 trip): {transfer_seconds(2_000, 100, 150, 1) * 1000:.0f} ms")`, output: R`
1 Gbit office        140 GB checkpoint:    1120 s
10 Gbit server       140 GB checkpoint:     112 s
100 Gbit cloud       140 GB checkpoint:      11 s
400 Gbit InfiniBand  140 GB checkpoint:       3 s
API call, 3 round trips at 150 ms: 450 ms
same call with a reused connection (1 trip): 150 ms`,
      tip: "Reuse HTTP connections (a requests.Session or httpx.Client): a fresh HTTPS connection costs extra round trips for TCP and TLS before the first byte." },
    { t: "The debugging ladder", body: `<p>Work up the layers until something fails:</p><ol><li><b>Name</b>: does DNS resolve? (<code>dig</code>, <code>nslookup</code>)</li><li><b>Reachability</b>: can packets get there? (<code>ping</code>, <code>traceroute</code>/<code>mtr</code>)</li><li><b>Port</b>: is something listening and allowed through firewalls? (<code>nc -vz host 443</code>, <code>ss -tlnp</code> on the server)</li><li><b>TLS</b>: is the certificate valid for that name? (<code>openssl s_client</code>, <code>curl -v</code>)</li><li><b>HTTP</b>: what status and body come back? (<code>curl -i</code>)</li><li><b>Application</b>: server logs.</li></ol>`,
      diagram: D.stack([{ t: "DNS: dig api.example.com" }, { t: "Route: ping / traceroute", c: "acc" }, { t: "Port: nc -vz host 443", c: "vio" }, { t: "TLS: openssl s_client / curl -v", c: "alt" }, { t: "HTTP: curl -i, then app logs", c: "hi" }], { label: "debug bottom-up" }), caption: "Start at the bottom; the first failing layer is your problem.",
      code: sh(R`
dig +short api.example.com                   # 1. name -> IP (empty = DNS problem)
ping -c 3 api.example.com                    # 2. reachability + RTT (some hosts block ping)
traceroute api.example.com                   #    where along the path it stops
nc -vz api.example.com 443                   # 3. can we open TCP to the port?
openssl s_client -connect api.example.com:443 -servername api.example.com </dev/null | head -20   # 4. certificate
curl -i -m 10 https://api.example.com/health # 5. status line, headers, body; -m sets a timeout
curl -w "dns %{time_namelookup}s connect %{time_connect}s tls %{time_appconnect}s total %{time_total}s\n" -o /dev/null -s https://api.example.com`) },
    { t: "Common symptoms", body: `<table class="mini-table"><thead><tr><th>Symptom</th><th>Likely cause</th></tr></thead><tbody>
<tr><td>Could not resolve host</td><td>DNS name wrong, private DNS not reachable, VPN off</td></tr>
<tr><td>Connection refused</td><td>host reachable but nothing listening on that port (server down, wrong port, bound to 127.0.0.1)</td></tr>
<tr><td>Connection timed out</td><td>firewall / security group dropping packets, wrong IP, no route</td></tr>
<tr><td>Certificate verify failed</td><td>expired or self-signed certificate, wrong hostname, corporate proxy</td></tr>
<tr><td>502 / 504 from a proxy</td><td>the proxy is fine but the app behind it is down or slow</td></tr></tbody></table>` },
  ],
  recall: [["Latency vs bandwidth?", "Latency: time per round trip; bandwidth: bytes per second."], ["Speed of light in fibre?", "About 200 km per millisecond."], ["Why reuse connections?", "Avoid extra round trips for TCP and TLS setup."], ["'Connection refused' means?", "The host answered but nothing is listening on that port."], ["'Timed out' usually means?", "Packets dropped: firewall, wrong address or route."], ["Tool to see per-phase timing of a request?", "curl -w with time_namelookup, time_connect, time_appconnect, time_total."]],
});

})();
