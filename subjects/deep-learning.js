/* Subject: Deep learning */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "deep-learning", title: "Deep learning", icon: "DL", group: "Core machine learning",
  blurb: "Neural networks from the neuron up: MLPs, activations, initialisation, normalisation, CNNs, RNNs and LSTMs, attention and Transformers, embeddings, transfer learning, and how to debug training.",
  whyLearn: "Every modern AI system is a deep network. You need to know what each layer does, why architectures are designed the way they are, and how to tell from a loss curve what is going wrong.",
  outcomes: ["Build and train MLPs, CNNs, RNNs and Transformers", "Choose activations, initialisations and normalisation layers and explain why", "Understand convolution, pooling, receptive fields and residual connections", "Explain attention, positional information and the Transformer block in detail", "Use transfer learning and fine-tuning effectively", "Diagnose and fix common training failures"],
  chapters: [
  {
    id: "mlp", title: "Neurons, layers and the multilayer perceptron",
    lead: "A neuron is a weighted sum followed by a non-linearity. Stack them in layers and you can approximate almost any function.",
    body: `<div class="eq">h = φ(W x + b)    network: f(x) = W₃ φ(W₂ φ(W₁ x + b₁) + b₂) + b₃</div>
<p>Each layer applies a linear map then an <b>activation</b> φ. Without φ the whole network would collapse to one linear map. The <b>universal approximation theorem</b> says one hidden layer with enough units can approximate any continuous function on a bounded domain, but depth makes it exponentially more efficient: deep networks compose simple features into complex ones (edges → textures → parts → objects).</p>
<table class="mini-table"><thead><tr><th>Activation</th><th>Formula</th><th>Notes</th></tr></thead><tbody>
<tr><td>ReLU</td><td>max(0, x)</td><td>simple, fast; 'dead' units if always negative</td></tr>
<tr><td>Leaky ReLU</td><td>max(αx, x)</td><td>small slope for negatives</td></tr>
<tr><td>GELU</td><td>x·Φ(x)</td><td>smooth; BERT, GPT-2/3</td></tr>
<tr><td>SiLU / Swish</td><td>x·σ(x)</td><td>smooth; used inside SwiGLU</td></tr>
<tr><td>SwiGLU</td><td>(SiLU(xW) ⊙ xV) W₂</td><td>gated FFN in Llama, Qwen, DeepSeek</td></tr>
<tr><td>Softmax</td><td>eᶻⁱ/Σeᶻʲ</td><td>output layer for classes/tokens</td></tr></tbody></table>
<p><b>Output layer and loss pairs:</b> regression → linear + MSE; binary → sigmoid + BCE; multi-class → softmax + cross-entropy; multi-label → sigmoid per label + BCE.</p>`,
    code: { title: "An MLP for MNIST in PyTorch", py: R`
import torch, torch.nn as nn
from torch.utils.data import DataLoader
from torchvision import datasets, transforms

tf = transforms.Compose([transforms.ToTensor(), transforms.Normalize((0.1307,), (0.3081,))])
train = DataLoader(datasets.MNIST("data", train=True, download=True, transform=tf), batch_size=128, shuffle=True)
test = DataLoader(datasets.MNIST("data", train=False, download=True, transform=tf), batch_size=1000)

model = nn.Sequential(nn.Flatten(), nn.Linear(784, 256), nn.GELU(), nn.Dropout(0.1),
                      nn.Linear(256, 128), nn.GELU(), nn.Linear(128, 10))
opt = torch.optim.AdamW(model.parameters(), lr=1e-3)
for epoch in range(3):
    model.train()
    for x, y in train:
        loss = nn.functional.cross_entropy(model(x), y)
        opt.zero_grad(); loss.backward(); opt.step()
    model.eval(); correct = 0
    with torch.no_grad():
        for x, y in test: correct += (model(x).argmax(1) == y).sum().item()
    print(f"epoch {epoch}: test accuracy {correct / 10_000:.4f}")   # ~0.98
` },
    recall: [["Why are activations necessary?", "Without them stacked linear layers equal one linear layer."], ["Loss for multi-label classification?", "Sigmoid per label + binary cross-entropy."], ["What FFN do modern LLMs use?", "SwiGLU (gated SiLU)."]],
    next: ["perceptron", "backprop"],
  },
  {
    id: "init-norm", title: "Initialisation, normalisation and residual connections",
    lead: "Three ideas that made deep networks trainable. Without them, networks deeper than ~10 layers barely learn.",
    body: `<p><b>Initialisation:</b> weights must be random (to break symmetry) and scaled so activations and gradients keep roughly constant variance through depth: Xavier/Glorot for tanh, He/Kaiming (variance 2/fan_in) for ReLU.</p>
<p><b>Batch normalisation</b> normalises each feature across the batch to zero mean and unit variance, then applies a learned scale and shift. It speeds up CNN training enormously, but depends on batch statistics (awkward for small batches and sequences).</p>
<p><b>Layer normalisation</b> normalises across the features of each example instead, so it works for any batch size and for sequences: the standard in Transformers. <b>RMSNorm</b> drops the mean-centring and uses only the root mean square, which is cheaper and works just as well (Llama, Qwen, DeepSeek, Gemma).</p>
<div class="eq">RMSNorm(x) = x / √(mean(x²) + ε) ⊙ g</div>
<p><b>Residual connections</b> (ResNet, 2015) compute y = x + F(x): the layer learns a correction to the identity. Gradients flow straight through the '+ x' path, so 100+ layer networks train. Every Transformer block uses two residual connections. <b>Pre-norm</b> (normalise before each sub-layer: x + F(Norm(x))) is more stable than the original post-norm and is now the default.</p>`,
    code: { title: "A pre-norm residual block with RMSNorm", py: R`
import torch, torch.nn as nn
class RMSNorm(nn.Module):
    def __init__(self, d, eps=1e-6):
        super().__init__(); self.g = nn.Parameter(torch.ones(d)); self.eps = eps
    def forward(self, x):
        return x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + self.eps) * self.g

class Block(nn.Module):
    def __init__(self, d, hidden):
        super().__init__()
        self.norm = RMSNorm(d)
        self.w1, self.v, self.w2 = nn.Linear(d, hidden, bias=False), nn.Linear(d, hidden, bias=False), nn.Linear(hidden, d, bias=False)
    def forward(self, x):
        h = self.norm(x)
        return x + self.w2(nn.functional.silu(self.w1(h)) * self.v(h))    # residual + SwiGLU

x = torch.randn(4, 16, 256)
deep = nn.Sequential(*[Block(256, 683) for _ in range(48)])
print(deep(x).std().item())     # stays well-scaled even at 48 layers
` },
    why: [["Why do residual connections help so much?", "<p>The gradient of x + F(x) with respect to x is I + ∂F/∂x, so there is always an identity path back to early layers and gradients cannot vanish multiplicatively. Also, a block that is not useful can learn F ≈ 0 and become a no-op, so extra depth never hurts much.</p>"]],
    recall: [["BatchNorm vs LayerNorm?", "BatchNorm normalises each feature across the batch; LayerNorm normalises each example across features."], ["RMSNorm formula?", "x/√(mean(x²)+ε) · g."], ["Pre-norm block form?", "x + F(Norm(x))."]],
    next: ["resnet"],
  },
  {
    id: "cnn", title: "Convolutional neural networks",
    lead: "Share a small filter across the whole image. Locality and weight sharing give vision models their efficiency.",
    body: `<p>A <b>convolution</b> slides a small kernel (e.g. 3×3×C_in) over the input and computes a dot product at each position, producing a feature map. A layer has C_out kernels. Parameters: k·k·C_in·C_out, independent of image size.</p>
<div class="eq">output size = ⌊(N + 2P − K)/S⌋ + 1<small>N input, K kernel, P padding, S stride</small></div>
<p><b>Inductive biases:</b> locality (nearby pixels relate) and translation equivariance (a cat is a cat anywhere). <b>Pooling</b> or strided convs reduce resolution; the <b>receptive field</b> grows with depth so later layers see larger regions.</p>
<p><b>Architectures over time:</b> LeNet (1989) → AlexNet (2012, ReLU + GPU + dropout) → VGG (stacks of 3×3) → GoogLeNet/Inception → ResNet (residuals) → EfficientNet (compound scaling) → ConvNeXt (CNN modernised with Transformer tricks). Vision Transformers (ViT) split images into patches and use attention; they need more data but scale better and are the vision encoders inside multimodal LLMs.</p>
<p><b>Tasks:</b> classification, object detection (YOLO family, DETR), segmentation (U-Net, SAM 2/3), and the U-Net backbone of early diffusion models.</p>`,
    code: { title: "A small CNN and its shape trace", py: R`
import torch, torch.nn as nn
net = nn.Sequential(
    nn.Conv2d(3, 32, 3, padding=1), nn.BatchNorm2d(32), nn.ReLU(),   # 32x32 -> 32x32
    nn.MaxPool2d(2),                                                  # -> 16x16
    nn.Conv2d(32, 64, 3, padding=1), nn.BatchNorm2d(64), nn.ReLU(),
    nn.MaxPool2d(2),                                                  # -> 8x8
    nn.Conv2d(64, 128, 3, padding=1), nn.ReLU(),
    nn.AdaptiveAvgPool2d(1), nn.Flatten(),                            # global average pool -> 128
    nn.Linear(128, 10))
x = torch.randn(8, 3, 32, 32)                                         # CIFAR-10 sized batch
for layer in net:
    x = layer(x); print(f"{layer.__class__.__name__:18s} {tuple(x.shape)}")
print("params:", sum(p.numel() for p in net.parameters()))
` },
    recall: [["Conv output size formula?", "⌊(N+2P−K)/S⌋+1."], ["Parameters in a conv layer?", "k·k·C_in·C_out (+C_out biases)."], ["CNN inductive biases?", "Locality and translation equivariance (weight sharing)."]],
    next: ["cnn", "alexnet"],
  },
  {
    id: "rnn", title: "Sequences: RNNs, LSTMs and GRUs",
    lead: "Before Transformers, sequences were processed one step at a time with a hidden state. The ideas still matter (state-space models are their heirs).",
    body: `<div class="eq">hₜ = tanh(W_h hₜ₋₁ + W_x xₜ + b)</div>
<p>An <b>RNN</b> reuses the same weights at every time step and carries a hidden state as memory. Training unrolls it through time (BPTT). Problem: gradients are multiplied by W_h at every step, so they vanish or explode over long sequences.</p>
<p><b>LSTM</b> (1997) adds a <b>cell state</b> with gates: forget gate (what to erase), input gate (what to write), output gate (what to reveal). The cell state updates additively, c_t = f ⊙ c_{t−1} + i ⊙ c̃, creating a gradient highway, similar in spirit to residual connections. <b>GRU</b> merges gates for a simpler variant.</p>
<p><b>Limits:</b> sequential computation cannot be parallelised across time, and very long-range memory is still hard. Attention solved both, which is why Transformers replaced RNNs.</p>
<p><b>Modern revival:</b> state-space models (S4, Mamba, Mamba-2) and linear-attention variants (RWKV, Gated DeltaNet) are recurrent at inference (constant memory per token) yet trainable in parallel. Several 2025–2026 models (e.g. Qwen3-Next, Kimi Linear, MiniMax, Nemotron-H, Jamba) mix such layers with full attention to make long context cheaper.</p>`,
    code: { title: "Character-level LSTM language model", py: R`
import torch, torch.nn as nn
text = "to be or not to be that is the question " * 50
chars = sorted(set(text)); stoi = {c: i for i, c in enumerate(chars)}
data = torch.tensor([stoi[c] for c in text])

class CharLSTM(nn.Module):
    def __init__(self, V, d=64, h=128):
        super().__init__(); self.emb = nn.Embedding(V, d); self.lstm = nn.LSTM(d, h, batch_first=True); self.out = nn.Linear(h, V)
    def forward(self, x, state=None):
        y, state = self.lstm(self.emb(x), state); return self.out(y), state

m = CharLSTM(len(chars)); opt = torch.optim.Adam(m.parameters(), 3e-3)
for step in range(300):
    i = torch.randint(0, len(data) - 33, (32,))
    x = torch.stack([data[j:j + 32] for j in i]); y = torch.stack([data[j + 1:j + 33] for j in i])
    logits, _ = m(x); loss = nn.functional.cross_entropy(logits.reshape(-1, len(chars)), y.reshape(-1))
    opt.zero_grad(); loss.backward(); nn.utils.clip_grad_norm_(m.parameters(), 1.0); opt.step()
print("loss", round(loss.item(), 3))
x, state, out = torch.tensor([[stoi["t"]]]), None, "t"
for _ in range(40):
    logits, state = m(x, state); x = torch.multinomial(logits[0, -1].softmax(-1), 1)[None]; out += chars[x.item()]
print(out)
` },
    recall: [["Why do vanilla RNN gradients vanish?", "Repeated multiplication by the recurrent Jacobian over time steps."], ["Three LSTM gates?", "Forget, input, output."], ["Modern recurrent-style layers in LLMs?", "Mamba/state-space models, linear attention (Gated DeltaNet, RWKV), used in hybrids."]],
    next: ["lstm", "seq2seq-attention"],
  },
  {
    id: "attention", title: "Attention and the Transformer block",
    lead: "Let every token look at every other token and decide what matters. The idea that powers every frontier model.",
    body: `<div class="eq">Attention(Q, K, V) = softmax(QKᵀ / √d_k + M) V</div>
<p>Each token produces a <b>query</b> (what am I looking for?), a <b>key</b> (what do I contain?) and a <b>value</b> (what do I pass on?). Scores QKᵀ compare every query with every key; softmax turns each row into weights; the output is a weighted average of values. The mask M sets future positions to −∞ for <b>causal</b> (decoder) models so a token cannot see what comes after it.</p>
<p><b>Multi-head attention</b> runs h attention operations in parallel on smaller projections and concatenates them. <b>Grouped-query attention (GQA)</b> shares keys and values across groups of query heads to shrink the KV cache; <b>multi-head latent attention (MLA)</b>, from DeepSeek, compresses K and V into a small latent vector for the same reason.</p>
<p><b>The block</b> (decoder-only, pre-norm): x = x + Attn(Norm(x)); x = x + FFN(Norm(x)). Stack N blocks, add token embeddings at the bottom and a projection to vocabulary logits at the top.</p>
<p><b>Position:</b> attention is order-blind, so position is injected: sinusoidal or learned absolute embeddings (original), <b>RoPE</b> rotations (most modern LLMs), or ALiBi biases.</p>
<p><b>Cost:</b> attention is O(n²) in sequence length for compute and memory of the score matrix; FlashAttention computes it in tiles without materialising the matrix, making it memory-linear and much faster. Sparse attention (DeepSeek Sparse Attention), sliding windows and hybrid linear layers cut the n² further for long context.</p>`,
    code: { title: "A complete causal self-attention + Transformer block", py: R`
import math, torch, torch.nn as nn, torch.nn.functional as F

class CausalSelfAttention(nn.Module):
    def __init__(self, d, n_heads):
        super().__init__(); self.h = n_heads; self.qkv = nn.Linear(d, 3 * d, bias=False); self.o = nn.Linear(d, d, bias=False)
    def forward(self, x):
        B, T, D = x.shape
        q, k, v = self.qkv(x).split(D, dim=-1)
        q, k, v = (t.view(B, T, self.h, D // self.h).transpose(1, 2) for t in (q, k, v))   # (B,h,T,dh)
        att = (q @ k.transpose(-2, -1)) / math.sqrt(q.size(-1))
        mask = torch.triu(torch.ones(T, T, dtype=torch.bool, device=x.device), 1)
        att = att.masked_fill(mask, float("-inf")).softmax(-1)
        y = att @ v                      # same as F.scaled_dot_product_attention(q, k, v, is_causal=True)
        return self.o(y.transpose(1, 2).reshape(B, T, D))

class TransformerBlock(nn.Module):
    def __init__(self, d=256, n_heads=8):
        super().__init__()
        self.n1, self.n2 = nn.RMSNorm(d), nn.RMSNorm(d)
        self.attn = CausalSelfAttention(d, n_heads)
        self.ffn = nn.Sequential(nn.Linear(d, 4 * d), nn.GELU(), nn.Linear(4 * d, d))
    def forward(self, x):
        x = x + self.attn(self.n1(x))
        return x + self.ffn(self.n2(x))

x = torch.randn(2, 10, 256)
print(TransformerBlock()(x).shape)        # torch.Size([2, 10, 256])
` },
    why: [["Why did attention replace recurrence?", "<p>Every token can reach every other in one step (path length 1 instead of n), and all positions are computed in parallel on GPUs during training. RNNs must process tokens sequentially and struggle to carry information over long distances.</p>"],
          ["Why is the KV cache the main memory cost when serving?", "<p>During generation each new token attends to all previous tokens, so their keys and values are cached: 2 × layers × kv_heads × head_dim × sequence_length × bytes per user. At long context this exceeds the model weights, which is why GQA, MLA, quantised caches and sparse attention exist.</p>"]],
    recall: [["Attention formula?", "softmax(QKᵀ/√d_k + mask)V."], ["GQA vs MLA?", "GQA shares K/V heads across query groups; MLA compresses K/V into a low-dimensional latent."], ["Decoder block (pre-norm)?", "x + Attn(Norm(x)), then x + FFN(Norm(x))."]],
    next: ["transformer", "moe-longctx"],
  },
  {
    id: "embeddings", title: "Embeddings and representation learning",
    lead: "Turn discrete things (words, users, products, images) into vectors where distance means similarity.",
    body: `<p>An <b>embedding layer</b> is a lookup table: token id → learned vector. Training shapes the space so that items used in similar contexts end up close. word2vec (2013) showed vector arithmetic (king − man + woman ≈ queen); contextual models (ELMo, BERT, GPT) give each token a vector that depends on its sentence.</p>
<p><b>Sentence and document embeddings</b> come from encoder models trained with <b>contrastive learning</b>: pull matching pairs (question, answer) together and push others apart (InfoNCE loss with in-batch negatives). These power semantic search, RAG, clustering, deduplication and recommendations.</p>
<p><b>Multimodal embeddings</b> (CLIP, SigLIP) place images and text in one space, enabling text-to-image search and zero-shot classification.</p>
<p><b>Practical choices:</b> dimension (256–4096; Matryoshka embeddings let you truncate), normalisation, the distance metric the model was trained with, max input length, and domain fit. Benchmark candidates on your own retrieval data, not only on public leaderboards such as MTEB.</p>`,
    code: { title: "Contrastive (InfoNCE) loss with in-batch negatives", py: R`
import torch, torch.nn.functional as F
def info_nce(q, d, temperature=0.05):
    """q[i] should match d[i]; every other d[j] in the batch is a negative."""
    q, d = F.normalize(q, dim=-1), F.normalize(d, dim=-1)
    logits = q @ d.T / temperature            # (B, B) cosine similarities
    labels = torch.arange(q.size(0))
    return (F.cross_entropy(logits, labels) + F.cross_entropy(logits.T, labels)) / 2

B, D = 64, 384
queries = torch.randn(B, D, requires_grad=True)
docs = queries.detach() + 0.5 * torch.randn(B, D)            # positives are noisy copies
print("loss:", info_nce(queries, docs).item())
print("random pairing loss:", info_nce(torch.randn(B, D), torch.randn(B, D)).item(), "≈ ln(64) =", round(torch.log(torch.tensor(64.)).item(), 2))
` },
    recall: [["What is an embedding layer mechanically?", "A learned lookup table from ids to vectors."], ["InfoNCE in one line?", "Cross-entropy over similarities where the matching pair is the correct class and other batch items are negatives."], ["What are Matryoshka embeddings?", "Embeddings trained so prefixes (first k dims) are usable on their own."]],
    next: ["word2vec", "clip-diffusion", "rag"],
  },
  {
    id: "transfer", title: "Transfer learning and fine-tuning",
    lead: "Do not train from scratch. Start from a model that already understands images or language and adapt it.",
    body: `<p>Pretrained models learn general features from huge data. <b>Transfer</b> reuses them:</p>
<ul><li><b>Feature extraction:</b> freeze the backbone, train a new head. Fast, needs little data.</li>
<li><b>Full fine-tuning:</b> update all weights with a small learning rate. Best accuracy with enough data; expensive for big models; risks <b>catastrophic forgetting</b>.</li>
<li><b>Parameter-efficient fine-tuning (PEFT):</b> LoRA, QLoRA, adapters, prefix tuning: train &lt;1% of parameters. The default for LLMs.</li>
<li><b>Gradual unfreezing / discriminative learning rates:</b> lower LR for early layers, higher for later ones.</li></ul>
<p>For LLMs the ladder is: prompt → few-shot examples → RAG → fine-tune (SFT, then preference tuning like DPO) → continued pretraining. Climb only as far as you must.</p>`,
    code: { title: "Fine-tune a pretrained vision model's head, then the whole network", py: R`
import torch, torch.nn as nn
from torchvision.models import resnet18, ResNet18_Weights
model = resnet18(weights=ResNet18_Weights.DEFAULT)
for p in model.parameters(): p.requires_grad = False          # stage 1: freeze backbone
model.fc = nn.Linear(model.fc.in_features, 5)                  # new head for 5 classes
opt = torch.optim.AdamW(model.fc.parameters(), lr=1e-3)
print("trainable (head only):", sum(p.numel() for p in model.parameters() if p.requires_grad))

for p in model.parameters(): p.requires_grad = True            # stage 2: unfreeze with lower LRs
opt = torch.optim.AdamW([
    {"params": [p for n, p in model.named_parameters() if not n.startswith(("layer4", "fc"))], "lr": 1e-5},
    {"params": model.layer4.parameters(), "lr": 1e-4},
    {"params": model.fc.parameters(), "lr": 1e-3},
])
print("trainable (all):", sum(p.numel() for p in model.parameters() if p.requires_grad))
` },
    recall: [["Feature extraction vs fine-tuning?", "Freeze backbone and train a head vs update all (or most) weights."], ["What is catastrophic forgetting?", "Losing pretrained abilities when fine-tuning overwrites weights."], ["LLM customisation ladder?", "Prompt → few-shot → RAG → fine-tune (SFT, DPO) → continued pretraining."]],
    next: ["lora"],
  },
  {
    id: "debugging", title: "Debugging and diagnosing training",
    lead: "Neural networks fail silently: they still produce numbers. A systematic checklist saves days.",
    body: `<ol><li><b>Check the data:</b> look at batches after all transforms; verify labels align with inputs; check class balance and tokenisation.</li>
<li><b>Check initial loss:</b> classification should start near ln(num_classes).</li>
<li><b>Overfit one batch:</b> loss must go near zero on 2–8 examples. If not: bug in model, loss, labels or optimiser.</li>
<li><b>Simplify:</b> smallest model, no augmentation, no regularisation, then add back.</li>
<li><b>Watch more than loss:</b> gradient norm, learning rate, activation statistics, the ratio of update size to weight size (~1e-3), and a few predictions printed every N steps.</li></ol>
<table class="mini-table"><thead><tr><th>Symptom</th><th>Likely causes</th></tr></thead><tbody>
<tr><td>Loss NaN / inf</td><td>LR too high, log(0), division by zero, FP16 overflow, bad data row</td></tr>
<tr><td>Loss flat from the start</td><td>LR too low, frozen params, labels shuffled vs inputs, dead ReLUs</td></tr>
<tr><td>Train ↓, validation ↑</td><td>overfitting: regularise, more data, early stop</td></tr>
<tr><td>Both high and flat</td><td>underfitting: bigger model, longer training, better features</td></tr>
<tr><td>Sudden spikes</td><td>bad batches, LR too high, missing warm-up or clipping</td></tr>
<tr><td>Great val, poor in production</td><td>leakage, train/serve skew, distribution shift</td></tr></tbody></table>
<p>Also remember <code>model.eval()</code> for inference (dropout and BatchNorm behave differently), <code>torch.no_grad()</code>, and setting seeds for reproducibility.</p>`,
    code: { title: "The overfit-one-batch test", py: R`
import torch, torch.nn as nn
torch.manual_seed(0)
model = nn.Sequential(nn.Linear(20, 64), nn.ReLU(), nn.Linear(64, 3))
x, y = torch.randn(8, 20), torch.randint(0, 3, (8,))
opt = torch.optim.Adam(model.parameters(), 1e-2)
print("initial loss", nn.functional.cross_entropy(model(x), y).item(), " expected ~", round(torch.log(torch.tensor(3.)).item(), 3))
for i in range(300):
    loss = nn.functional.cross_entropy(model(x), y); opt.zero_grad(); loss.backward(); opt.step()
print("after 300 steps", loss.item())     # should be ~0; if not, there is a bug
` },
    recall: [["Expected initial loss for 10 classes?", "ln 10 ≈ 2.30."], ["What does overfitting one batch test?", "That the model, loss and optimiser can learn at all."], ["Why call model.eval() before inference?", "Disables dropout and uses BatchNorm running statistics."]],
  },
  ],
  cheats: [
    ["Layer", "h = φ(Wx + b); no φ ⇒ collapses to linear"],
    ["Activations", "ReLU · GELU · SiLU · SwiGLU (LLMs) · softmax (output)"],
    ["Output/loss", "linear+MSE · sigmoid+BCE · softmax+CE"],
    ["Init", "He 2/fan_in (ReLU) · Xavier (tanh)"],
    ["Norms", "BatchNorm (CNN) · LayerNorm · RMSNorm (LLMs) · pre-norm"],
    ["Residual", "y = x + F(x): gradient highway"],
    ["Conv size", "⌊(N+2P−K)/S⌋+1; params k²·Cin·Cout"],
    ["LSTM", "forget/input/output gates; additive cell state"],
    ["Attention", "softmax(QKᵀ/√d + M)V; MHA · GQA · MLA; RoPE"],
    ["Block", "x+Attn(Norm x); x+FFN(Norm x)"],
    ["Contrastive", "InfoNCE with in-batch negatives"],
    ["Debug", "check data → initial loss ln C → overfit one batch → watch grad norm"],
  ],
  projects: [["CIFAR-10 to 94%", "Train a ResNet-style CNN on CIFAR-10 with augmentation, one-cycle LR and mixed precision; log everything."], ["GPT from scratch", "Follow Karpathy's nanoGPT: train a character- or token-level Transformer on a book, then add RoPE and RMSNorm."], ["Semantic search", "Fine-tune a small embedding model with InfoNCE on your own question–answer pairs and measure recall@10 before and after."]],
  resources: [["Dive into Deep Learning (free, interactive)", "https://d2l.ai/"], ["Karpathy: Neural Networks Zero to Hero", "https://karpathy.ai/zero-to-hero.html"], ["Deep Learning (Goodfellow, Bengio, Courville)", "https://www.deeplearningbook.org/"], ["Understanding Deep Learning (Prince, free)", "https://udlbook.github.io/udlbook/"], ["The Illustrated Transformer", "https://jalammar.github.io/illustrated-transformer/"], ["A Recipe for Training Neural Networks (Karpathy)", "https://karpathy.github.io/2019/04/25/recipe/"]],
});
})();
