/* Eras + home-page charts. To add an era: ATLAS.era({...}). To add a milestone: ATLAS.add({...}) in any content file. */
ATLAS.era({ id: "foundations", title: "Birth of the idea", years: "1943 – 1969",
  blurb: "Logic-gate neurons, the Turing test, the Dartmouth workshop, search-based 'symbolic' AI and the perceptron, ending with the XOR critique that froze neural network funding." });
ATLAS.era({ id: "learning", title: "Machines that learn", years: "1970 – 2011",
  blurb: "Expert systems and two AI winters, then the ideas that still power everything: backpropagation, convolutions, LSTMs, SVMs, random forests, boosting, GPUs and ImageNet." });
ATLAS.era({ id: "deep", title: "The deep learning revolution", years: "2012 – 2016",
  blurb: "AlexNet proves depth + GPUs + data wins. Word embeddings, sequence-to-sequence, the first attention, GANs, deep reinforcement learning, ResNets and the modern training toolkit." });
ATLAS.era({ id: "transformers", title: "Attention and scale", years: "2017 – 2021",
  blurb: "The Transformer replaces recurrence. Pre-training (BERT, GPT), scaling laws, GPT-3's in-context learning, retrieval-augmented generation, CLIP and diffusion, and LoRA fine-tuning." });
ATLAS.era({ id: "chat", title: "Alignment and the ChatGPT moment", years: "2022 – 2023",
  blurb: "Chinchilla and FlashAttention make training efficient, RLHF turns a predictor into an assistant, prompting becomes reasoning and tool use, open weights and fast serving reach everyone." });
ATLAS.era({ id: "agents", title: "Reasoning, open weights and agents", years: "2024 – 2026",
  blurb: "Mixture-of-experts and million-token context, reasoning models trained with RL, agents that use tools and computers, and the 2025–26 race of trillion-parameter open models from China." });

ATLAS.page("home_charts", [
  C.line({
    title: "Training compute of landmark models",
    sub: "Total floating-point operations used to train each model, log scale. Every step up the y-axis is 10× more compute. Values are public estimates (Epoch AI style); closed labs stopped disclosing after 2023, so later points are estimates.",
    logY: true, yLabel: "Training FLOPs",
    series: [{ name: "Landmark models", points: [
      { x: 2012, y: 4.7e17, label: "AlexNet", tag: "AlexNet" },
      { x: 2014, y: 7.3e18, label: "Seq2Seq" },
      { x: 2015, y: 1.0e19, label: "ResNet-152" },
      { x: 2017, y: 2.3e19, label: "Transformer (big)", tag: "Transformer" },
      { x: 2018, y: 2.9e20, label: "BERT-Large" },
      { x: 2019, y: 1.5e21, label: "GPT-2" },
      { x: 2020, y: 3.1e23, label: "GPT-3 175B", tag: "GPT-3" },
      { x: 2022, y: 2.5e24, label: "PaLM 540B" },
      { x: 2023, y: 2.1e25, label: "GPT-4", note: "estimate", tag: "GPT-4" },
      { x: 2024, y: 3.8e25, label: "Llama 3.1 405B" },
      { x: 2025, y: 4.6e26, label: "Grok 3", note: "estimate", tag: "Grok 3" },
    ] }],
  }),
  C.line({
    title: "Context window: how much text a model can read at once",
    sub: "Maximum tokens per request for a representative model each year, log scale. One token is about ¾ of an English word, so 1M tokens is roughly 750,000 words.",
    logY: true, yLabel: "Tokens",
    series: [{ name: "Context window", points: [
      { x: 2018, y: 512, label: "BERT" },
      { x: 2019, y: 1024, label: "GPT-2" },
      { x: 2020, y: 2048, label: "GPT-3" },
      { x: 2022, y: 4096, label: "ChatGPT (GPT-3.5)" },
      { x: 2023, y: 100000, label: "Claude (100K)", tag: "100K" },
      { x: 2024, y: 1000000, label: "Gemini 1.5 Pro", tag: "1M" },
      { x: 2025, y: 1000000, label: "GPT-4.1 / Gemini 2.5" },
      { x: 2026, y: 1050000, label: "GPT-6.2, DeepSeek V4, Qwen4-Max, MiniMax M4", note: "1M is now standard" },
    ] }],
  }),
  C.line({
    title: "Price of capable text generation keeps collapsing",
    sub: "US$ per 1M output tokens for a widely used model at GPT-3-level quality or better, log scale. Approximate list prices at launch.",
    logY: true, yLabel: "$ per 1M output tokens", fmtY: (v) => "$" + (v >= 1 ? v.toFixed(v >= 10 ? 0 : 1) : v.toFixed(2)),
    series: [{ name: "Price", points: [
      { x: 2020, y: 60, label: "GPT-3 davinci" },
      { x: 2022, y: 20, label: "text-davinci-003" },
      { x: 2023, y: 2, label: "gpt-3.5-turbo", tag: "ChatGPT API" },
      { x: 2024, y: 0.6, label: "GPT-4o mini" },
      { x: 2025, y: 1.1, label: "DeepSeek-V3 (much stronger)", note: "quality jumped, price stayed ~$1" },
      { x: 2026, y: 0.28, label: "DeepSeek V4-Flash", tag: "V4-Flash" },
    ] }],
  }),
]);
