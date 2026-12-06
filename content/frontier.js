/* Frontier models as of December 2026 + lab lineages + state of the field. Facts checked against the sources listed at the bottom. */
(function () {
const esc = ATLAS.esc;

const NOW = [
  // [model, lab, released, open?, context, price in/out per 1M, notes]
  ["Claude Fable 5.2", "Anthropic (US)", "9 Nov 2026", "Closed", "1M (128K out)", "$8 / $40", "Top of several leaderboards in Nov 2026; adaptive thinking always on; Mythos 5.2 is the same model with fewer cyber/bio safeguards for verified orgs"],
  ["Claude Opus 5.5", "Anthropic (US)", "2026", "Closed", "1M", "—", "Tier below Fable; Opus 5 launched Jul 2026, Fable 5 in Jun 2026"],
  ["GPT-6.2 Astra", "OpenAI (US)", "17 Nov 2026", "Closed", "1.05M (128K out)", "$8 / $40", "Hardest coding/research tasks; reasoning effort low→max; GPT-6 Astra launched 3 Sep 2026"],
  ["GPT-6.2 Sol", "OpenAI (US)", "17 Nov 2026", "Closed", "1.05M", "$2 / $10", "Efficient everyday model, near-Astra on some coding evals at ~1/5 the cost"],
  ["Gemini 4 Neon", "Google (US)", "18 Nov 2026", "Closed", "1M", "$3 / $15", "Between Hydrogen and Carbon; claimed near-Carbon quality at lower cost"],
  ["Gemini 4 Carbon", "Google (US)", "10 Nov 2026", "Closed", "1M", "$4 / $20 (from Dec)", "Google's most capable reasoning model; computer use, code execution"],
  ["Gemini 4 Hydrogen", "Google (US)", "12 Nov 2026", "Closed", "1M", "$1.50 / $7.50", "Fast, cheap; replaces the Flash line; free API tier"],
  ["Qwen4-Max", "Alibaba (China)", "16 Nov 2026", "API-only", "1M", "$1.50 / $4.50", "2.4T total / ~71B active MoE, native vision; smaller Qwen4 open-weight models follow (e.g. Qwen4-35B-A3B, Dec 2026)"],
  ["MiniMax M4", "MiniMax (China)", "3 Dec 2026", "Open weights announced", "1M", "$0.80 / $3.10", "2.74T total / 66B active, natively multimodal, MiniMax Sparse Attention 2, KV offload to SSD"],
  ["Kimi K3", "Moonshot AI (China)", "16 Jul 2026", "Open weights", "—", "$3 / $15 ($0.30 cached)", "2.8T params, largest open-weight model at launch; long-running autonomous coding, vision-in-the-loop"],
  ["DeepSeek V4-Pro / V4.1-Flash", "DeepSeek (China)", "Apr 2026 / Oct 2026", "Open (MIT for V4.1-Flash)", "1M", "Pro $1.74 / $3.48; Flash $0.14 / $0.28", "1.6T Pro; hybrid/sparse attention; three thinking modes; optimised for Huawei Ascend and Cambricon"],
  ["GLM-5.2", "Z.ai / Zhipu (China)", "Jul 2026", "Open (MIT)", "1M", "—", "Strong open coding / long-horizon model; GLM-5 (Feb 2026) was 744B / 40B active with DeepSeek Sparse Attention"],
  ["Muse Spark (1.1)", "Meta (US)", "Apr 2026 (1.1 Jul)", "Closed at launch", "—", "—", "First model from Meta Superintelligence Labs after the Llama 4 reset"],
];

const LABS = [
  { lab: "OpenAI", nodes: [["GPT-1", "2018", "117M, generative pre-training"], ["GPT-2", "2019", "1.5B, zero-shot"], ["GPT-3", "2020", "175B, few-shot", true], ["Codex", "2021", "code"], ["InstructGPT / ChatGPT", "2022", "RLHF", true], ["GPT-4", "Mar 2023", "multimodal, closed report"], ["GPT-4o", "May 2024", "omni (voice/vision)"], ["o1", "Sep 2024", "reasoning via RL", true], ["o3 / o4-mini", "2025", "tools in reasoning"], ["gpt-oss", "Aug 2025", "open-weight 120B/20B"], ["GPT-5", "Aug 2025", "router: fast + thinking"], ["GPT-6 Astra", "Sep 2026", "'AGI era' launch"], ["GPT-6.2 Astra / Sol", "Nov 2026", "current frontier", true]] },
  { lab: "Google / DeepMind", nodes: [["Transformer", "2017", "invented here", true], ["BERT", "2018", "masked LM"], ["T5", "2019", "text-to-text"], ["PaLM", "2022", "540B"], ["Gemini 1.0", "Dec 2023", "natively multimodal"], ["Gemini 1.5", "Feb 2024", "1M context", true], ["Gemini 2.0 / 2.5", "2024–25", "thinking, agents"], ["Gemini 3", "Nov 2025", "frontier reasoning"], ["Gemini 3.1 Pro / 3.x Flash", "2026", "iterations"], ["Gemini 4 Argon", "Oct 2026", ""], ["Gemini 4 Carbon / Neon / Hydrogen", "Nov 2026", "current family", true]] },
  { lab: "Anthropic", nodes: [["Constitutional AI", "Dec 2022", "RLAIF", true], ["Claude 1 / 2", "2023", "100K context"], ["Claude 3 (Haiku/Sonnet/Opus)", "Mar 2024", "tiered family"], ["Claude 3.5 Sonnet + computer use", "2024", "first computer-use API", true], ["MCP", "Nov 2024", "open protocol", true], ["Claude 3.7 / Claude Code", "Feb 2025", "hybrid reasoning; coding agent"], ["Claude 4 / 4.5", "2025", "agentic coding"], ["Claude Fable 5 / Mythos 5", "Jun 2026", "new top tier"], ["Claude Opus 5", "Jul 2026", ""], ["Claude Fable 5.2 / Opus 5.5", "Nov 2026", "current", true]] },
  { lab: "Meta", nodes: [["PyTorch", "2016", "framework", true], ["LLaMA", "Feb 2023", "open weights wave", true], ["Llama 2", "Jul 2023", "commercial licence"], ["Llama 3 / 3.1 405B", "2024", "open GPT-4-class"], ["Llama 4", "Apr 2025", "MoE; weak reception"], ["Superintelligence Labs", "mid-2025", "reorganisation"], ["Muse Spark", "Apr 2026", "new flagship"]] },
  { lab: "xAI · Mistral · others", nodes: [["Mistral 7B / Mixtral", "2023", "open MoE (France)", true], ["Grok 1 (open weights)", "Mar 2024", "xAI"], ["Grok 3 / 4", "2025", "huge-compute training (Colossus)"], ["Magistral", "2025", "Mistral reasoning"], ["Others", "2026", "Cohere, AI21, Reka, Sarvam (India), TII Falcon (UAE), Sakana (Japan)"]] },
];

const THEMES = [
  ["Agents everywhere", "The main product shift of 2025–26: coding agents, browser/computer agents, deep research and multi-agent swarms. MCP standardised tools. Evaluation moved from Q&A benchmarks to long tasks (OSWorld, Terminal-Bench, FrontierSWE, GDPval, AutomationBench)."],
  ["Reasoning as a dial", "Every frontier API exposes effort levels; models think adaptively. RL compute is now a large share of training. Benchmarks like Humanity's Last Exam and FrontierMath saturate quickly."],
  ["Open vs closed", "The best closed models (Anthropic, OpenAI, Google) lead; DeepSeek itself estimated a ~3–6 month gap for V4. The strongest open weights are mostly Chinese (DeepSeek, Qwen, Kimi, GLM, MiniMax), plus OpenAI's gpt-oss and others. Some flagships are now API-only even from Chinese labs (Qwen4-Max)."],
  ["Prices fall, frontier prices hold", "Cost per unit of capability keeps dropping (V4-Flash at $0.28/M output) while top-tier models stay at ~$40/M output, with batch and cache discounts."],
  ["Compute and chips", "Multi-gigawatt data centres in the US; export controls on advanced GPUs push Chinese labs to Huawei Ascend and Cambricon, with models co-designed for them (DeepSeek V4, MiniMax M4 claims on Ascend 950DT, GLM on domestic chips)."],
  ["Long context is standard", "1M tokens is the default context of frontier models; the challenge is quality at length and cost, solved with sparse/hybrid attention and caching."],
  ["Safety and cyber", "Models are now rated 'Critical' for cybersecurity in OpenAI's framework (GPT-6.2), and Anthropic gates its least-restricted variant (Mythos 5.2) to verified organisations. Frontier safety frameworks, system cards and third-party evals are routine."],
  ["Regulation", "EU AI Act obligations for general-purpose AI models apply from August 2025; China requires labelling of AI-generated content (from September 2025) and model filing; the US relies largely on voluntary commitments and export controls. Check current rules for your market."],
];

ATLAS.page("frontier", {
  index: [{ t: "Frontier models, December 2026", s: "Current models", href: "#/frontier", body: NOW.map((r) => r.join(" ")).join(" ") }, { t: "State of the AI field in 2026", s: "Current themes", href: "#/frontier", body: THEMES.map((t) => t.join(" ")).join(" ") }].concat(LABS.map((l) => ({ t: l.lab + " model lineage", s: "Frontier labs", href: "#/frontier", body: l.nodes.map((n) => n.join(" ")).join(" ") }))),
  render() {
    let h = `<div class="crumbs">Beyond the timeline · last checked 6 Dec 2026</div><h1>Frontier models, December 2026</h1>
<p class="lede">Where the timeline ends up today. Use this page to understand which models exist, how each lab got here, and what the field is focused on right now. Specs and prices are from launch announcements and reputable coverage (sources at the bottom); vendor benchmark claims are not independently verified. The Chinese labs' full evolution is on the <a href="#/china">Chinese models</a> page.</p>
<h2>The current frontier at a glance</h2>
<div class="table-wrap"><table><thead><tr><th>Model</th><th>Lab</th><th>Released</th><th>Access</th><th>Context</th><th>Price in / out (per 1M tokens)</th><th>Notes</th></tr></thead><tbody>
${NOW.map((r) => `<tr><td><b>${esc(r[0])}</b></td>${r.slice(1).map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    h += C.bar({ title: "List price per 1M output tokens, frontier and near-frontier models (Dec 2026)", sub: "Lower is cheaper. Blue = US closed models; orange = Chinese models. Price is not quality: compare on your own evaluation set.", fmt: (v) => "$" + v, labelW: 220,
      colorBy: (it) => it.cn ? 2 : 1, legend: [["US labs", 1], ["Chinese labs", 2]],
      items: [
        { label: "Claude Fable 5.2", value: 40 }, { label: "GPT-6.2 Astra", value: 40 }, { label: "Gemini 4 Carbon", value: 20, note: "from 1 Dec" },
        { label: "Gemini 4 Neon", value: 15 }, { label: "Kimi K3", value: 15, cn: 1 }, { label: "GPT-6.2 Sol", value: 10 }, { label: "Gemini 4 Hydrogen", value: 7.5 },
        { label: "Qwen4-Max", value: 4.5, cn: 1 }, { label: "DeepSeek V4-Pro", value: 3.48, cn: 1 }, { label: "MiniMax M4", value: 3.1, cn: 1 },
        { label: "MiniMax M3.1-Flash", value: 0.6, cn: 1 }, { label: "DeepSeek V4-Flash", value: 0.28, cn: 1 },
      ] });
    h += `<h2>How each lab evolved</h2>`;
    LABS.forEach((l) => (h += `<h3>${esc(l.lab)}</h3><div class="lineage">${l.nodes.map(([n, d, note, key]) => `<div class="node ${key ? "key" : ""}"><b>${esc(n)}</b><div class="d">${esc(d)}</div><div class="small">${esc(note || "")}</div></div>`).join("")}</div>`));
    h += `<h2>What is happening in AI right now</h2><div class="grid2">${THEMES.map(([t, d]) => `<div class="card"><h4>${esc(t)}</h4><div class="small">${esc(d)}</div></div>`).join("")}</div>
<h2>How to read any new model announcement</h2>
<ol><li><b>Architecture:</b> dense or MoE? total vs active params? attention type? context? (see the <a href="#/m/frontier-arch-2026">2025–26 architecture milestone</a>)</li>
<li><b>Access:</b> open weights? licence? API price incl. cache and batch discounts?</li>
<li><b>Evidence:</b> which benchmarks, who ran them, what harness? Look for independent results (Artificial Analysis, LMArena, Epoch AI, SWE-bench Pro, ARC Prize).</li>
<li><b>Fit:</b> tool calling quality, latency, rate limits, data policies, regions.</li>
<li><b>Your eval:</b> run it on your own 30–100 task suite before switching.</li></ol>
<h2>Where to follow the field</h2><div class="grid3">
<div class="card"><h4>Papers & releases</h4><div class="small">arXiv cs.CL/cs.LG, Hugging Face Daily Papers and model hub, ModelScope (Chinese), lab blogs and tech reports.</div></div>
<div class="card"><h4>Independent evaluation</h4><div class="small">Artificial Analysis, LMArena, Epoch AI, SWE-bench, ARC Prize, Scale SEAL, Vals.ai.</div></div>
<div class="card"><h4>Newsletters & podcasts</h4><div class="small">The Batch (DeepLearning.AI), Import AI, Latent Space, Interconnects, ChinAI (Chinese AI in translation), Semianalysis (hardware).</div></div></div>
<h2>Sources for this page</h2><ul class="small">
<li><a href="https://tecadmin.net/november-2026-ai-model-releases/" target="_blank" rel="noopener">November 2026 AI model releases (TecAdmin)</a></li>
<li><a href="https://benchlm.ai/frontier-ai-models" target="_blank" rel="noopener">BenchLM frontier rankings, Dec 2026</a></li>
<li><a href="https://www.alibabacloud.com/press-room/alibaba-unveils-qwen4-max" target="_blank" rel="noopener">Alibaba: Qwen4-Max announcement</a></li>
<li><a href="https://braindetox.kr/en/posts/minimax_m4_million_token_multimodal_moe.html" target="_blank" rel="noopener">MiniMax-M4 overview</a></li>
<li><a href="https://siliconangle.com/chinas-moonshot-throws-gauntlet-kimi-k3-worlds-largest-open-weights-model" target="_blank" rel="noopener">SiliconANGLE: Kimi K3</a></li>
<li><a href="https://heise.de/-11271628" target="_blank" rel="noopener">heise: DeepSeek V4 (1.6T, pricing)</a> · <a href="https://thenextweb.com/news/deepseek-v4-pro-flash-launch-open-source" target="_blank" rel="noopener">TNW: V4-Pro and V4-Flash</a> · <a href="https://cryptobriefing.com/deepseek-v4-1-flash-update-openai-anthropic/" target="_blank" rel="noopener">V4.1-Flash update</a></li>
<li><a href="https://english.beijing.gov.cn/beijinginfo/sci/latesttrends/202607/t20260731_4803338.html" target="_blank" rel="noopener">Beijing gov: GLM-5.2</a> · <a href="https://rits.shanghai.nyu.edu/ai/glm-5-zhipu-ai-ships-a-744b-open-weight-frontier-model/" target="_blank" rel="noopener">GLM-5 overview</a></li>
<li><a href="https://www.axios.com/2026/09/03/openai-astra-gpt-6-agi-brockman" target="_blank" rel="noopener">Axios: GPT-6 Astra debut</a> · <a href="https://www.macrumors.com/2026/06/09/anthropic-fable-5/" target="_blank" rel="noopener">Claude Fable 5</a> · <a href="https://www.macrumors.com/2026/07/24/anthropic-opus-5/" target="_blank" rel="noopener">Claude Opus 5</a></li>
<li><a href="https://fortune.com/2026/04/08/meta-unveils-muse-spark-mark-zuckerberg-ai-push/" target="_blank" rel="noopener">Fortune: Meta Muse Spark</a></li></ul>`;
    return h;
  },
});
})();
