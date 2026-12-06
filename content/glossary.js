/* Glossary: term, definition, milestone id to learn more. */
(function () {
const esc = ATLAS.esc;
const G = [
  ["Activation function", "Non-linear function applied to a neuron's weighted sum (ReLU, GELU, SiLU). Without it, stacked layers collapse to one linear map.", "backprop"],
  ["Adam / AdamW", "Adaptive optimizer using running averages of gradients and squared gradients; AdamW decouples weight decay. Default for LLM training.", "resnet"],
  ["Agent", "An LLM that uses tools in a loop to achieve a goal, observing results and deciding next actions.", "agents-mcp"],
  ["Attention", "Mechanism computing a weighted average of values, with weights from query–key similarity: softmax(QKᵀ/√d)V.", "transformer"],
  ["Backpropagation", "Reverse-mode application of the chain rule to compute gradients of the loss for all weights efficiently.", "backprop"],
  ["Beam search", "Decoding that keeps the k most probable partial sequences at each step.", "seq2seq-attention"],
  ["BPE (byte-pair encoding)", "Tokenization that merges frequent adjacent symbol pairs into new tokens.", "pretraining"],
  ["Chain-of-thought", "Model writes intermediate reasoning steps before the answer.", "prompting-tools"],
  ["Chinchilla scaling", "Compute-optimal training uses roughly 20 tokens per parameter.", "chinchilla-flash"],
  ["CLIP", "Contrastively trained image and text encoders with a shared embedding space.", "clip-diffusion"],
  ["Context window", "Maximum number of tokens a model can process in one request.", "moe-longctx"],
  ["Contrastive learning", "Training to pull matching pairs together and push non-matching pairs apart in embedding space.", "word2vec"],
  ["Convolution", "Sliding a small shared-weight filter over input to detect local patterns.", "cnn"],
  ["Cross-entropy", "Loss measuring the negative log-probability the model assigns to the correct class or token.", "pretraining"],
  ["Diffusion model", "Generative model that learns to reverse a gradual noising process.", "clip-diffusion"],
  ["Distillation", "Training a smaller model to imitate a larger model's outputs.", "lora"],
  ["DPO", "Direct Preference Optimization: aligns a model on preference pairs without a reward model or RL loop.", "rlhf-chatgpt"],
  ["Dropout", "Randomly zeroing units during training to reduce overfitting.", "alexnet"],
  ["Embedding", "Dense vector representing a token, word, sentence or item so that similar meanings are close.", "word2vec"],
  ["Few-shot / in-context learning", "Learning a task from examples in the prompt, with no weight updates.", "gpt3-scaling"],
  ["Fine-tuning", "Further training a pre-trained model on task-specific data.", "pretraining"],
  ["FlashAttention", "IO-aware exact attention computed in on-chip memory tiles with online softmax.", "chinchilla-flash"],
  ["FP8 / BF16 / INT4", "Number formats with fewer bits for faster, cheaper training and inference.", "open-weights"],
  ["Function calling", "Model outputs structured tool calls (name + JSON arguments) that application code executes.", "prompting-tools"],
  ["GAN", "Generative adversarial network: generator vs discriminator game.", "gans-vaes"],
  ["GQA", "Grouped-query attention: several query heads share one key/value head to shrink the KV cache.", "open-weights"],
  ["Gradient descent", "Iteratively moving parameters against the gradient of the loss.", "backprop"],
  ["GRPO", "Group Relative Policy Optimization: RL using group-normalised rewards as advantages, no critic.", "reasoning"],
  ["Hallucination", "Fluent but false or unsupported model output.", "rag"],
  ["HNSW", "Graph-based approximate nearest-neighbour index used in vector databases.", "rag"],
  ["KV cache", "Stored keys and values of past tokens reused during autoregressive decoding.", "serving"],
  ["LayerNorm / RMSNorm", "Per-token normalisation layers; RMSNorm skips mean-centering.", "resnet"],
  ["Linear attention", "Attention reformulated as a recurrence with a fixed-size state; O(n) in sequence length.", "frontier-arch-2026"],
  ["LoRA", "Low-rank adaptation: train small matrices B·A added to frozen weights.", "lora"],
  ["LSTM", "Recurrent cell with gates and an additive cell state for long-range memory.", "lstm"],
  ["MCP", "Model Context Protocol: open protocol for connecting agents to tools, resources and prompts.", "agents-mcp"],
  ["MLA", "Multi-head Latent Attention (DeepSeek): caches a compressed latent instead of full K/V.", "moe-longctx"],
  ["Mixture-of-experts (MoE)", "Layer with many expert networks where a router activates only a few per token.", "moe-longctx"],
  ["Multi-token prediction", "Training extra heads to predict several future tokens; enables speculative decoding.", "moe-longctx"],
  ["Muon", "Optimizer that orthogonalises matrix updates via Newton–Schulz iterations; scaled by Moonshot for Kimi K2.", "frontier-arch-2026"],
  ["Open weights", "Model parameters released for download; licence terms vary.", "open-weights"],
  ["PagedAttention", "vLLM's paged KV-cache memory management.", "serving"],
  ["Perceptron", "Single-layer linear classifier trained with an error-driven rule.", "perceptron"],
  ["PPO", "Proximal Policy Optimization: clipped policy-gradient RL algorithm used in RLHF.", "deep-rl"],
  ["Pre-training", "Self-supervised training on large unlabeled data (e.g. next-token prediction).", "pretraining"],
  ["Prompt injection", "Malicious instructions hidden in content the model reads, hijacking its behaviour.", "prompting-tools"],
  ["Quantisation", "Representing weights/activations with fewer bits.", "open-weights"],
  ["RAG", "Retrieval-augmented generation: retrieve relevant documents and include them in the prompt.", "rag"],
  ["ReAct", "Prompting pattern interleaving reasoning (Thought) with tool actions and observations.", "prompting-tools"],
  ["Reasoning model", "LLM trained (usually with RL) to think at length before answering; supports effort levels.", "reasoning"],
  ["Residual connection", "Adding a layer's input to its output (x + F(x)) to ease optimisation of deep networks.", "resnet"],
  ["Reward model", "Model predicting human preference scores, used as an RL reward.", "rlhf-chatgpt"],
  ["RLHF", "Reinforcement learning from human feedback: SFT → reward model → RL.", "rlhf-chatgpt"],
  ["RLVR", "RL with verifiable rewards (tests, answer checking) instead of learned rewards.", "reasoning"],
  ["RoPE", "Rotary position embedding: rotates Q/K so attention depends on relative position.", "moe-longctx"],
  ["Scaling laws", "Power-law relationships between loss and parameters, data and compute.", "gpt3-scaling"],
  ["Self-attention", "Attention where queries, keys and values come from the same sequence.", "transformer"],
  ["SFT", "Supervised fine-tuning on demonstration data (prompt → ideal response).", "rlhf-chatgpt"],
  ["Softmax", "Converts scores to a probability distribution: exp(zᵢ)/Σexp(zⱼ).", "seq2seq-attention"],
  ["Sparse attention", "Attending to a selected subset of tokens (e.g. DeepSeek Sparse Attention's top-k).", "frontier-arch-2026"],
  ["Speculative decoding", "Draft model proposes tokens; target model verifies them in parallel, preserving its distribution.", "serving"],
  ["Temperature", "Scales logits before softmax; higher = more random sampling.", "transformer"],
  ["Test-time compute", "Spending more inference computation (longer thinking, sampling, search) to improve answers.", "reasoning"],
  ["Token", "Unit of text a model processes (often a sub-word piece).", "pretraining"],
  ["Transformer", "Architecture built from self-attention and feed-forward blocks with residuals and normalisation.", "transformer"],
  ["VAE", "Variational autoencoder: probabilistic encoder/decoder with a regularised latent space.", "gans-vaes"],
  ["Vector database", "Database specialised for storing embeddings and approximate nearest-neighbour search.", "rag"],
  ["Word2vec", "Shallow neural method learning word embeddings by predicting context words.", "word2vec"],
];

ATLAS.page("glossary", {
  index: G.map(([t, d, m]) => ({ t, s: "Glossary", href: "#/m/" + m, body: d })),
  render() {
    return `<div class="crumbs">Beyond the timeline</div><h1>Glossary</h1><p class="lede">${G.length} terms, each linked to the milestone where it is explained in depth. Use the filter, or press <kbd>/</kbd> to search the whole atlas.</p>
<input id="gfilter" type="search" placeholder="Filter terms…" style="width:100%;max-width:420px;padding:8px 12px;border-radius:8px;border:1px solid var(--border);background:var(--surface-2);color:var(--text-primary)">
<div class="table-wrap" style="margin-top:12px;max-height:none"><table><thead><tr><th>Term</th><th>Meaning</th><th>Learn it in</th></tr></thead><tbody id="gbody">
${G.map(([t, d, m]) => { const ms = ATLAS.byId(m); return `<tr data-g="${esc((t + " " + d).toLowerCase())}"><td><b>${esc(t)}</b></td><td>${esc(d)}</td><td>${ms ? `<a href="#/m/${m}">${ms.year} · ${esc(ms.title)}</a>` : ""}</td></tr>`; }).join("")}</tbody></table></div>`;
  },
  mount(root) {
    const f = root.querySelector("#gfilter");
    f.oninput = () => { const q = f.value.toLowerCase(); root.querySelectorAll("#gbody tr").forEach((tr) => (tr.hidden = q && !tr.dataset.g.includes(q))); };
  },
});
})();
