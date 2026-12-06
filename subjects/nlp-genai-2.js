/* NLP and generative AI, hands-on from-scratch chapters (Milestone 5). */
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
const insertN = mk("nlp");
const insertG = mk("genai");

insertN("tokenization", {
  id: "nlp-bpe", title: "Byte-pair encoding from scratch",
  lead: "Train the tokenizer algorithm used by GPT-style models on a tiny corpus, watch merges form subwords, then encode and decode text with it.",
  sections: [
    { t: "The idea", body: `<p>Words are too many (and new words appear constantly); characters make sequences too long. <b>Byte-pair encoding</b> (BPE) starts from single characters (or bytes) and repeatedly <b>merges the most frequent adjacent pair</b> into a new token, until the vocabulary reaches a target size. Frequent words become single tokens, rare words split into meaningful pieces (<code>token</code> + <code>ization</code>), and any string can still be encoded. Byte-level BPE (GPT-2 onward) starts from the 256 byte values, so no input is ever unknown.</p>`,
      diagram: D.flow([{ t: "characters", s: "l o w e r" }, { t: "count pairs", s: "most frequent: (l, o)", c: "acc" }, { t: "merge", s: "lo w e r", c: "vio" }, { t: "repeat", s: "until vocab size", c: "alt" }]), caption: "Training is a loop of count-and-merge." },
    { t: "Training BPE", code: R`
from collections import Counter

corpus = "low lower lowest newer newest wider widest low low newest".split()
words = Counter(tuple(w) + ("</w>",) for w in corpus)       # end-of-word marker

def pair_counts(words):
    pairs = Counter()
    for w, f in words.items():
        for a, b in zip(w, w[1:]):
            pairs[(a, b)] += f
    return pairs

def merge(words, pair):
    out = {}
    for w, f in words.items():
        i, new = 0, []
        while i < len(w):
            if i < len(w) - 1 and (w[i], w[i + 1]) == pair:
                new.append(w[i] + w[i + 1]); i += 2
            else:
                new.append(w[i]); i += 1
        out[tuple(new)] = f
    return out

merges = []
for step in range(10):
    pairs = pair_counts(words)
    best = max(pairs, key=lambda p: (pairs[p], p))
    words = merge(words, best)
    merges.append(best)
    print(f"merge {step + 1:>2}: {best[0]!r} + {best[1]!r} (count {pairs[best]})")
print(sorted(" ".join(w) for w in words))`, output: R`
merge  1: 'w' + 'e' (count 5)
merge  2: 'l' + 'o' (count 5)
merge  3: 't' + '</w>' (count 4)
merge  4: 's' + 't</w>' (count 4)
merge  5: 'we' + 'st</w>' (count 3)
merge  6: 'w' + '</w>' (count 3)
merge  7: 'r' + '</w>' (count 3)
merge  8: 'n' + 'e' (count 3)
merge  9: 'lo' + 'w</w>' (count 3)
merge 10: 'we' + 'r</w>' (count 2)
['lo wer</w>', 'lo west</w>', 'low</w>', 'ne wer</w>', 'ne west</w>', 'w i d e r</w>', 'w i d e st</w>']` },
    { t: "Encoding new text", body: `<p>To tokenise a new word, split it into characters and apply the learned merges <b>in the order they were learned</b>. Unseen words still encode, as known pieces.</p>`, code: R`
from collections import Counter
corpus = "low lower lowest newer newest wider widest low low newest".split()
words = Counter(tuple(w) + ("</w>",) for w in corpus)
def pair_counts(words):
    pairs = Counter()
    for w, f in words.items():
        for a, b in zip(w, w[1:]):
            pairs[(a, b)] += f
    return pairs
def apply(w, pair):
    i, new = 0, []
    while i < len(w):
        if i < len(w) - 1 and (w[i], w[i + 1]) == pair:
            new.append(w[i] + w[i + 1]); i += 2
        else:
            new.append(w[i]); i += 1
    return tuple(new)
merges = []
for _ in range(10):
    pairs = pair_counts(words); best = max(pairs, key=lambda p: (pairs[p], p))
    words = {apply(w, best): f for w, f in words.items()}; merges.append(best)

def encode(word):
    w = tuple(word) + ("</w>",)
    for m in merges:
        w = apply(w, m)
    return list(w)

for w in ["lowest", "slowest", "newer", "wildest"]:
    print(w, "->", encode(w))`, output: R`
lowest -> ['lo', 'west</w>']
slowest -> ['s', 'lo', 'west</w>']
newer -> ['ne', 'wer</w>']
wildest -> ['w', 'i', 'l', 'd', 'e', 'st</w>']` },
    { t: "Real tokenizers", body: `<ul><li>Production tokenizers (tiktoken, SentencePiece, Hugging Face tokenizers) use the same algorithm on bytes, with pre-tokenisation rules (split on spaces, digits, punctuation), special tokens, and vocabularies of 32k–256k.</li><li>Token counts drive <b>cost and context limits</b>: always count with the model's own tokenizer.</li><li>Tokenisation explains odd behaviours: models struggle to count letters or reverse strings because they see subword chunks, not characters; non-English text and code with unusual spacing cost more tokens.</li></ul>` },
  ],
  recall: [["What does BPE merge at each step?", "The most frequent adjacent pair of tokens."], ["Why byte-level BPE?", "Every possible input can be encoded; no unknown tokens."], ["How is new text encoded?", "Apply the learned merges in training order."], ["Why can LLMs struggle to count letters?", "They see subword tokens, not individual characters."]],
});

insertN("text-basics", {
  id: "nlp-embeddings-scratch", title: "Word embeddings from co-occurrence, from scratch",
  lead: "Build word vectors with nothing but counting and SVD, and see similar words cluster: the idea behind word2vec and every embedding model since.",
  sections: [
    { t: "The distributional hypothesis", body: `<p>"You shall know a word by the company it keeps." Words that appear in similar contexts have similar meanings. Count how often each word appears near each other word (a <b>co-occurrence matrix</b>), reweight with <b>PPMI</b> (positive pointwise mutual information, which down-weights very common words), then compress with <b>SVD</b> to dense vectors. word2vec and GloVe learn essentially the same structure with neural or weighted objectives; transformer embeddings add context, so "bank" gets different vectors in different sentences.</p>`,
      diagram: D.flow([{ t: "corpus", s: "sentences" }, { t: "co-occurrence", s: "window counts", c: "acc" }, { t: "PPMI", s: "reweight", c: "vio" }, { t: "SVD", s: "dense vectors", c: "alt" }, { t: "cosine", s: "similar words" }]), caption: "Count-based embeddings in four steps." },
    { t: "The code", code: R`
import numpy as np
from collections import Counter
sentences = [
    "the cat drinks milk", "the dog drinks water", "a cat chases a mouse",
    "a dog chases a cat", "the kitten drinks milk", "the puppy drinks water",
    "the kitten chases a mouse", "the puppy chases a ball", "stocks rose on the market",
    "the market fell as stocks dropped", "investors bought stocks", "investors sold shares on the market",
    "investors bought shares", "shares rose on the market", "shares fell as investors sold",
]
stop = {"the", "a", "on", "as"}                                  # drop words that co-occur with everything
tokens = [[w for w in s.split() if w not in stop] for s in sentences]
vocab = sorted({w for t in tokens for w in t}); idx = {w: i for i, w in enumerate(vocab)}
C = np.zeros((len(vocab), len(vocab)))
for t in tokens:
    for i, w in enumerate(t):
        for j in range(max(0, i - 2), min(len(t), i + 3)):      # window of 2
            if i != j:
                C[idx[w], idx[t[j]]] += 1
total = C.sum(); pw = C.sum(1) / total
with np.errstate(divide="ignore"):
    pmi = np.log((C / total) / np.outer(pw, pw))
ppmi = np.maximum(pmi, 0)
U, S, Vt = np.linalg.svd(ppmi)
E = U[:, :6] * S[:6]                                            # 6-dimensional embeddings
E /= np.linalg.norm(E, axis=1, keepdims=True)
def nearest(word, k=3):
    sims = E @ E[idx[word]]
    return [vocab[i] for i in np.argsort(-sims) if vocab[i] != word][:k]
for w in ["cat", "kitten", "stocks", "milk"]:
    print(w, "->", nearest(w))`, output: R`
cat -> ['kitten', 'drinks', 'chases']
kitten -> ['cat', 'drinks', 'chases']
stocks -> ['fell', 'shares', 'investors']
milk -> ['mouse', 'chases', 'drinks']` },
    { t: "From static to contextual embeddings", body: `<p>These vectors are <b>static</b>: one vector per word type. Modern <b>sentence embedding</b> models (trained contrastively on pairs of related texts) map whole passages to vectors so that semantically similar texts are close, which is what semantic search and RAG use. Embedding quality depends on training data and domain: always evaluate retrieval on your own queries.</p>` },
  ],
  recall: [["Distributional hypothesis?", "Words in similar contexts have similar meanings."], ["Why PPMI instead of raw counts?", "It down-weights very frequent words that co-occur with everything."], ["What does SVD do here?", "Compresses sparse co-occurrence rows into dense low-dimensional vectors."], ["Static vs contextual embeddings?", "Static: one vector per word; contextual: depends on the surrounding text."]],
});

insertG("rag", {
  id: "rag-scratch", title: "Build and evaluate a retrieval pipeline from scratch",
  lead: "Chunk documents, index them with BM25 and dense-style vectors, combine both with reciprocal rank fusion, and measure recall@k and MRR on labelled questions.",
  sections: [
    { t: "Why retrieval quality decides RAG quality", body: `<p>The model can only answer from what you retrieve. Most RAG failures are retrieval failures: the right passage was never in the top k. So build retrieval as a measurable component: a small set of questions labelled with the chunk(s) that answer them, and metrics. <b>Recall@k</b> = fraction of questions whose answer chunk appears in the top k; <b>MRR</b> (mean reciprocal rank) = average of 1/rank of the first correct chunk.</p>`,
      diagram: D.flow([{ t: "documents" }, { t: "chunk", s: "size + overlap", c: "acc" }, { t: "index", s: "BM25 + vectors", c: "vio" }, { t: "retrieve top-k", s: "fuse rankings", c: "alt" }, { t: "evaluate", s: "recall@k, MRR", c: "hi" }]), caption: "Every stage is a knob; evaluation tells you which knob matters." },
    { t: "The pipeline", code: R`
import math, re
import numpy as np
from collections import Counter
from sklearn.feature_extraction.text import TfidfVectorizer

docs = {
 "gpu.md": "GPUs accelerate matrix multiplication. Tensor cores run bf16 and fp8 math. HBM memory bandwidth limits LLM decoding speed.",
 "lora.md": "LoRA freezes the base model and trains low-rank adapter matrices. QLoRA loads the frozen base in 4-bit to save memory.",
 "rag.md": "Retrieval-augmented generation retrieves relevant chunks and puts them in the prompt. Chunk size and overlap affect recall.",
 "kv.md": "The KV cache stores keys and values of previous tokens so decoding does not recompute them. Its size grows with context length.",
 "eval.md": "Evaluate retrieval with recall at k and mean reciprocal rank on labelled questions before tuning prompts.",
}
def chunk(text, size=12, overlap=4):
    words = text.split(); step = size - overlap
    return [" ".join(words[i:i + size]) for i in range(0, max(1, len(words) - overlap), step)]
chunks = [(name, c) for name, text in docs.items() for c in chunk(text)]
print(len(chunks), "chunks")

tok = lambda s: re.findall(r"[a-z0-9]+", s.lower())
N = len(chunks); avgdl = sum(len(tok(c)) for _, c in chunks) / N
df = Counter(w for _, c in chunks for w in set(tok(c)))
def bm25(query, k1=1.5, b=0.75):
    scores = []
    for _, c in chunks:
        tf = Counter(tok(c)); dl = sum(tf.values()); s = 0.0
        for w in tok(query):
            if w in tf:
                idf = math.log(1 + (N - df[w] + 0.5) / (df[w] + 0.5))
                s += idf * tf[w] * (k1 + 1) / (tf[w] + k1 * (1 - b + b * dl / avgdl))
        scores.append(s)
    return list(np.argsort(scores)[::-1])

vec = TfidfVectorizer(ngram_range=(1, 2), sublinear_tf=True).fit([c for _, c in chunks])
M = vec.transform([c for _, c in chunks])
def dense(query):                                    # stands in for an embedding model
    return list(np.argsort(-(M @ vec.transform([query]).T).toarray().ravel()))

def rrf(*rankings, k=60):                            # reciprocal rank fusion
    score = Counter()
    for r in rankings:
        for rank, i in enumerate(r):
            score[i] += 1 / (k + rank + 1)
    return [i for i, _ in score.most_common()]

questions = {
 "what limits how fast an LLM decodes": "gpu.md",
 "how does qlora save memory": "lora.md",
 "why does a longer context need more memory": "kv.md",
 "how should I measure retrieval quality": "eval.md",
 "what affects recall when splitting documents": "rag.md",
 "fine-tune with small trainable matrices": "lora.md",
 "which hardware feature speeds up decoding": "gpu.md",
 "store previous keys and values": "kv.md",
}
def evaluate(search, k=3):
    hits, rr = 0, 0.0
    for q, gold in questions.items():
        ranked = [chunks[i][0] for i in search(q)]
        hits += gold in ranked[:k]
        rr += 1 / (ranked.index(gold) + 1)
    return hits / len(questions), rr / len(questions)
for name, fn in [("bm25", bm25), ("tfidf", dense), ("hybrid", lambda q: rrf(bm25(q), dense(q)))]:
    r, m = evaluate(fn)
    print(f"{name:<7} recall@3 {r:.2f}  MRR {m:.2f}")

for q, gold in questions.items():                    # always read the misses
    top = [chunks[i][0] for i in bm25(q)][:3]
    if top[0] != gold:
        print("miss:", q, "->", top)`, output: R`
11 chunks
bm25    recall@3 1.00  MRR 0.94
tfidf   recall@3 1.00  MRR 0.94
hybrid  recall@3 1.00  MRR 0.94
miss: fine-tune with small trainable matrices -> ['kv.md', 'lora.md', 'lora.md']` },
    { t: "Reading the result honestly", body: `<p>On this toy corpus all three rankers tie, and the one miss is the same for each: "fine-tune with small trainable matrices" ranks the tiny KV-cache chunk "Its size grows with context length." first. It shares only the word "with", but BM25 rewards short chunks, and the useful words ("fine-tune", "trainable") never appear in the LoRA text, which says "trains" and "adapter". Removing stopwords, stemming, or a minimum chunk length would fix this particular miss. TF-IDF is still a <b>lexical</b> method, so it fails in the same places as BM25. A real embedding model would map "small trainable matrices" close to "low-rank adapter matrices" even without shared words; that complementary failure pattern is exactly why hybrid search helps on real data. The lesson is the harness: labelled questions, recall@k, MRR, and a printout of every miss.</p>` },
    { t: "Improving retrieval: what to try, in order", body: `<ol><li><b>Look at failures</b>: print the top chunks for missed questions. Often the answer is split across chunks or buried in boilerplate.</li><li><b>Chunking</b>: chunk by document structure (headings, paragraphs), add overlap, prepend the document title or a short generated context to each chunk.</li><li><b>Hybrid search</b>: BM25 catches exact terms (names, error codes); embeddings catch paraphrases; fuse them.</li><li><b>Reranking</b>: retrieve 50 candidates cheaply, then rescore with a cross-encoder or an LLM and keep the best 5.</li><li><b>Query rewriting</b>: expand acronyms, generate multiple phrasings, or a hypothetical answer to embed.</li><li><b>Metadata filters</b>: restrict by product, date, permissions before ranking.</li></ol><p>Change one thing at a time and re-run the evaluation.</p>` },
  ],
  recall: [["Recall@k?", "Fraction of questions whose correct chunk is in the top k."], ["MRR?", "Mean of 1/rank of the first correct result."], ["What does BM25 catch that embeddings miss?", "Exact rare terms such as names, IDs and error codes."], ["Reciprocal rank fusion score?", "Σ 1/(k + rank) over the rankings."], ["Typical two-stage retrieval?", "Cheap retrieval of many candidates, then a reranker."]],
});
})();
