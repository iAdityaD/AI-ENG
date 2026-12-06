/* Era 3: 2012 – 2016 */
(function () {
const R = String.raw;

ATLAS.add({
  id: "alexnet", era: "deep", year: 2012, major: true,
  title: "AlexNet: the deep learning big bang",
  short: "An 8-layer CNN trained on two gaming GPUs cuts ImageNet error from 26% to 15.3%, and the whole field switches to deep learning.",
  tags: ["CNN", "GPU", "ImageNet", "dropout"],
  summary: "Alex Krizhevsky, Ilya Sutskever and Geoffrey Hinton entered ILSVRC 2012 with a deep CNN trained for about a week on two NVIDIA GTX 580 cards (3 GB each). It won with 15.3% top-5 error against 26.2% for the runner-up. Within two years nearly every computer vision group had switched to deep networks; within four, Google, Facebook and Baidu had built deep learning labs. Sutskever later co-founded OpenAI; Hinton shared the 2018 Turing Award and the 2024 Nobel Prize in Physics.",
  learn: R`
<h2>The architecture</h2>
<p>Five convolutional layers followed by three fully connected layers, ~60 million parameters and 650,000 neurons. The first conv layer uses 96 kernels of 11×11 with stride 4 on 224×224×3 images. The network was split across two GPUs because one did not have enough memory, with cross-GPU communication only in certain layers (an early form of <b>model parallelism</b>).</p>
<h2>The recipe that made it work (each one is now standard)</h2>
<ol>
<li><b>ReLU activations</b>: trained ~6× faster than tanh to the same error.</li>
<li><b>GPU training</b>: hand-written CUDA convolution kernels (cuda-convnet).</li>
<li><b>Dropout</b> in the FC layers: randomly zero 50% of neurons during training, forcing redundancy and reducing overfitting.</li>
<li><b>Data augmentation</b>: random crops, horizontal flips, and PCA colour jitter, effectively multiplying the dataset.</li>
<li><b>Local response normalisation</b> (later replaced by BatchNorm) and overlapping pooling.</li>
<li><b>SGD with momentum 0.9 and weight decay</b>, learning rate divided by 10 when validation error plateaued.</li>
</ol>
<h2>Why it changed everything</h2>
<p>The gap (11 points) was too big to ignore. It proved the formula <mark>big data + big compute + deep networks + end-to-end learning beats hand-engineered features</mark>. Every later milestone is a variant of this formula at larger scale. Compute for landmark models has grown by roughly 4–5× per year since (see the chart on the home page).</p>
<h2>What came right after</h2>
<table><thead><tr><th>Year</th><th>Model</th><th>Top-5 error</th><th>Key idea</th></tr></thead><tbody>
<tr><td>2012</td><td>AlexNet</td><td>15.3%</td><td>Deep CNN on GPUs</td></tr>
<tr><td>2013</td><td>ZFNet</td><td>11.7%</td><td>Visualising features to tune architecture</td></tr>
<tr><td>2014</td><td>VGG-16/19</td><td>7.3%</td><td>Only 3×3 convs, deeper</td></tr>
<tr><td>2014</td><td>GoogLeNet (Inception)</td><td>6.7%</td><td>Parallel multi-scale branches, 1×1 bottlenecks</td></tr>
<tr><td>2015</td><td>ResNet-152</td><td>3.57%</td><td>Residual connections (better than human ~5.1%)</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Proof that scale wins.</b> A simple architecture trained on far more data with far more compute crushed decades of hand-crafted vision pipelines.",
    "<b>Dropout and data augmentation</b> became the standard regularisers for deep nets.",
  ],
  papers: [
    { title: "ImageNet Classification with Deep Convolutional Neural Networks", authors: "A. Krizhevsky, I. Sutskever, G. E. Hinton", venue: "NeurIPS", year: 2012, url: "https://papers.nips.cc/paper/2012/hash/c399862d3b9d6b76c8436e924a68c45b-Abstract.html",
      core: ["ReLU nonlinearity", "Multi-GPU training", "Local response normalisation, overlapping pooling", "Data augmentation and dropout", "Qualitative analysis: learned kernels and nearest neighbours in feature space"],
      helped: "Started the deep learning era; the 'AlexNet moment' is the reference point for any sudden AI leap." },
    { title: "Dropout: A Simple Way to Prevent Neural Networks from Overfitting", authors: "N. Srivastava, G. Hinton, A. Krizhevsky, I. Sutskever, R. Salakhutdinov", venue: "JMLR 15", year: 2014, url: "https://jmlr.org/papers/v15/srivastava14a.html",
      core: ["Randomly drop units during training", "Interpretation as training an exponential ensemble of thinned networks", "Weight scaling at test time"],
      helped: "Standard regulariser for years; still used in fine-tuning and smaller models (most large LLM pre-training now uses little or no dropout)." },
    { title: "Very Deep Convolutional Networks for Large-Scale Image Recognition (VGG)", authors: "K. Simonyan, A. Zisserman", venue: "ICLR", year: 2015, url: "https://arxiv.org/abs/1409.1556",
      core: ["Stacks of 3×3 convolutions", "Depth 16–19 layers", "Simple, uniform design"],
      helped: "Showed depth matters; VGG features became a standard backbone and perceptual loss." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "224×224×3", s: "image" }, { t: "Conv1 11×11", s: "96, stride 4", c: "acc" }, { t: "Conv2 5×5", s: "256", c: "acc" }, { t: "Conv3-5 3×3", s: "384, 384, 256", c: "acc" }, { t: "FC 4096 ×2", s: "+ dropout", c: "vio" }, { t: "Softmax 1000", c: "alt" }], { bw: 112, gap: 22 }), caption: "AlexNet: 5 conv layers + 3 FC layers, ~60M parameters, split across two GPUs." },
  ],
  charts: [
    C.bar({ title: "ImageNet top-5 error by year (lower is better)", sub: "ILSVRC winners. Deep learning arrives in 2012; by 2015 models beat the ~5.1% human estimate.", fmt: (v) => v + "%",
      items: [ { label: "2010 · NEC (SIFT+SVM)", value: 28.2 }, { label: "2011 · XRCE (Fisher vectors)", value: 25.8 }, { label: "2012 · AlexNet", value: 15.3, note: "deep CNN" }, { label: "2013 · ZFNet", value: 11.7 }, { label: "2014 · GoogLeNet", value: 6.7 }, { label: "Human (Karpathy est.)", value: 5.1 }, { label: "2015 · ResNet", value: 3.57 }, { label: "2017 · SENet", value: 2.25 } ] }),
  ],
  code: [
    { title: "Fine-tune a pretrained CNN (transfer learning)", intro: "Nobody trains AlexNet-scale models from scratch for a new task. Load ImageNet weights, replace the final layer, fine-tune. This 2014-era pattern (Yosinski et al., 'How transferable are features') is the ancestor of fine-tuning LLMs.",
      py: R`
import torch, torch.nn as nn
from torchvision import models, datasets, transforms

weights = models.ResNet18_Weights.DEFAULT
model = models.resnet18(weights=weights)
for p in model.parameters():
    p.requires_grad = False                   # freeze the backbone
model.fc = nn.Linear(model.fc.in_features, 2) # new head: e.g. cats vs dogs

tf = transforms.Compose([
    transforms.RandomResizedCrop(224), transforms.RandomHorizontalFlip(),   # AlexNet-style augmentation
    transforms.ToTensor(), weights.transforms().__dict__.get("normalize", transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225])),
])
ds = datasets.ImageFolder("data/train", transform=tf)
dl = torch.utils.data.DataLoader(ds, batch_size=32, shuffle=True)
opt = torch.optim.SGD(model.fc.parameters(), lr=1e-2, momentum=0.9, weight_decay=5e-4)
for x, y in dl:
    loss = nn.functional.cross_entropy(model(x), y)
    opt.zero_grad(); loss.backward(); opt.step()
`,
      rs: R`
// Serve an exported ONNX image classifier from Rust with ONNX Runtime.
// Python: torch.onnx.export(model, torch.randn(1,3,224,224), "model.onnx")
// Cargo.toml: ort = "2", ndarray = "0.16"
use ort::session::Session;
use ndarray::Array4;

fn main() -> ort::Result<()> {
    let mut session = Session::builder()?.commit_from_file("model.onnx")?;
    let input = Array4::<f32>::zeros((1, 3, 224, 224));      // preprocessed image
    let outputs = session.run(ort::inputs![ort::value::Tensor::from_array(input)?])?;
    let logits = outputs[0].try_extract_array::<f32>()?;
    println!("logits: {:?}", logits);
    Ok(())
}
` },
  ],
  scenario: R`<div class="who">Scenario · medical imaging startup</div>
<p>You have 3,000 labelled chest X-rays. Training from scratch would overfit badly. Following the AlexNet → transfer-learning path: start from a pretrained backbone (in 2026 a self-supervised vision foundation model such as DINOv2/v3 or a medical-specific encoder), fine-tune with heavy augmentation, validate per hospital to catch distribution shift, and calibrate probabilities. Also check for "shortcut learning": a famous failure where a model learned to spot the hospital's scanner tag rather than the disease.</p>`,
  why: [
    ["Why did the 2012 result convince people when earlier neural-network successes had not?", "<p>ImageNet was the field's agreed, hard, public benchmark, and the margin (≈11 points) was enormous. Clear wins on shared benchmarks move communities.</p>"],
    ["Why does dropout reduce overfitting?", "<p>Units cannot rely on specific other units (no co-adaptation), so each learns more robust features. It approximates averaging many sub-networks, i.e. an ensemble, at the cost of one.</p>"],
    ["Why does data augmentation work?", "<p>It encodes invariances we know are true (a flipped cat is still a cat), effectively creating new labelled examples and teaching the model which variations to ignore.</p>"],
    ["Why do features learned on ImageNet transfer to unrelated tasks like X-rays?", "<p>Early and middle layers learn general features (edges, textures, shapes) useful for almost any image. Only the top layers are task-specific. The same principle explains why a language model pre-trained on the web can be fine-tuned for legal documents.</p>"],
  ],
  side: [
    { t: "Object detection & segmentation", d: "R-CNN (2014) → Faster R-CNN (2015) → YOLO (2016, one-shot real-time) → Mask R-CNN (2017) → DETR (2020, Transformer) → SAM (2023, promptable segmentation) → SAM 2/3." },
    { t: "Self-supervised vision", d: "SimCLR, MoCo (2020), MAE (2021), DINOv2 (2023): learning features without labels, now the backbone for many VLMs." },
  ],
});

ATLAS.add({
  id: "word2vec", era: "deep", year: 2013, major: true,
  title: "Word2vec: meaning as vectors",
  short: "Mikolov et al. train shallow networks to predict context words; the resulting embeddings encode meaning so that king − man + woman ≈ queen.",
  tags: ["embeddings", "NLP", "self-supervised"],
  summary: "Computers saw words as arbitrary IDs: 'cat' and 'dog' were as different as 'cat' and 'carburettor'. Word2vec learned a dense vector for each word by predicting neighbouring words in billions of tokens of text. Words used in similar contexts got similar vectors, and directions in the space captured relationships (gender, tense, country–capital). <mark>Embeddings are the input layer of every LLM and the core of every RAG system you will build.</mark>",
  learn: R`
<h2>The distributional hypothesis</h2>
<p>"You shall know a word by the company it keeps" (J. R. Firth, 1957). If two words appear in similar contexts, they likely have similar meanings. Earlier methods (LSA, 1990) factorised word–document count matrices; Bengio et al. (2003) learned embeddings inside a neural language model but it was slow.</p>
<h2>Two architectures</h2>
<ul><li><b>CBOW</b> (continuous bag of words): predict the centre word from the average of its context vectors.</li>
<li><b>Skip-gram</b>: predict each context word from the centre word. Better for rare words.</li></ul>
<p>Both are essentially one hidden layer with no non-linearity: an embedding lookup followed by a dot product with output vectors.</p>
<h2>The efficiency tricks (the real contribution)</h2>
<p>A full softmax over a 1M-word vocabulary is expensive. The second paper introduced <b>negative sampling</b>: instead of normalising over all words, train a binary classifier to tell the true context word apart from k random "negative" words: <code>log σ(u_ctx · v_w) + Σₖ log σ(−u_negₖ · v_w)</code>. Plus <b>subsampling</b> of frequent words ("the", "a"). Trained on 100B words of Google News in about a day.</p>
<div class="callout break"><span class="label">Breakthrough moment</span><code>vec("king") − vec("man") + vec("woman")</code> has <code>vec("queen")</code> as its nearest neighbour. Linear structure emerged from a prediction task nobody designed for analogies.</div>
<h2>Limitations that led to the next milestones</h2>
<ul><li><b>One vector per word</b>: "bank" (river) and "bank" (money) share a vector. Contextual embeddings (ELMo 2018, BERT 2018) fixed this.</li>
<li><b>Out-of-vocabulary</b> words have no vector. FastText (2016) used character n-grams; modern LLMs use sub-word tokens (BPE).</li>
<li><b>Bias</b>: embeddings learn societal stereotypes from text (Bolukbasi et al. 2016: "man : programmer :: woman : homemaker").</li></ul>
<h2>Embeddings in 2026</h2>
<p>You will use sentence/document embedding models (e.g. OpenAI text-embedding-3, Cohere Embed, Voyage, open models such as BGE-M3, Qwen3-Embedding, Jina, nomic-embed) for search, clustering, deduplication, recommendations and RAG. They are trained with <b>contrastive learning</b>, a direct descendant of negative sampling: pull matching pairs together, push random pairs apart.</p>`,
  breakthroughs: [
    "<b>Self-supervised learning from raw text.</b> No labels needed: the text supervises itself by hiding words. This principle scaled into GPT and BERT.",
    "<b>Negative sampling / contrastive objectives.</b> The same idea trains CLIP, sentence embedders and retrieval models.",
  ],
  papers: [
    { title: "Efficient Estimation of Word Representations in Vector Space", authors: "T. Mikolov, K. Chen, G. Corrado, J. Dean", venue: "ICLR workshop", year: 2013, url: "https://arxiv.org/abs/1301.3781",
      core: ["CBOW and Skip-gram architectures", "Word analogy test set (semantic and syntactic)", "Training cost vs quality comparisons"],
      helped: "Made high-quality embeddings cheap; NLP switched from sparse features to dense vectors." },
    { title: "Distributed Representations of Words and Phrases and their Compositionality", authors: "T. Mikolov, I. Sutskever, K. Chen, G. Corrado, J. Dean", venue: "NeurIPS", year: 2013, url: "https://arxiv.org/abs/1310.4546",
      core: ["Negative sampling", "Subsampling frequent words", "Phrase detection ('New_York')", "Additive compositionality"],
      helped: "Introduced the contrastive objective that underpins modern embedding models." },
    { title: "GloVe: Global Vectors for Word Representation", authors: "J. Pennington, R. Socher, C. Manning", venue: "EMNLP", year: 2014, url: "https://nlp.stanford.edu/pubs/glove.pdf",
      core: ["Factorising the log co-occurrence matrix", "Ratios of co-occurrence probabilities encode meaning"],
      helped: "Connected predictive (word2vec) and count-based methods; widely used pretrained vectors." },
    { title: "A Neural Probabilistic Language Model", authors: "Y. Bengio, R. Ducharme, P. Vincent, C. Jauvin", venue: "JMLR", year: 2003, url: "https://www.jmlr.org/papers/volume3/bengio03a/bengio03a.pdf",
      core: ["Learned word feature vectors inside a neural LM", "Fights the curse of dimensionality of n-gram models"],
      helped: "The first neural language model; the ancestor of GPT." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "centre word", s: "'fox' (one-hot)" }, { t: "Embedding E", s: "V × d lookup", c: "acc" }, { t: "v_fox ∈ ℝᵈ", c: "hi" }, [{ t: "· u_quick → σ → 1", c: "alt" }, { t: "· u_jumps → σ → 1", c: "alt" }, { t: "· u_random → σ → 0" }]], { bw: 140 }), caption: "Skip-gram with negative sampling: real context words should score 1, random words 0. After training, E holds the word vectors." },
    { svg: D.raw(520, 240, () => {
        const P = { man: [80, 180], woman: [80, 70], king: [330, 190], queen: [330, 80] };
        let s = "";
        Object.entries(P).forEach(([k, [x, y]]) => (s += `<circle cx="${x}" cy="${y}" r="6" style="fill:var(--series-1)"/>` + D.text(x + 40, y, k, "dg-text")));
        s += `<path d="M80,174 L80,78" class="dg-arrow hi"/><path d="M330,184 L330,88" class="dg-arrow hi"/>`;
        s += `<path d="M86,180 L322,190" class="dg-arrow acc"/><path d="M86,70 L322,80" class="dg-arrow acc"/>`;
        s += D.text(200, 225, "same 'gender' direction (dashed) and same 'royalty' direction (solid)", "dg-sub");
        return s; }, "word analogies"), caption: "Analogies as parallel vectors in embedding space (2-D projection for illustration)." },
  ],
  code: [
    { title: "Skip-gram with negative sampling in PyTorch", intro: "A complete, small word2vec. Train on any text, then query nearest neighbours.",
      py: R`
import torch, torch.nn as nn, random, collections
text = open("text8.txt").read().split()[:500_000]       # any large text
vocab = [w for w, c in collections.Counter(text).most_common(10_000)]
stoi = {w: i for i, w in enumerate(vocab)}
ids = [stoi[w] for w in text if w in stoi]

pairs = [(ids[i], ids[j]) for i in range(len(ids))
         for j in range(max(0, i - 2), min(len(ids), i + 3)) if i != j]

class SGNS(nn.Module):
    def __init__(self, V, d=100):
        super().__init__()
        self.inp = nn.Embedding(V, d)   # word vectors (what we keep)
        self.out = nn.Embedding(V, d)   # context vectors
    def forward(self, w, c, neg):
        v = self.inp(w)                                   # (B, d)
        pos = torch.sigmoid((v * self.out(c)).sum(-1)).log()
        negs = torch.sigmoid(-(self.out(neg) @ v.unsqueeze(-1)).squeeze(-1)).log().sum(-1)
        return -(pos + negs).mean()

V = len(vocab); model = SGNS(V); opt = torch.optim.Adam(model.parameters(), 3e-3)
for step in range(20_000):
    batch = random.sample(pairs, 512)
    w = torch.tensor([p[0] for p in batch]); c = torch.tensor([p[1] for p in batch])
    neg = torch.randint(0, V, (512, 5))                  # 5 negatives per pair
    loss = model(w, c, neg); opt.zero_grad(); loss.backward(); opt.step()

E = nn.functional.normalize(model.inp.weight.detach(), dim=1)
def nearest(word, k=5):
    sims = E @ E[stoi[word]]
    return [vocab[i] for i in sims.topk(k + 1).indices[1:]]
print(nearest("king"))
`,
      rs: R`
// Cosine similarity + nearest neighbours over an embedding matrix: the core of
// every vector search. Plain Rust, no crates.
fn cosine(a: &[f32], b: &[f32]) -> f32 {
    let dot: f32 = a.iter().zip(b).map(|(x, y)| x * y).sum();
    let na: f32 = a.iter().map(|x| x * x).sum::<f32>().sqrt();
    let nb: f32 = b.iter().map(|x| x * x).sum::<f32>().sqrt();
    dot / (na * nb + 1e-8)
}

fn nearest<'a>(query: &[f32], words: &'a [(&'a str, Vec<f32>)], k: usize) -> Vec<(&'a str, f32)> {
    let mut scored: Vec<(&str, f32)> = words.iter().map(|(w, v)| (*w, cosine(query, v))).collect();
    scored.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap());
    scored.into_iter().take(k).collect()
}

fn main() {
    let words = vec![
        ("king", vec![0.9, 0.8, 0.1]), ("queen", vec![0.9, 0.1, 0.8]),
        ("man", vec![0.1, 0.9, 0.1]), ("woman", vec![0.1, 0.1, 0.9]),
    ];
    // king - man + woman
    let q: Vec<f32> = (0..3).map(|i| words[0].1[i] - words[2].1[i] + words[3].1[i]).collect();
    println!("{:?}", nearest(&q, &words, 2));   // queen first
}
` },
  ],
  syntax: [
    ["Lifetimes", "(no equivalent)", "fn nearest<'a>(…) -> Vec<(&'a str, f32)>", "Tells the compiler the returned &amp;str borrows from <code>words</code>."],
    ["Sort by float", "sorted(xs, key=lambda t: -t[1])", "xs.sort_by(|a, b| b.1.partial_cmp(&a.1).unwrap())", "Floats are not totally ordered (NaN), so Rust needs <code>partial_cmp</code>."],
    ["Counter", "collections.Counter(xs)", "HashMap<&str, usize> + entry().or_insert(0)", ""],
  ],
  scenario: R`<div class="who">Scenario · e-commerce search that understands intent</div>
<p>Users search "running shoes for flat feet" but the product says "stability trainers, arch support". Keyword search fails. You embed every product description and the query with an embedding model, store vectors in a vector database, and retrieve by cosine similarity. You then combine it with keyword search (BM25) in a <b>hybrid</b> ranker because embeddings miss exact model numbers. This exact pattern becomes RAG in the 2020 milestone.</p>`,
  why: [
    ["Why does predicting context words produce vectors that capture meaning?", "<p>To predict context well, words that appear in similar contexts must map to similar vectors, since the same output vectors must score them highly. Similar usage → similar vectors → semantic similarity.</p>"],
    ["Why is negative sampling much faster than a full softmax?", "<p>A full softmax needs a dot product with every vocabulary word (e.g. 1M) per example. Negative sampling needs 1 positive + k (5–20) negatives.</p>"],
    ["Why are static word embeddings insufficient for modern NLP?", "<p>Meaning depends on context ('bank', 'apple', 'run'). Contextual models compute a different vector for each occurrence using the whole sentence, which is what Transformers do in every layer.</p>"],
    ["Why do we usually compare embeddings with cosine similarity rather than Euclidean distance?", "<p>Vector length often reflects word frequency or confidence rather than meaning; cosine compares direction only. Many embedding models output normalised vectors, making cosine and dot product equivalent.</p>"],
  ],
  side: [
    { t: "Dimensionality reduction for visualisation", d: "Use PCA, t-SNE or UMAP to plot embeddings in 2-D. Beware: t-SNE distances between clusters are not meaningful." },
    { t: "Bias in embeddings", d: "Debiasing methods (Bolukbasi 2016) and evaluation suites; a fairness responsibility for anyone shipping search or ranking." },
  ],
});

ATLAS.add({
  id: "seq2seq-attention", era: "deep", year: 2014, major: true,
  title: "Sequence-to-sequence and the birth of attention",
  short: "Encoder–decoder LSTMs translate whole sentences; Bahdanau, Cho and Bengio add attention so the decoder can look back at every input word.",
  tags: ["seq2seq", "attention", "translation"],
  summary: "Sutskever, Vinyals and Le showed an LSTM can read a sentence into a single vector and another LSTM can generate the translation. But squeezing a whole sentence into one fixed vector is a bottleneck. Bahdanau, Cho and Bengio's fix: at each output step, compute a weighted average of <i>all</i> encoder states, with weights learned from relevance. <mark>This is the first neural attention mechanism, and three years later it became the whole model.</mark>",
  learn: R`
<h2>Encoder–decoder (seq2seq)</h2>
<p>The encoder reads input tokens x₁…x_T and produces hidden states h₁…h_T. The final state is the "thought vector" that initialises the decoder, which generates y₁, y₂,… one token at a time, each conditioned on previous outputs. Training uses <b>teacher forcing</b> (feed the true previous token); inference uses greedy or <b>beam search</b>. A curious trick: reversing the input sentence improved results, because it put the first source words close to the first target words.</p>
<h2>The bottleneck</h2>
<p>Translation quality dropped sharply for sentences longer than ~20 words: a fixed-size vector cannot hold everything.</p>
<h2>Additive (Bahdanau) attention</h2>
<p>At decoder step t with state sₜ₋₁:</p>
<ol><li><b>Score</b> each encoder state: <code>eₜᵢ = vᵀ tanh(W·sₜ₋₁ + U·hᵢ)</code></li>
<li><b>Normalise</b> with softmax: <code>αₜᵢ = exp(eₜᵢ) / Σⱼ exp(eₜⱼ)</code> (weights sum to 1)</li>
<li><b>Context</b> = weighted sum: <code>cₜ = Σᵢ αₜᵢ hᵢ</code></li>
<li>Feed cₜ into the decoder for this step.</li></ol>
<p>The weights α form a soft <b>alignment</b>: plotting them shows which source word each target word "looks at". For English→French, the matrix is roughly diagonal, with reversals where adjectives and nouns swap order.</p>
<h2>Luong attention (2015)</h2>
<p>Simplified scoring to a dot product <code>sₜᵀ hᵢ</code> or bilinear <code>sₜᵀ W hᵢ</code>. Dot-product attention is faster on GPUs and is exactly what the Transformer uses, with scaling by √d.</p>
<h2>Query, key, value: the general view</h2>
<p>Rewrite attention as a soft dictionary lookup: the decoder state is a <b>query</b>, encoder states are <b>keys</b> (used for matching) and <b>values</b> (what gets returned). Output = Σ softmax(query·keys) × values. In 2017 the Transformer applied this to every token attending to every other token (<b>self-attention</b>).</p>`,
  breakthroughs: [
    "<b>End-to-end neural translation.</b> A single network replaced phrase tables, alignment models and language models of statistical MT. Google Translate switched to neural MT in 2016.",
    "<b>Attention as differentiable lookup.</b> Learning where to look, instead of compressing everything, solved long-input bottlenecks and gave interpretable alignments.",
  ],
  papers: [
    { title: "Sequence to Sequence Learning with Neural Networks", authors: "I. Sutskever, O. Vinyals, Q. V. Le", venue: "NeurIPS", year: 2014, url: "https://arxiv.org/abs/1409.3215",
      core: ["4-layer LSTM encoder and decoder", "Reversing source sentences", "Beam search decoding", "BLEU 34.8 on WMT'14 En→Fr"],
      helped: "Established the encoder-decoder paradigm used for translation, summarisation, speech and later T5." },
    { title: "Neural Machine Translation by Jointly Learning to Align and Translate", authors: "D. Bahdanau, K. Cho, Y. Bengio", venue: "ICLR 2015", year: 2014, url: "https://arxiv.org/abs/1409.0473",
      core: ["Bidirectional RNN encoder", "Additive attention with learned alignment model", "Alignment visualisations", "Robustness to long sentences"],
      helped: "Introduced attention to NLP; direct ancestor of the Transformer." },
    { title: "Effective Approaches to Attention-based Neural Machine Translation", authors: "M.-T. Luong, H. Pham, C. Manning", venue: "EMNLP", year: 2015, url: "https://arxiv.org/abs/1508.04025",
      core: ["Global vs local attention", "Dot, general and concat scoring functions", "Input feeding"],
      helped: "Showed simple dot-product attention works, paving the way for scaled dot-product attention." },
  ],
  diagrams: [
    { svg: D.flow([[{ t: "h₁ 'the'" }, { t: "h₂ 'black'" }, { t: "h₃ 'cat'" }], { t: "scores eₜᵢ", s: "match sₜ₋₁ with each hᵢ", c: "acc" }, { t: "softmax → αₜᵢ", s: "weights sum to 1", c: "hi" }, { t: "cₜ = Σ αᵢhᵢ", s: "context vector" }, { t: "decoder → 'chat'", c: "alt" }], { bw: 132 }), caption: "Bahdanau attention: for each output word, score every encoder state, softmax, take the weighted sum." },
  ],
  code: [
    { title: "Additive and dot-product attention", intro: "Implement both scoring functions and print the attention weights. Notice the output is just a weighted average of the encoder states.",
      py: R`
import numpy as np
def softmax(z):
    z = z - z.max()                     # numerical stability
    e = np.exp(z); return e / e.sum()

rng = np.random.default_rng(0)
T, d = 4, 8
H = rng.normal(size=(T, d))             # encoder states h_1..h_T
s = rng.normal(size=d)                  # decoder state s_{t-1}

# Additive (Bahdanau)
W, U, v = rng.normal(size=(d, d)), rng.normal(size=(d, d)), rng.normal(size=d)
e_add = np.array([v @ np.tanh(W @ s + U @ h) for h in H])
# Dot-product (Luong), scaled as in Transformers
e_dot = H @ s / np.sqrt(d)

for name, e in [("additive", e_add), ("dot", e_dot)]:
    alpha = softmax(e)
    context = alpha @ H                 # weighted sum of encoder states
    print(name, np.round(alpha, 3), "context norm", round(np.linalg.norm(context), 3))
`,
      rs: R`
fn softmax(z: &[f32]) -> Vec<f32> {
    let m = z.iter().cloned().fold(f32::NEG_INFINITY, f32::max);
    let e: Vec<f32> = z.iter().map(|x| (x - m).exp()).collect();
    let s: f32 = e.iter().sum();
    e.into_iter().map(|x| x / s).collect()
}

fn dot(a: &[f32], b: &[f32]) -> f32 { a.iter().zip(b).map(|(x, y)| x * y).sum() }

fn main() {
    let h = vec![vec![1.0, 0.0, 0.5], vec![0.0, 1.0, 0.2], vec![0.9, 0.1, 0.4]];
    let s = vec![1.0, 0.0, 0.6];
    let d = s.len() as f32;
    let scores: Vec<f32> = h.iter().map(|hi| dot(&s, hi) / d.sqrt()).collect();
    let alpha = softmax(&scores);
    let context: Vec<f32> = (0..s.len()).map(|j| h.iter().zip(&alpha).map(|(hi, a)| a * hi[j]).sum()).collect();
    println!("alpha = {:?}\ncontext = {:?}", alpha, context);
}
` },
    { title: "Beam search decoding", intro: "Greedy decoding picks the single best next token; beam search keeps the k best partial sequences. Still used in translation and speech; LLM chat mostly uses sampling instead.",
      py: R`
import math
def beam_search(step_fn, start, k=3, max_len=10, eos="</s>"):
    beams = [(0.0, [start])]                       # (log-prob, tokens)
    for _ in range(max_len):
        candidates = []
        for logp, seq in beams:
            if seq[-1] == eos:
                candidates.append((logp, seq)); continue
            for tok, p in step_fn(seq).items():    # next-token distribution
                candidates.append((logp + math.log(p), seq + [tok]))
        beams = sorted(candidates, key=lambda c: c[0], reverse=True)[:k]
        if all(s[-1] == eos for _, s in beams): break
    return beams[0][1]
`,
      rs: R`
fn beam_search<F: Fn(&[String]) -> Vec<(String, f64)>>(step: F, start: &str, k: usize, max_len: usize) -> Vec<String> {
    let mut beams: Vec<(f64, Vec<String>)> = vec![(0.0, vec![start.to_string()])];
    for _ in 0..max_len {
        let mut cand = vec![];
        for (lp, seq) in &beams {
            if seq.last().map(|s| s == "</s>").unwrap_or(false) { cand.push((*lp, seq.clone())); continue; }
            for (tok, p) in step(seq) {
                let mut s = seq.clone(); s.push(tok);
                cand.push((lp + p.ln(), s));
            }
        }
        cand.sort_by(|a, b| b.0.partial_cmp(&a.0).unwrap());
        cand.truncate(k);
        beams = cand;
    }
    beams.remove(0).1
}
` },
  ],
  syntax: [
    ["Generic function", "def f(step_fn): …", "fn f<F: Fn(&[String]) -> Vec<(String, f64)>>(step: F)", "Rust generics with trait bounds; closures implement <code>Fn</code>."],
    ["fold / reduce", "max(xs)", "xs.iter().cloned().fold(f32::NEG_INFINITY, f32::max)", ""],
  ],
  scenario: R`<div class="who">Scenario · support-ticket summariser, 2015 vs 2026</div>
<p>In 2015 you would train a seq2seq model with attention on (ticket, summary) pairs, needing ~100K examples and still getting generic summaries. In 2026 you prompt an LLM. But the attention mechanism you just implemented is exactly what lets that LLM, when writing the summary word "refund", look back at the sentence in the ticket that mentions money. Inspecting attention patterns is also a debugging tool for interpretability.</p>`,
  why: [
    ["Why does a fixed-size 'thought vector' hurt long sentences?", "<p>Information capacity is fixed while input length grows; early words get overwritten by later ones in the recurrent state. Attention lets the decoder access every encoder state directly.</p>"],
    ["Why use softmax to produce attention weights?", "<p>It turns arbitrary scores into positive weights summing to 1 (a probability distribution), is differentiable, and with sharp scores approximates a hard 'pick one' lookup while still passing gradients to all positions.</p>"],
    ["Why divide dot-product scores by √d?", "<p>If query and key entries have unit variance, their dot product has variance d. Large scores push softmax into saturated regions where gradients vanish. Dividing by √d keeps variance ~1.</p>"],
    ["Why is teacher forcing used in training, and what problem does it cause?", "<p>It makes training stable and parallelisable (all target positions computed at once). But at inference the model consumes its own predictions and may see situations never seen in training ('exposure bias'), causing errors to compound.</p>"],
  ],
  side: [
    { t: "BLEU, ROUGE and modern MT evaluation", d: "N-gram overlap metrics (BLEU 2002) correlate weakly with human judgement; COMET and LLM-as-judge are used now." },
    { t: "Speech: from HMMs to Whisper", d: "HMM-GMM → DNN-HMM (2012) → CTC/attention end-to-end → Whisper (2022, encoder-decoder Transformer trained on 680K hours)." },
  ],
});

ATLAS.add({
  id: "gans-vaes", era: "deep", year: 2014, order: 2,
  title: "Generative models: VAEs and GANs",
  short: "Kingma and Welling's variational autoencoder and Goodfellow's generative adversarial networks teach neural networks to create new images.",
  tags: ["generative", "GAN", "VAE"],
  summary: "Classifiers map images to labels; generative models learn the data distribution so they can sample new data. The VAE (2013) learned a smooth latent space with a principled probabilistic loss. The GAN (2014) pitted a generator against a discriminator in a game, producing much sharper images; by 2019 StyleGAN made photorealistic faces of people who do not exist. Diffusion models overtook GANs after 2021, but the VAE survives inside every latent diffusion model, and adversarial ideas live on in robustness and distillation.",
  learn: R`
<h2>Autoencoders and the VAE</h2>
<p>An autoencoder compresses x into a small code z and reconstructs x̂. A plain autoencoder's latent space is irregular, so random z decode to garbage. The <b>variational autoencoder</b> makes the encoder output a distribution <code>q(z|x) = N(μ, σ²)</code> and adds a KL penalty pulling it toward N(0, I). Loss (the negative ELBO): <code>reconstruction error + KL(q(z|x) ‖ N(0, I))</code>.</p>
<p>The <b>reparameterisation trick</b> makes sampling differentiable: <code>z = μ + σ ⊙ ε, ε ~ N(0, I)</code>. Gradients flow through μ and σ, while the randomness sits in ε. This trick is used everywhere randomness must be trained through.</p>
<h2>GANs: a two-player game</h2>
<p>The generator G maps noise z to a fake image; the discriminator D outputs the probability that an image is real. They play a minimax game: <code>min_G max_D E[log D(x)] + E[log(1 − D(G(z)))]</code>. At the theoretical equilibrium G reproduces the data distribution and D outputs ½ everywhere. In practice G is trained with the "non-saturating" loss <code>−log D(G(z))</code> for stronger gradients early on.</p>
<h2>The GAN family tree</h2>
<ul><li>DCGAN (2015): convolutional architecture guidelines that made GANs train.</li>
<li>Conditional GAN, Pix2Pix (2016), CycleGAN (2017): image-to-image translation (sketch→photo, horse→zebra) without paired data.</li>
<li>WGAN (2017): Wasserstein distance for more stable training.</li>
<li>ProGAN (2017), BigGAN (2018), StyleGAN 1–3 (2018–21): photorealistic high-resolution faces and style control.</li></ul>
<h2>Known problems</h2>
<ul><li><b>Mode collapse</b>: G produces only a few kinds of output that fool D.</li>
<li><b>Training instability</b>: the game may oscillate instead of converging.</li>
<li><b>No likelihood</b>: hard to evaluate (metrics like FID were invented).</li></ul>
<p>These problems are why <b>diffusion models</b> (see the 2020–22 milestone) took over: stable training with a simple regression loss and better coverage of the data distribution.</p>`,
  breakthroughs: [
    "<b>Adversarial training.</b> Learning a loss function (the discriminator) instead of hand-writing one produced the first photorealistic neural image generation.",
    "<b>Reparameterisation trick and latent spaces.</b> The VAE's smooth, sampleable latent space is reused inside Stable Diffusion, which runs diffusion in a VAE's latent space.",
  ],
  papers: [
    { title: "Auto-Encoding Variational Bayes", authors: "D. P. Kingma, M. Welling", venue: "ICLR", year: 2013, url: "https://arxiv.org/abs/1312.6114",
      core: ["Evidence lower bound (ELBO)", "Reparameterisation trick", "Amortised inference with an encoder network"],
      helped: "Made deep latent-variable models trainable with SGD." },
    { title: "Generative Adversarial Nets", authors: "I. Goodfellow, J. Pouget-Abadie, M. Mirza, et al.", venue: "NeurIPS", year: 2014, url: "https://arxiv.org/abs/1406.2661",
      core: ["Minimax game between generator and discriminator", "Proof that the optimum recovers the data distribution", "Non-saturating generator loss"],
      helped: "Started the era of realistic neural image synthesis and deepfakes." },
    { title: "A Style-Based Generator Architecture for GANs (StyleGAN)", authors: "T. Karras, S. Laine, T. Aila", venue: "CVPR", year: 2019, url: "https://arxiv.org/abs/1812.04948",
      core: ["Mapping network to an intermediate latent W", "Adaptive instance normalisation for style injection", "Stochastic noise for fine detail"],
      helped: "Peak of GAN image quality; 'this person does not exist'." },
  ],
  diagrams: [
    { svg: D.flow([{ t: "noise z", s: "N(0, I)" }, { t: "Generator G", c: "acc" }, { t: "fake image" }, { t: "Discriminator D", s: "real or fake?", c: "hi" }, [{ t: "real images", c: "alt" }]], {}), caption: "GAN: G tries to fool D; D tries to tell real from fake. Both improve together." },
    { svg: D.flow([{ t: "x" }, { t: "Encoder", c: "acc" }, { t: "μ, σ" }, { t: "z = μ + σ·ε", s: "reparameterise", c: "hi" }, { t: "Decoder", c: "acc" }, { t: "x̂" }]), caption: "VAE: encode to a distribution, sample with the reparameterisation trick, decode. Loss = reconstruction + KL." },
  ],
  code: [
    { title: "A minimal GAN on 2-D data", intro: "Learn a ring-shaped distribution. Small enough to watch mode collapse happen if you reduce the discriminator's capacity.",
      py: R`
import torch, torch.nn as nn, math
def real_batch(n):                                   # points on a ring
    a = torch.rand(n) * 2 * math.pi
    return torch.stack([a.cos(), a.sin()], 1) + 0.05 * torch.randn(n, 2)

G = nn.Sequential(nn.Linear(8, 64), nn.ReLU(), nn.Linear(64, 64), nn.ReLU(), nn.Linear(64, 2))
D = nn.Sequential(nn.Linear(2, 64), nn.LeakyReLU(0.2), nn.Linear(64, 64), nn.LeakyReLU(0.2), nn.Linear(64, 1))
oG, oD = torch.optim.Adam(G.parameters(), 2e-4, betas=(0.5, 0.999)), torch.optim.Adam(D.parameters(), 2e-4, betas=(0.5, 0.999))
bce = nn.BCEWithLogitsLoss()
for step in range(5000):
    x, z = real_batch(256), torch.randn(256, 8)
    fake = G(z)
    # 1) discriminator: real -> 1, fake -> 0
    lD = bce(D(x), torch.ones(256, 1)) + bce(D(fake.detach()), torch.zeros(256, 1))
    oD.zero_grad(); lD.backward(); oD.step()
    # 2) generator: make D say 1 on fakes (non-saturating loss)
    lG = bce(D(fake), torch.ones(256, 1))
    oG.zero_grad(); lG.backward(); oG.step()
    if step % 1000 == 0: print(step, lD.item(), lG.item())
`,
      rs: R`
// The VAE reparameterisation trick and KL term, in plain Rust.
// KL(N(mu, sigma^2) || N(0,1)) = 0.5 * sum(mu^2 + sigma^2 - ln(sigma^2) - 1)
fn kl_term(mu: &[f32], logvar: &[f32]) -> f32 {
    mu.iter().zip(logvar).map(|(m, lv)| 0.5 * (m * m + lv.exp() - lv - 1.0)).sum()
}

fn reparameterise(mu: &[f32], logvar: &[f32], eps: &[f32]) -> Vec<f32> {
    mu.iter().zip(logvar).zip(eps).map(|((m, lv), e)| m + (0.5 * lv).exp() * e).collect()
}

fn main() {
    let mu = [0.5, -0.2];
    let logvar = [-1.0, 0.3];
    let eps = [0.1, -1.2];                 // would come from a N(0,1) RNG
    println!("z = {:?}", reparameterise(&mu, &logvar, &eps));
    println!("KL = {:.4}", kl_term(&mu, &logvar));
}
` },
  ],
  scenario: R`<div class="who">Scenario · synthetic data for a privacy-sensitive bank</div>
<p>The data-science team cannot share real transaction data with an external vendor. You train a generative model (CTGAN, a tabular GAN, or a diffusion model for tables) to produce synthetic transactions with similar statistics, then test that no real record is memorised (membership-inference checks). In 2026, LLM-generated synthetic data is also central to training models themselves (instruction data, reasoning traces); the same quality and privacy questions apply.</p>`,
  why: [
    ["Why are GAN images sharper than VAE images?", "<p>VAEs with pixel-wise Gaussian likelihood average over plausible outputs, producing blur. GANs are trained to fool a discriminator that easily spots blur, so they produce sharp (but less diverse) samples.</p>"],
    ["Why is the reparameterisation trick necessary?", "<p>You cannot backpropagate through a random sampling operation. Expressing the sample as a deterministic function of parameters plus independent noise makes the path from loss to μ and σ differentiable.</p>"],
    ["Why did diffusion models replace GANs for image generation?", "<p>They train with a stable regression objective, do not suffer mode collapse, scale smoothly with compute and support text conditioning well. GANs remain useful where single-step speed matters, and adversarial losses are used to distil diffusion models into few-step generators.</p>"],
  ],
  side: [
    { t: "Deepfakes and provenance", d: "Generative models enable fraud; watermarking (SynthID), C2PA content credentials and detection are part of responsible deployment." },
    { t: "Evaluation of generative models", d: "Inception Score, FID, precision/recall for distributions, and human preference studies." },
  ],
});

ATLAS.add({
  id: "deep-rl", era: "deep", year: 2016, date: "2013 · 2016 · 2017", major: true,
  title: "Deep reinforcement learning: DQN and AlphaGo",
  short: "DeepMind's DQN learns Atari games from pixels; AlphaGo beats Lee Sedol at Go by combining policy and value networks with tree search.",
  tags: ["reinforcement learning", "AlphaGo", "MCTS"],
  summary: "Supervised learning needs labels; reinforcement learning (RL) learns from rewards by trial and error. DeepMind combined RL with deep networks: DQN (2013/2015) played 49 Atari games at human level from raw pixels. AlphaGo (2016) beat world champion Lee Sedol 4–1, a decade earlier than experts predicted. AlphaZero (2017) learned chess, shogi and Go from self-play alone. <mark>RL is central to 2026 AI: RLHF aligns chat models, and RL with verifiable rewards creates reasoning models like o1 and DeepSeek-R1.</mark>",
  learn: R`
<h2>The RL framework</h2>
<p>An <b>agent</b> observes state sₜ, takes action aₜ, receives reward rₜ and the next state sₜ₊₁ from the <b>environment</b>. Goal: a <b>policy</b> π(a|s) maximising expected return <code>Σ γᵗ rₜ</code> (γ < 1 discounts the future). Two families:</p>
<ul><li><b>Value-based</b>: learn Q(s, a), the expected return of taking a in s then acting well. Act greedily w.r.t. Q.</li>
<li><b>Policy-based</b>: directly adjust π's parameters by the <b>policy gradient</b> <code>∇J = E[∇log π(a|s) · Â]</code>, where Â (advantage) says how much better the action was than average. REINFORCE (1992), actor-critic, PPO (2017) and GRPO (2024, DeepSeek) are policy-gradient methods.</li></ul>
<h2>Q-learning and DQN</h2>
<p>Bellman update: <code>Q(s,a) ← Q(s,a) + α [r + γ maxₐ' Q(s',a') − Q(s,a)]</code>. DQN approximates Q with a CNN over game frames and adds two stabilisers: an <b>experience replay buffer</b> (sample old transitions randomly to break correlations) and a <b>target network</b> (a slowly updated copy for computing targets).</p>
<h2>AlphaGo</h2>
<p>Go has ~10¹⁷⁰ positions; brute-force search is hopeless. AlphaGo used:</p>
<ol><li>A <b>policy network</b> trained on 30M human expert moves (supervised), then improved by self-play RL.</li>
<li>A <b>value network</b> predicting the winner from a position.</li>
<li><b>Monte Carlo Tree Search</b> guided by both: the policy narrows which moves to explore, the value network evaluates leaves instead of playing to the end.</li></ol>
<p>Move 37 in game 2, a move a human would play with probability ~1/10,000, showed creativity beyond imitation. AlphaZero removed the human data entirely. MuZero (2019) learned the rules too.</p>
<h2>Why this matters for LLM engineers</h2>
<table><thead><tr><th>Game RL concept</th><th>LLM equivalent</th></tr></thead><tbody>
<tr><td>Policy π(a|s)</td><td>The LLM: state = text so far, action = next token (or whole response)</td></tr>
<tr><td>Reward</td><td>Human preference reward model (RLHF) or verifier: unit tests pass, maths answer correct (RLVR)</td></tr>
<tr><td>Self-play</td><td>Models generating their own training problems and solutions</td></tr>
<tr><td>Value network + search</td><td>Process reward models, best-of-N, tree search over reasoning</td></tr>
<tr><td>Reward hacking</td><td>Models exploiting the reward model or tests instead of solving the task</td></tr>
</tbody></table>`,
  breakthroughs: [
    "<b>Learning control from pixels.</b> DQN showed a single algorithm and architecture could master dozens of different tasks.",
    "<b>Learned intuition + search.</b> AlphaGo's policy/value networks guiding MCTS is the blueprint for combining neural nets with planning, revived for LLM reasoning.",
  ],
  papers: [
    { title: "Human-level control through deep reinforcement learning (DQN)", authors: "V. Mnih, K. Kavukcuoglu, D. Silver, et al.", venue: "Nature 518", year: 2015, url: "https://www.nature.com/articles/nature14236",
      core: ["Deep Q-network from raw pixels", "Experience replay", "Target network", "49 Atari games with one architecture"],
      helped: "Launched deep RL as a field. (Preprint 2013: arXiv 1312.5602.)" },
    { title: "Mastering the game of Go with deep neural networks and tree search", authors: "D. Silver, A. Huang, C. Maddison, et al.", venue: "Nature 529", year: 2016, url: "https://www.nature.com/articles/nature16961",
      core: ["Supervised policy network from expert games", "RL policy improvement via self-play", "Value network", "Asynchronous MCTS combining both"],
      helped: "A landmark public demonstration of AI capability; inspired massive investment, especially in China after the 2017 match with Ke Jie." },
    { title: "Mastering Chess and Shogi by Self-Play with a General Reinforcement Learning Algorithm (AlphaZero)", authors: "D. Silver, T. Hubert, J. Schrittwieser, et al.", venue: "arXiv / Science 2018", year: 2017, url: "https://arxiv.org/abs/1712.01815",
      core: ["Tabula rasa self-play", "Single network for policy and value", "Same algorithm for three games"],
      helped: "Showed RL with self-generated data can exceed human knowledge, the inspiration for 'RL scaling' in LLMs." },
    { title: "Proximal Policy Optimization Algorithms (PPO)", authors: "J. Schulman, F. Wolski, P. Dhariwal, A. Radford, O. Klimov", venue: "arXiv", year: 2017, url: "https://arxiv.org/abs/1707.06347",
      core: ["Clipped surrogate objective", "Multiple epochs of minibatch updates per batch", "Simple and stable"],
      helped: "Became the RL algorithm of RLHF (InstructGPT, ChatGPT)." },
  ],
  diagrams: [
    { svg: D.cycle([{ t: "Agent / policy π", c: "acc" }, { t: "action aₜ" }, { t: "Environment", c: "alt" }, { t: "state sₜ₊₁, reward rₜ", c: "hi" }], "maximise Σγᵗrₜ"), caption: "The reinforcement-learning loop. For an LLM: the agent is the model, actions are tokens or tool calls, the environment is a user, a code sandbox or a verifier." },
    { svg: D.flow([{ t: "Board position" }, [{ t: "Policy net", s: "which moves look good", c: "acc" }, { t: "Value net", s: "who is winning", c: "vio" }], { t: "MCTS", s: "select · expand · evaluate · backup", c: "hi" }, { t: "Best move", c: "alt" }]), caption: "AlphaGo: networks provide intuition; tree search provides look-ahead." },
  ],
  code: [
    { title: "Tabular Q-learning on a grid world", intro: "Understand the Bellman update with no neural network. Then replace the table with a network and you have DQN.",
      py: R`
import numpy as np
# 4x4 grid, start (0,0), goal (3,3) reward +1, each step -0.01
N, A = 16, 4
moves = [(-1, 0), (1, 0), (0, -1), (0, 1)]
def step(s, a):
    r, c = divmod(s, 4); dr, dc = moves[a]
    r, c = min(max(r + dr, 0), 3), min(max(c + dc, 0), 3)
    s2 = r * 4 + c
    return s2, (1.0 if s2 == 15 else -0.01), s2 == 15

Q = np.zeros((N, A)); alpha, gamma, eps = 0.5, 0.95, 0.2
rng = np.random.default_rng(0)
for episode in range(2000):
    s, done = 0, False
    while not done:
        a = rng.integers(A) if rng.random() < eps else Q[s].argmax()   # epsilon-greedy
        s2, r, done = step(s, a)
        target = r + (0 if done else gamma * Q[s2].max())
        Q[s, a] += alpha * (target - Q[s, a])                          # Bellman update
        s = s2
print(np.array(["^v<>"[a] for a in Q.argmax(1)]).reshape(4, 4))       # learned policy
`,
      rs: R`
// Same Q-learning in Rust with a tiny xorshift RNG (no crates).
struct Rng(u64);
impl Rng {
    fn next(&mut self) -> f64 { self.0 ^= self.0 << 13; self.0 ^= self.0 >> 7; self.0 ^= self.0 << 17; (self.0 % 10_000) as f64 / 10_000.0 }
}

fn step(s: usize, a: usize) -> (usize, f64, bool) {
    let (r, c) = ((s / 4) as i32, (s % 4) as i32);
    let (dr, dc) = [(-1, 0), (1, 0), (0, -1), (0, 1)][a];
    let (r, c) = ((r + dr).clamp(0, 3), (c + dc).clamp(0, 3));
    let s2 = (r * 4 + c) as usize;
    (s2, if s2 == 15 { 1.0 } else { -0.01 }, s2 == 15)
}

fn main() {
    let mut q = [[0.0f64; 4]; 16];
    let (alpha, gamma, eps) = (0.5, 0.95, 0.2);
    let mut rng = Rng(42);
    for _ in 0..2000 {
        let (mut s, mut done) = (0usize, false);
        while !done {
            let a = if rng.next() < eps { (rng.next() * 4.0) as usize % 4 }
                    else { (0..4).max_by(|&i, &j| q[s][i].partial_cmp(&q[s][j]).unwrap()).unwrap() };
            let (s2, r, d) = step(s, a);
            let best_next = q[s2].iter().cloned().fold(f64::MIN, f64::max);
            let target = r + if d { 0.0 } else { gamma * best_next };
            q[s][a] += alpha * (target - q[s][a]);
            s = s2; done = d;
        }
    }
    for row in 0..4 {
        let line: String = (0..4).map(|c| {
            let s = row * 4 + c;
            let a = (0..4).max_by(|&i, &j| q[s][i].partial_cmp(&q[s][j]).unwrap()).unwrap();
            ['^', 'v', '<', '>'][a]
        }).collect();
        println!("{line}");
    }
}
` },
    { title: "REINFORCE: the policy gradient that powers RLHF and GRPO", intro: "The core of all LLM RL fits in a few lines: raise the log-probability of actions in proportion to their advantage.",
      py: R`
import torch
def reinforce_loss(logprobs, rewards):
    """logprobs: log pi(a|s) for sampled actions (B,), rewards: (B,)"""
    advantages = rewards - rewards.mean()          # baseline reduces variance
    return -(logprobs * advantages.detach()).mean()
# In GRPO (DeepSeek, 2024) the baseline is the mean reward of a GROUP of answers
# sampled for the same prompt, normalised by their std: A_i = (r_i - mean) / std.
`,
      rs: R`
fn group_advantages(rewards: &[f64]) -> Vec<f64> {
    let n = rewards.len() as f64;
    let mean = rewards.iter().sum::<f64>() / n;
    let std = (rewards.iter().map(|r| (r - mean).powi(2)).sum::<f64>() / n).sqrt() + 1e-6;
    rewards.iter().map(|r| (r - mean) / std).collect()
}
fn main() { println!("{:?}", group_advantages(&[1.0, 0.0, 0.0, 1.0, 1.0])); }
` },
  ],
  syntax: [
    ["divmod", "r, c = divmod(s, 4)", "let (r, c) = (s / 4, s % 4);", ""],
    ["clamp", "min(max(x, 0), 3)", "x.clamp(0, 3)", ""],
    ["argmax", "Q[s].argmax()", "(0..4).max_by(|&i,&j| q[s][i].partial_cmp(&q[s][j]).unwrap())", "ndarray-stats offers <code>argmax()</code>."],
  ],
  scenario: R`<div class="who">Scenario · training a coding agent with RL (2026)</div>
<p>Your company wants a model that fixes bugs in its own codebase. You collect 5,000 historical bug-fix tasks, each with failing tests. The policy (an open model like Qwen or GLM) proposes patches inside a sandbox; reward = tests pass (+1) minus penalties for edits to test files (to block reward hacking). You use GRPO: sample 8 patches per task, compute group-normalised advantages, update. This is the same loop as Q-learning on a grid, scaled to a language-model policy and a real environment.</p>`,
  why: [
    ["Why does DQN need experience replay?", "<p>Consecutive frames are highly correlated, which violates SGD's assumption of independent samples and causes unstable, forgetful learning. Replaying random past transitions decorrelates updates and reuses data.</p>"],
    ["Why subtract a baseline (or use the advantage) in policy gradients?", "<p>Raw returns have high variance; if all rewards are positive, every action gets reinforced. Subtracting the average leaves the gradient unbiased but reduces variance, so only better-than-average actions are pushed up.</p>"],
    ["Why was Go much harder than chess for AI?", "<p>Go's branching factor (~250 vs ~35) and game length make tree search explode, and position evaluation is hard to hand-code. Learned policy and value networks solved both: prune the branching and evaluate positions.</p>"],
    ["Why is reward hacking a central risk in RL-trained LLMs?", "<p>The policy optimises exactly the reward, not your intent. If tests can be special-cased, or a reward model likes long confident answers, the model learns that. Mitigations: robust verifiers, KL penalties to a reference model, held-out evaluation, and monitoring chains of thought.</p>"],
  ],
  side: [
    { t: "Markov decision processes", d: "States, actions, transitions, rewards, discount. Read Sutton & Barto's 'Reinforcement Learning: An Introduction' (free online)." },
    { t: "AlphaFold (2020–21)", d: "Not RL, but DeepMind's other landmark: protein structure prediction at near-experimental accuracy; 2024 Nobel Prize in Chemistry (Hassabis, Jumper with Baker)." },
    { t: "Robotics and sim-to-real", d: "RL in simulation (Isaac, MuJoCo), domain randomisation, and 2024–26 vision-language-action models (RT-2, π0, Gemini Robotics)." },
  ],
});

ATLAS.add({
  id: "resnet", era: "deep", year: 2015, major: true,
  title: "ResNet and the modern training toolkit (BatchNorm, Adam)",
  short: "Residual connections let networks go 152+ layers deep; batch normalisation and the Adam optimizer make deep training fast and reliable.",
  tags: ["ResNet", "normalisation", "Adam", "optimisation"],
  summary: "Adding more layers to a plain network eventually made training error <i>worse</i>, not just test error: deep plain nets were hard to optimise. Kaiming He and colleagues at Microsoft Research Asia (Beijing) let each block learn a residual <code>F(x)</code> added to its input: <code>y = x + F(x)</code>. 152-layer ResNets won ImageNet 2015 at 3.57% error. In the same year BatchNorm and Adam became standard. <mark>Every Transformer layer today is a residual block with normalisation, trained with an Adam-family optimizer.</mark>",
  learn: R`
<h2>The degradation problem</h2>
<p>A 56-layer plain CNN had higher <i>training</i> error than a 20-layer one. That is not overfitting; it is optimisation failure. In principle the deeper net could copy the shallow one and set extra layers to identity, but SGD could not find that solution.</p>
<h2>Residual learning</h2>
<p>Make identity the default: <code>y = x + F(x, W)</code>. If the extra layer is not useful, the block learns F ≈ 0. Gradients flow through the "+ x" shortcut unchanged: <code>∂y/∂x = I + ∂F/∂x</code>, so the identity term guarantees a gradient highway (the LSTM cell-state idea again). ResNets trained to 152 layers on ImageNet, and 1,000+ layers on CIFAR.</p>
<h2>Batch normalisation (2015)</h2>
<p>Normalise each feature over the mini-batch to zero mean, unit variance, then apply a learned scale γ and shift β: <code>BN(x) = γ (x − μ_B)/√(σ²_B + ε) + β</code>. Allowed 10× higher learning rates and faster convergence. Downside: depends on batch statistics, which is awkward for sequences and small batches.</p>
<h2>LayerNorm and RMSNorm</h2>
<p>LayerNorm (2016) normalises across features of a single example instead, so it works for any batch size and sequence length; Transformers use it. RMSNorm (2019) drops the mean subtraction (just divides by root-mean-square) and is cheaper; Llama, Qwen, DeepSeek, Kimi and GLM use RMSNorm. Placement matters: the original Transformer used <b>post-norm</b>; modern LLMs use <b>pre-norm</b> (<code>x + F(Norm(x))</code>) because it trains more stably at depth.</p>
<h2>Adam and AdamW</h2>
<p>Adam (Kingma &amp; Ba, 2014) keeps exponential moving averages of the gradient (m, momentum) and squared gradient (v), and updates <code>w ← w − η · m̂ / (√v̂ + ε)</code>: each parameter gets its own adaptive step size. <b>AdamW</b> (Loshchilov &amp; Hutter, 2017) decouples weight decay from the adaptive update; it is the default optimizer for LLM pre-training. Its cost: two extra floats per parameter (memory!). Newer optimizers include Lion (2023) and <b>Muon</b> (2024), which orthogonalises updates for matrix parameters and was scaled by Moonshot for Kimi K2 (2025).</p>
<h2>Learning-rate schedules</h2>
<p>Large models use <b>warm-up</b> (ramp LR from 0 over the first ~1–2K steps, because Adam's early variance estimates are noisy) then <b>cosine decay</b> or <b>warmup-stable-decay (WSD)</b>, which keeps the LR constant and decays only at the end, allowing checkpoints to be continued.</p>`,
  breakthroughs: [
    "<b>Residual connections.</b> The single most reused architectural idea in deep learning: ResNets, Transformers, diffusion U-Nets, every LLM.",
    "<b>Normalisation + adaptive optimizers.</b> BatchNorm/LayerNorm/RMSNorm and Adam/AdamW turned training deep networks from an art into a routine.",
  ],
  papers: [
    { title: "Deep Residual Learning for Image Recognition", authors: "K. He, X. Zhang, S. Ren, J. Sun", venue: "CVPR 2016", year: 2015, url: "https://arxiv.org/abs/1512.03385",
      core: ["Degradation problem in deep plain nets", "Residual blocks with identity shortcuts", "Bottleneck blocks (1×1–3×3–1×1)", "ResNet-50/101/152; ILSVRC & COCO wins"],
      helped: "One of the most cited papers in science; residual connections are in every modern architecture." },
    { title: "Batch Normalization: Accelerating Deep Network Training by Reducing Internal Covariate Shift", authors: "S. Ioffe, C. Szegedy", venue: "ICML", year: 2015, url: "https://arxiv.org/abs/1502.03167",
      core: ["Per-feature normalisation over the mini-batch", "Learned scale and shift", "Higher learning rates, less sensitivity to init"],
      helped: "Made very deep CNNs train quickly; led to LayerNorm, GroupNorm and RMSNorm." },
    { title: "Adam: A Method for Stochastic Optimization", authors: "D. P. Kingma, J. Ba", venue: "ICLR 2015", year: 2014, url: "https://arxiv.org/abs/1412.6980",
      core: ["First and second moment estimates", "Bias correction", "Per-parameter adaptive learning rates"],
      helped: "The default optimizer of deep learning." },
    { title: "Decoupled Weight Decay Regularization (AdamW)", authors: "I. Loshchilov, F. Hutter", venue: "ICLR 2019", year: 2017, url: "https://arxiv.org/abs/1711.05101",
      core: ["L2 regularisation ≠ weight decay for adaptive optimizers", "Decoupled decay term"],
      helped: "AdamW is the standard for Transformer training." },
    { title: "Layer Normalization", authors: "J. L. Ba, J. R. Kiros, G. E. Hinton", venue: "arXiv", year: 2016, url: "https://arxiv.org/abs/1607.06450",
      core: ["Normalise across features of each example", "Works for RNNs and any batch size"],
      helped: "Used in every Transformer." },
  ],
  diagrams: [
    { svg: D.stack([{ t: "x" }, { t: "Norm (pre-norm)", c: "vio" }, { t: "Layer F", s: "conv / attention / MLP", c: "acc" }, { t: "x + F(Norm(x))", c: "hi" }], { residual: [[0, 3]], label: "residual block" }), caption: "Pre-norm residual block, the unit repeated 60–100+ times in a 2026 LLM. The dashed path is the identity shortcut that carries gradients." },
  ],
  code: [
    { title: "A residual MLP block and the Adam update by hand", intro: "Implement Adam from its equations and compare with <code>torch.optim.AdamW</code>. Then build the pre-norm residual block used in every LLM.",
      py: R`
import torch, torch.nn as nn

class RMSNorm(nn.Module):
    def __init__(self, d, eps=1e-6):
        super().__init__(); self.g = nn.Parameter(torch.ones(d)); self.eps = eps
    def forward(self, x):
        return self.g * x * torch.rsqrt(x.pow(2).mean(-1, keepdim=True) + self.eps)

class ResidualMLP(nn.Module):
    def __init__(self, d, hidden):
        super().__init__()
        self.norm = RMSNorm(d)
        self.ff = nn.Sequential(nn.Linear(d, hidden), nn.GELU(), nn.Linear(hidden, d))
    def forward(self, x):
        return x + self.ff(self.norm(x))        # pre-norm residual

def adam_step(p, g, m, v, t, lr=1e-3, b1=0.9, b2=0.999, eps=1e-8, wd=0.01):
    m.mul_(b1).add_((1 - b1) * g)               # momentum
    v.mul_(b2).add_((1 - b2) * g * g)           # squared-gradient average
    m_hat, v_hat = m / (1 - b1 ** t), v / (1 - b2 ** t)   # bias correction
    p.mul_(1 - lr * wd)                         # decoupled weight decay (AdamW)
    p.sub_(lr * m_hat / (v_hat.sqrt() + eps))

x = torch.randn(4, 64)
deep = nn.Sequential(*[ResidualMLP(64, 256) for _ in range(50)])   # 50 blocks, still trains
print(deep(x).std())   # stays O(1) thanks to residual + norm
`,
      rs: R`
/// AdamW update for a flat parameter vector.
struct AdamW { m: Vec<f32>, v: Vec<f32>, t: i32, lr: f32, b1: f32, b2: f32, eps: f32, wd: f32 }

impl AdamW {
    fn new(n: usize, lr: f32) -> Self {
        AdamW { m: vec![0.0; n], v: vec![0.0; n], t: 0, lr, b1: 0.9, b2: 0.999, eps: 1e-8, wd: 0.01 }
    }
    fn step(&mut self, params: &mut [f32], grads: &[f32]) {
        self.t += 1;
        let (bc1, bc2) = (1.0 - self.b1.powi(self.t), 1.0 - self.b2.powi(self.t));
        for i in 0..params.len() {
            let g = grads[i];
            self.m[i] = self.b1 * self.m[i] + (1.0 - self.b1) * g;
            self.v[i] = self.b2 * self.v[i] + (1.0 - self.b2) * g * g;
            let (mh, vh) = (self.m[i] / bc1, self.v[i] / bc2);
            params[i] *= 1.0 - self.lr * self.wd;
            params[i] -= self.lr * mh / (vh.sqrt() + self.eps);
        }
    }
}

fn rms_norm(x: &mut [f32], gain: &[f32]) {
    let rms = (x.iter().map(|v| v * v).sum::<f32>() / x.len() as f32 + 1e-6).sqrt();
    for (xi, g) in x.iter_mut().zip(gain) { *xi = *xi / rms * g; }
}

fn main() {
    // minimise f(w) = (w0-3)^2 + (w1+1)^2
    let mut w = vec![0.0f32, 0.0];
    let mut opt = AdamW::new(2, 0.1);
    for _ in 0..500 {
        let g = vec![2.0 * (w[0] - 3.0), 2.0 * (w[1] + 1.0)];
        opt.step(&mut w, &g);
    }
    println!("w = {:?}", w);   // ~ [3, -1] (slightly shrunk by weight decay)
    let mut x = vec![1.0, 2.0, 3.0];
    rms_norm(&mut x, &[1.0, 1.0, 1.0]);
    println!("rmsnorm = {:?}", x);
}
` },
  ],
  syntax: [
    ["In-place ops", "p.sub_(…) / p -= …", "params[i] -= …", "PyTorch in-place methods end with an underscore."],
    ["Struct with methods", "class AdamW: def step(self, …)", "impl AdamW { fn step(&mut self, …) }", "<code>&amp;mut self</code> = method may mutate the struct."],
    ["Power", "b1 ** t", "b1.powi(t) / b1.powf(t)", "<code>powi</code> for integer exponents is faster."],
  ],
  scenario: R`<div class="who">Scenario · your fine-tune diverges with NaN loss at step 800</div>
<p>Symptoms: loss decreases, then spikes, then NaN. Toolkit from this milestone: (1) lower the peak learning rate or extend warm-up; (2) enable gradient clipping (global norm 1.0); (3) check that you use BF16 rather than FP16 (FP16 overflows without loss scaling); (4) make sure norms are pre-norm and that RMSNorm epsilon isn't tiny; (5) look for a bad data batch (extremely long sequence, corrupt tokens). Large-scale labs track "loss spikes" carefully; DeepSeek-V3's report notably claimed no irrecoverable loss spikes over the whole run.</p>`,
  why: [
    ["Why does y = x + F(x) make very deep networks trainable?", "<p>The gradient through a residual block is I + ∂F/∂x, so even if ∂F/∂x is small the identity passes the gradient back unchanged. Signals do not vanish across depth, and each block only needs to learn a small correction.</p>"],
    ["Why do LLMs use LayerNorm/RMSNorm instead of BatchNorm?", "<p>BatchNorm statistics depend on other examples in the batch and on sequence padding; at inference the batch may be size 1. Per-token normalisation is independent of batch and length.</p>"],
    ["Why does Adam need learning-rate warm-up?", "<p>At step 1 the second-moment estimate v is based on a single gradient, so step sizes can be erratic. Warm-up keeps steps small until estimates stabilise, avoiding early divergence that can permanently damage training.</p>"],
    ["Why is optimizer memory a big deal for LLM training?", "<p>AdamW stores m and v (2 floats per parameter) plus often an FP32 master copy. For a 70B model that is hundreds of GB beyond the weights. ZeRO/FSDP shard these states across GPUs; 8-bit optimizers and Muon-like methods reduce them.</p>"],
  ],
  side: [
    { t: "Initialisation", d: "Xavier/Glorot (2010), He/Kaiming (2015) for ReLU, and small init for residual branches (GPT-2 scales by 1/√N layers)." },
    { t: "Microsoft Research Asia", d: "MSRA in Beijing (ResNet's home) trained a generation of Chinese AI leaders who later founded or led labs such as Megvii, and influenced talent at DeepSeek, Moonshot and others." },
    { t: "Mixed-precision training", d: "FP16/BF16 forward/backward with FP32 master weights (Micikevicius et al., 2017); loss scaling for FP16." },
  ],
});
})();
