/* Chinese models: how they evolved, lab by lab, with the technical ideas each introduced. */
(function () {
const esc = ATLAS.esc;

const LABS = [
  { id: "deepseek", name: "DeepSeek (深度求索)", city: "Hangzhou", founded: "2023, spun out of the quant fund High-Flyer; founder Liang Wenfeng",
    identity: "A research-first lab funded by its parent's trading profits, famous for publishing detailed technical reports, MIT-licensed weights and radical efficiency. It rarely raises outside money and hires mostly young graduates from Chinese universities.",
    nodes: [["DeepSeek LLM 7B/67B · Coder", "Nov 2023", "First models; Llama-like dense"], ["DeepSeekMoE", "Jan 2024", "fine-grained + shared experts", true], ["DeepSeekMath", "Feb 2024", "introduced GRPO", true], ["DeepSeek-V2", "May 2024", "MLA attention; 236B/21B; triggered price war", true], ["Coder-V2 · V2.5", "mid 2024", "open GPT-4-Turbo-level coding"], ["DeepSeek-V3", "Dec 2024", "671B/37B; FP8; MTP; aux-loss-free MoE", true], ["DeepSeek-R1 / R1-Zero", "20 Jan 2025", "open reasoning via pure RL; MIT licence", true], ["Open Source Week", "Feb 2025", "FlashMLA, DeepEP, DeepGEMM, DualPipe, 3FS"], ["V3.1", "Aug 2025", "hybrid thinking; agent skills; UE8M0 FP8 for domestic chips"], ["V3.2-Exp → V3.2 / Speciale", "Sep–Dec 2025", "DeepSeek Sparse Attention; olympiad-level maths", true], ["R1 paper in Nature", "Sep 2025", "peer-reviewed RL reasoning"], ["V4-Pro / V4-Flash (preview)", "24 Apr 2026", "1.6T Pro; 1M context; Non-Think/High/Max modes; Huawei & Cambricon optimised", true], ["V4.1-Flash updates", "Sep–Oct 2026", "RL with self-feedback; MIT weights; Search & Fetch APIs"]],
    how: ["<b>2023:</b> started like everyone else, with Llama-style dense models, and immediately published honest scaling studies.", "<b>2024:</b> attacked the two biggest costs of LLMs. MoE with many small experts cut training/inference compute; <b>MLA</b> cut the KV cache. V2's price (about ¥1 per million tokens) forced ByteDance, Alibaba, Baidu, Zhipu and Moonshot to slash prices.", "<b>Dec 2024 – Jan 2025:</b> V3 matched top closed models at a reported 2.788M H800 GPU-hours; R1 showed RL with verifiable rewards produces reasoning, released openly. Global shock: the DeepSeek app topped app stores and Nvidia lost ~$590B in market value on 27 Jan 2025.", "<b>2025:</b> open-sourced its infrastructure, merged thinking/non-thinking modes (V3.1), and made attention sparse (V3.2) to make long context cheap. Adopted formats for Chinese accelerators.", "<b>2026:</b> V4 jumped to 1.6T parameters and 1M context with a new hybrid attention, co-optimised with Huawei and Cambricon; compute shortages limited Pro capacity at launch. DeepSeek itself described a ~3–6 month gap to the best closed models. Iterative Flash updates focused on agentic coding at very low cost."],
    lesson: "Efficiency under constraint: when you can't buy the most chips, design architectures (MoE, MLA, sparse attention, FP8) that need fewer." },
  { id: "qwen", name: "Qwen (通义千问) · Alibaba", city: "Hangzhou", founded: "2023, Alibaba Cloud's foundation-model team",
    identity: "The broadest open model family in the world: every size from sub-1B to frontier, plus coder, maths, vision, audio, omni, embedding and reranker variants, mostly Apache 2.0. By 2025 Qwen was the most-downloaded and most fine-tuned base family on Hugging Face. Alibaba also sells API access through its cloud.",
    nodes: [["Tongyi Qianwen (chat)", "Apr 2023", "closed chatbot"], ["Qwen-7B / 14B / 72B", "Aug–Dec 2023", "open weights, big multilingual vocab", true], ["Qwen1.5 · Qwen2", "Feb / Jun 2024", "GQA, 128K, many sizes"], ["Qwen2.5 (+Coder, Math, VL)", "Sep 2024", "18T tokens; top open base models", true], ["QwQ-32B", "Nov 2024 / Mar 2025", "open reasoning"], ["Qwen2.5-Max", "Jan 2025", "large MoE, API"], ["Qwen3", "Apr 2025", "0.6B–235B-A22B; thinking on/off in one model; 36T tokens", true], ["Qwen3-Coder · 2507 updates", "Jul 2025", "agentic coding, separate instruct/thinking"], ["Qwen3-Next", "Sep 2025", "80B-A3B hybrid Gated DeltaNet + gated attention; MTP", true], ["Qwen3-Max", "Sep 2025", "~1T-class API model"], ["Qwen3.5", "Feb 2026", "native multimodal agent model; cheaper inference"], ["Qwen3.6-Plus", "Apr 2026", "agentic enterprise focus, coding"], ["Qwen3.8-Max", "2026", "2.4T MoE"], ["Qwen4-Max", "16 Nov 2026", "2.4T / 71B active; native vision; API-only", true], ["Qwen4 open models (e.g. 35B-A3B)", "Dec 2026", "smaller open weights"]],
    how: ["<b>2023:</b> entered with open 7B–72B models and a large tokenizer that handled Chinese and many languages efficiently.", "<b>2024:</b> industrialised releases: every few months a full family of sizes plus specialists (Coder, Math, VL, Audio). Qwen2.5 became the default base model for fine-tuning worldwide, including the distilled DeepSeek-R1 models.", "<b>2025:</b> Qwen3 unified 'thinking' and 'non-thinking' in one model with a thinking budget, then split them again for quality; Qwen3-Next explored hybrid linear attention for 10× cheaper long context; Qwen3-Coder targeted agents; GSPO improved RL stability for MoE.", "<b>2026:</b> moved to native multimodality (Qwen3.5) and trillion-scale MoE (Qwen3.8-Max, Qwen4-Max) with the flagship kept API-only, while continuing to open-source smaller Qwen4 models."],
    lesson: "Ecosystem strategy: cover every size and modality, release fast and openly, and become the default base model others build on." },
  { id: "kimi", name: "Kimi · Moonshot AI (月之暗面)", city: "Beijing", founded: "2023 by Yang Zhilin (Tsinghua, CMU; co-author of Transformer-XL and XLNet)",
    identity: "Started as a consumer chatbot famous for long context, then reinvented itself in 2025 as an open-weights lab for agentic intelligence. Research contributions include the Muon optimizer at scale, Mooncake serving and Kimi Linear attention.",
    nodes: [["Kimi Chat", "Oct 2023", "200K Chinese characters of context", true], ["2M-character context", "Mar 2024", "long-context consumer race"], ["Mooncake serving paper", "Jun 2024", "KV-cache-centric disaggregation"], ["Kimi k1.5", "20 Jan 2025", "long-context RL reasoning report", true], ["Moonlight + 'Muon is Scalable'", "Feb 2025", "Muon optimizer at scale"], ["Kimi-VL", "Apr 2025", "open vision-language MoE"], ["Kimi K2", "Jul 2025", "1T / 32B active open MoE; MuonClip; agentic", true], ["K2-0905", "Sep 2025", "256K context, better coding"], ["Kimi Linear", "Oct 2025", "Kimi Delta Attention hybrid"], ["K2 Thinking", "Nov 2025", "200–300 sequential tool calls; INT4 QAT", true], ["K2.5", "27 Jan 2026", "native vision; agent swarm"], ["K2.6", "20 Apr 2026", "256K context; up to ~300-agent swarms"], ["Kimi K3", "16 Jul 2026", "2.8T params, largest open-weight model at launch", true]],
    how: ["<b>2023–24:</b> differentiated a crowded chatbot market with very long context, serving it efficiently with Mooncake.", "<b>Jan 2025:</b> published k1.5 the same day as DeepSeek-R1: independent proof that RL scaling produces reasoning.", "<b>2025:</b> pivoted to open weights. Scaled Muon (MuonClip with QK-clip to prevent exploding attention logits) to train the 1T-parameter K2 without loss spikes, and built a large synthetic tool-use data pipeline for agentic RL. K2 Thinking pushed long-horizon tool use and shipped INT4 natively.", "<b>2026:</b> made agents parallel: trained 'agent swarm' behaviour (K2.5, K2.6) and scaled to 2.8T parameters with K3, focused on autonomous software development with vision-in-the-loop."],
    lesson: "Pick a capability (long context, then agents) and co-design the optimizer, data pipeline, RL and serving around it." },
  { id: "glm", name: "GLM · Zhipu AI / Z.ai (智谱)", city: "Beijing", founded: "2019, spun out of Tsinghua University's KEG lab (Prof. Tang Jie)",
    identity: "The academic veteran: the GLM architecture predates ChatGPT. Strong in bilingual models, agents (AutoGLM) and coding; MIT-licensed open weights; heavily optimised for Chinese domestic chips. Rebranded internationally as Z.ai and became a publicly listed company.",
    nodes: [["GLM (blank infilling)", "2021", "autoregressive blank-filling pre-training", true], ["GLM-130B", "Aug 2022", "open bilingual 130B; INT4 on 4×RTX 3090"], ["ChatGLM-6B", "Mar 2023", "consumer-GPU bilingual chat", true], ["ChatGLM2 / 3", "2023", "longer context, tools"], ["GLM-4 / GLM-4-9B", "Jan / Jun 2024", "All Tools; strong small open model"], ["AutoGLM", "Oct 2024", "phone/web operating agent"], ["GLM-4.5 / 4.5-Air", "Jul 2025", "355B / 32B active MoE; agentic, reasoning, coding unified", true], ["GLM-4.5V · 4.6", "Aug–Sep 2025", "vision; 200K context; coding"], ["GLM-4.7", "Dec 2025", "coding / agent upgrade"], ["GLM-5", "11 Feb 2026", "744B / 40B active; DeepSeek Sparse Attention; 28.5T tokens; slime RL; Ascend-ready", true], ["GLM-5V-Turbo · GLM-5.1", "Apr 2026", "vision; open upgrade"], ["GLM-5.2", "Jul 2026", "MIT licence; 1M context; top open coding", true]],
    how: ["<b>2021–22:</b> GLM's blank-infilling objective tried to unify understanding and generation; GLM-130B was one of the first open 100B+ models and ran quantised on consumer GPUs.", "<b>2023:</b> ChatGLM-6B gave Chinese developers a bilingual chat model they could run locally, building a big community.", "<b>2024:</b> focused on tools and agents (GLM-4 All Tools, AutoGLM controlling phones).", "<b>2025:</b> GLM-4.5 merged reasoning, coding and agentic skills in one MoE and became a favourite backend for coding agents through cheap 'coding plans'.", "<b>2026:</b> GLM-5 doubled scale, adopted DeepSeek's sparse attention and Muon-style training, and was built to run on Huawei Ascend, Moore Threads, Hygon and Cambricon; GLM-5.2 added 1M context under MIT."],
    lesson: "Academic roots + domestic-hardware readiness + permissive licences = a trusted base for both Chinese enterprises and global developers." },
  { id: "minimax", name: "MiniMax (稀宇科技)", city: "Shanghai", founded: "2021 by former SenseTime researchers (Yan Junjie)",
    identity: "A product-heavy lab (Talkie / Xingye companion apps, Hailuo video, MiniMax Audio) that also takes architectural bets: first to ship linear attention at frontier scale, then pragmatic about reverting when agents needed it.",
    nodes: [["abab 5.5 / 6 / 6.5", "2023–24", "early MoE chat models"], ["Hailuo video (video-01)", "2024", "top-tier video generation"], ["MiniMax-01 (Text / VL)", "Jan 2025", "456B / 45.9B active; lightning attention hybrid; up to 4M context", true], ["MiniMax-M1", "Jun 2025", "open reasoning model; 1M context; CISPO RL algorithm", true], ["MiniMax-M2", "Oct 2025", "230B / 10B active; full attention; cheap agentic coding", true], ["M2.5", "Feb 2026", "near-frontier at low price"], ["M2.7 · M3", "2026", "multimodal coding, 1M context"], ["M3.1-Flash", "Oct 2026", "ultra-efficient open model"], ["MiniMax M4", "3 Dec 2026", "2.74T / 66B active; native multimodal; MSA2 sparse attention; KV on SSD", true]],
    how: ["<b>2023–24:</b> built consumer apps and early MoE models; became a leader in AI video with Hailuo.", "<b>Jan 2025:</b> MiniMax-01 replaced 7 of every 8 softmax attention layers with lightning (linear) attention, reaching multi-million-token context: the boldest architecture bet of the year.", "<b>Jun 2025:</b> M1 added reasoning with the CISPO algorithm (clipping importance-sampling weights instead of token updates) for efficient RL.", "<b>Oct 2025:</b> M2 went back to full attention, explaining that linear attention hurt multi-hop retrieval and agentic reliability; the small-active (10B) design made it one of the cheapest strong coding agents.", "<b>2026:</b> iterated quickly (M2.5 → M3 → M3.1-Flash) and then scaled to 2.74T with M4, using sparse attention plus SSD KV offloading, with efficiency claims on Huawei Ascend."],
    lesson: "Bold bets, measured honestly: try new architectures in production, and publish why you keep or abandon them." },
];

const OTHERS = [
  ["ByteDance Seed / Doubao (豆包)", "China's most-used consumer assistant; Seed models (Seed1.5/1.6, Seed-OSS open models, Seed-Thinking), Seedance video, Seedream images; verl RL framework."],
  ["Baidu ERNIE (文心)", "ERNIE 1.0 (2019, knowledge-enhanced BERT) → ERNIE Bot (Mar 2023, China's first ChatGPT rival) → ERNIE 4.5 open-sourced (Jun 2025) → ERNIE 5 (Nov 2025)."],
  ["Tencent Hunyuan (混元)", "Hunyuan-Large MoE (2024), Hunyuan-T1 reasoning (2025), strong open 3-D and video generation (Hunyuan3D, HunyuanVideo)."],
  ["StepFun (阶跃星辰)", "Step series multimodal models; Step 3 (2025) designed for cost-efficient decoding; Step 5 appears on 2026 leaderboards."],
  ["Xiaomi MiMo", "MiMo reasoning models (2025) from Xiaomi's LLM team; on-device and car integration."],
  ["01.AI · Baichuan · iFlytek Spark", "2023-era open contenders (Yi-34B, Baichuan 2) and iFlytek's Spark trained on domestic hardware; several pivoted to applications as the frontier consolidated."],
];

const COMPARE = [
  ["DeepSeek V4-Pro", "DeepSeek", "Apr 2026", "1.6T total", "1M", "Hybrid / sparse (builds on DSA)", "Open (preview)", "$1.74 / $3.48"],
  ["DeepSeek V4.1-Flash", "DeepSeek", "Oct 2026", "smaller MoE", "1M", "Hybrid / sparse", "MIT", "$0.14 / $0.28 (V4-Flash list)"],
  ["Qwen4-Max", "Alibaba", "Nov 2026", "2.4T / 71B", "1M", "Upgraded MoE (attention, residual, embedding changes)", "API-only", "$1.50 / $4.50"],
  ["Kimi K3", "Moonshot", "Jul 2026", "2.8T", "—", "Not disclosed in launch coverage", "Open weights", "$3 / $15"],
  ["GLM-5", "Zhipu / Z.ai", "Feb 2026", "744B / 40B", "200K", "MLA-style + DeepSeek Sparse Attention", "MIT", "$1.00 / $3.20"],
  ["GLM-5.2", "Zhipu / Z.ai", "Jul 2026", "not disclosed", "1M", "Not disclosed", "MIT", "—"],
  ["MiniMax M4", "MiniMax", "Dec 2026", "2.74T / 66B", "1M", "MiniMax Sparse Attention 2", "Weights 'soon'", "$0.80 / $3.10"],
];

ATLAS.page("china", {
  index: LABS.map((l) => ({ t: l.name, s: "Chinese models · " + l.city, href: "#/china", body: l.identity + " " + l.nodes.map((n) => n.join(" ")).join(" ") + " " + l.how.join(" ") })).concat(OTHERS.map(([t, d]) => ({ t, s: "Chinese models", href: "#/china", body: d }))),
  render() {
    let h = `<div class="crumbs">Beyond the timeline · last checked 6 Dec 2026</div><h1>Chinese models: how they evolved</h1>
<p class="lede">In three years Chinese labs went from following Llama to setting the open-weights frontier. This page walks each major lab's lineage, the technical ideas each contributed, and the common forces that shaped them. Read it after the <a href="#/m/moe-longctx">MoE</a>, <a href="#/m/reasoning">reasoning</a> and <a href="#/m/frontier-arch-2026">2025–26 architecture</a> milestones; everything here builds on them.</p>
<h2>The big picture in one paragraph</h2>
<p>2023: ChatGPT triggers a "hundred-model war" (百模大战); most Chinese models are Llama-like and behind. 2024: efficiency innovations (DeepSeek's MoE and MLA) and a price war make Chinese APIs the cheapest anywhere; Qwen becomes the world's favourite open base model. January 2025: DeepSeek-R1 and Kimi k1.5 independently reproduce o1-style reasoning and R1 is released openly, a global shock. Mid-to-late 2025: Kimi K2, GLM-4.5, Qwen3, MiniMax M2 and DeepSeek V3.1/V3.2 compete on <b>agentic coding</b> and become popular backends for coding agents worldwide. 2026: <b>trillion-scale</b> MoE with 1M context (DeepSeek V4, Kimi K3, Qwen4-Max, MiniMax M4), sparse/hybrid attention, native multimodality, and models co-designed for <b>domestic chips</b>. Some flagships go API-only while smaller models stay open.</p>
<h2>Why they evolved this way</h2><div class="grid2">
<div class="card"><h4>Compute constraints → efficiency research</h4><div class="small">US export controls (2022 onward) limited access to top NVIDIA GPUs. Labs responded with architectures that need less compute and memory: fine-grained MoE, MLA, sparse attention, FP8, and later formats and kernels for Huawei Ascend and Cambricon.</div></div>
<div class="card"><h4>Open weights as strategy</h4><div class="small">Open releases win global developers and cloud customers, build trust, recruit talent and counter closed US APIs. MIT/Apache licences made Chinese models the default open choice by 2025.</div></div>
<div class="card"><h4>Price wars</h4><div class="small">DeepSeek-V2's pricing (May 2024) forced the whole market down; low prices persisted into 2026 (V4-Flash $0.28 per M output tokens).</div></div>
<div class="card"><h4>Talent and publication culture</h4><div class="small">Large pools of graduates from Tsinghua, Peking University, Zhejiang University, USTC and others, and labs (especially DeepSeek, Moonshot, Zhipu) that publish detailed reports.</div></div>
<div class="card"><h4>Agentic focus</h4><div class="small">From mid-2025, labs optimised for coding agents and tool use, offering cheap 'coding plans' that plug into tools like Claude Code-compatible CLIs, Cline and their own CLIs.</div></div>
<div class="card"><h4>Remaining gaps</h4><div class="small">Total compute, closed frontier lead (DeepSeek itself estimated ~3–6 months for V4), serving capacity at launch, and limits from regulation on content. Benchmark claims at launch are often vendor-reported.</div></div></div>`;
    LABS.forEach((l) => {
      h += `<h2 id="cn-${l.id}">${esc(l.name)}</h2><div class="meta-row"><span class="chip">${esc(l.city)}</span><span class="chip">${esc(l.founded)}</span></div><p>${esc(l.identity)}</p>
<div class="lineage">${l.nodes.map(([n, d, note, key]) => `<div class="node ${key ? "key" : ""}"><b>${esc(n)}</b><div class="d">${esc(d)}</div><div class="small">${esc(note)}</div></div>`).join("")}</div>
<h3>How it evolved</h3><ul>${l.how.map((x) => `<li>${x}</li>`).join("")}</ul><div class="callout break"><span class="label">The lesson</span>${esc(l.lesson)}</div>`;
    });
    h += `<h2>Other Chinese labs to know</h2><div class="grid2">${OTHERS.map(([t, d]) => `<div class="card"><h4>${esc(t)}</h4><div class="small">${esc(d)}</div></div>`).join("")}</div>
<h2>2026 Chinese flagships compared</h2><p class="small muted">From launch announcements and coverage; '—' means not disclosed in the sources used. Prices are per 1M input / output tokens.</p>
<div class="table-wrap"><table><thead><tr><th>Model</th><th>Lab</th><th>Date</th><th>Params</th><th>Context</th><th>Attention</th><th>Licence</th><th>Price</th></tr></thead><tbody>${COMPARE.map((r) => `<tr><td><b>${esc(r[0])}</b></td>${r.slice(1).map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    h += C.line({ title: "Parameter count of each lab's largest model over time", sub: "Total parameters (log scale) of the largest disclosed model per lab per year. Shows the jump to trillion-scale MoE in 2025–26.", logY: true, yLabel: "Total params", xmin: 2022.5, xmax: 2027, xstep: 1,
      series: [
        { name: "DeepSeek", points: [{ x: 2023.9, y: 67e9, label: "DeepSeek LLM 67B" }, { x: 2024.4, y: 236e9, label: "V2" }, { x: 2024.98, y: 671e9, label: "V3" }, { x: 2026.3, y: 1.6e12, label: "V4-Pro" }] },
        { name: "Qwen", points: [{ x: 2023.9, y: 72e9, label: "Qwen-72B" }, { x: 2025.3, y: 235e9, label: "Qwen3-235B" }, { x: 2025.7, y: 1e12, label: "Qwen3-Max (~1T)", note: "approximate" }, { x: 2026.9, y: 2.4e12, label: "Qwen4-Max" }] },
        { name: "Kimi", points: [{ x: 2025.5, y: 1e12, label: "K2" }, { x: 2026.5, y: 2.8e12, label: "K3" }] },
        { name: "GLM", points: [{ x: 2022.6, y: 130e9, label: "GLM-130B" }, { x: 2025.5, y: 355e9, label: "GLM-4.5" }, { x: 2026.1, y: 744e9, label: "GLM-5" }] },
        { name: "MiniMax", points: [{ x: 2025.05, y: 456e9, label: "MiniMax-01" }, { x: 2025.8, y: 230e9, label: "M2" }, { x: 2026.92, y: 2.74e12, label: "M4" }] },
      ] });
    h += `<h2>Try them yourself</h2><p>Most Chinese labs offer OpenAI-compatible APIs and open weights on Hugging Face and ModelScope. The same client code works; only the base URL and model name change.</p>` +
      ATLAS.codeBlock({ title: "One client, many Chinese providers", py: String.raw`
from openai import OpenAI
# Base URLs and model names change often: check each provider's docs before use.
providers = {
    "deepseek": ("https://api.deepseek.com", "deepseek-chat"),
    "qwen":     ("https://dashscope-intl.aliyuncs.com/compatible-mode/v1", "qwen-plus"),
    "kimi":     ("https://api.moonshot.ai/v1", "kimi-k2-turbo-preview"),
    "glm":      ("https://api.z.ai/api/paas/v4", "glm-4.6"),
    "minimax":  ("https://api.minimax.io/v1", "MiniMax-M2"),
}
def ask(provider, key, question):
    base, model = providers[provider]
    client = OpenAI(base_url=base, api_key=key)
    r = client.chat.completions.create(model=model, messages=[{"role": "user", "content": question}])
    return r.choices[0].message.content
`, rs: String.raw`
// Same idea in Rust with async-openai: point the client at another base URL.
// Cargo.toml: async-openai = "0.30", tokio = { version = "1", features = ["full"] }
use async_openai::{config::OpenAIConfig, Client, types::*};

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let cfg = OpenAIConfig::new()
        .with_api_base("https://api.deepseek.com")
        .with_api_key(std::env::var("DEEPSEEK_API_KEY")?);
    let client = Client::with_config(cfg);
    let req = CreateChatCompletionRequestArgs::default()
        .model("deepseek-chat")
        .messages([ChatCompletionRequestUserMessageArgs::default().content("Explain MLA in 2 lines").build()?.into()])
        .build()?;
    let resp = client.chat().create(req).await?;
    println!("{}", resp.choices[0].message.content.clone().unwrap_or_default());
    Ok(())
}
` }) + `<h2>Sources</h2><ul class="small">
<li><a href="https://arxiv.org/abs/2412.19437" target="_blank" rel="noopener">DeepSeek-V3 report</a> · <a href="https://arxiv.org/abs/2501.12948" target="_blank" rel="noopener">DeepSeek-R1</a> · <a href="https://www.aljazeera.com/amp/economy/2026/4/24/chinas-deepseek-unveils-latest-model-a-year-after-upending-global-tech" target="_blank" rel="noopener">Al Jazeera: DeepSeek V4</a> · <a href="https://heise.de/-11271628" target="_blank" rel="noopener">heise: V4 details</a></li>
<li><a href="https://arxiv.org/abs/2505.09388" target="_blank" rel="noopener">Qwen3 report</a> · <a href="https://www.alibabacloud.com/press-room/alibaba-unveils-qwen4-max" target="_blank" rel="noopener">Qwen4-Max</a> · <a href="https://www.alibabagroup.com/document-1960233590314762240" target="_blank" rel="noopener">Qwen3.5</a></li>
<li><a href="https://arxiv.org/abs/2507.20534" target="_blank" rel="noopener">Kimi K2 report</a> · <a href="https://rits.shanghai.nyu.edu/ai/moonshot-ai-releases-kimi-k2-6-with-256k-context-and-300-agent-swarms/" target="_blank" rel="noopener">Kimi K2.6</a> · <a href="https://siliconangle.com/chinas-moonshot-throws-gauntlet-kimi-k3-worlds-largest-open-weights-model" target="_blank" rel="noopener">Kimi K3</a></li>
<li><a href="https://rits.shanghai.nyu.edu/ai/glm-5-zhipu-ai-ships-a-744b-open-weight-frontier-model/" target="_blank" rel="noopener">GLM-5</a> · <a href="https://english.beijing.gov.cn/beijinginfo/sci/latesttrends/202607/t20260731_4803338.html" target="_blank" rel="noopener">GLM-5.2</a></li>
<li><a href="https://arxiv.org/abs/2501.08313" target="_blank" rel="noopener">MiniMax-01</a> · <a href="https://minimax.io/news/minimax-m25" target="_blank" rel="noopener">MiniMax M2.5</a> · <a href="https://braindetox.kr/en/posts/minimax_m4_million_token_multimodal_moe.html" target="_blank" rel="noopener">MiniMax M4</a></li></ul>`;
    return h;
  },
});
})();
