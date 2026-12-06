/* Subject: Python AI & ML packages, part 3 (Hugging Face, LLM SDKs, LangGraph/LlamaIndex, serving, MLOps tools, spaCy, OpenCV). */
(function () {
const R = String.raw;
const D = window.D;
const ex = (code, title) => ({ title: title || "Example (needs the library and, for APIs, a key; not run here)", py: code });
ATLAS.subj("python-ml").chapters.push(
  {
    id: "huggingface", title: "Hugging Face: transformers, tokenizers, datasets, PEFT and TRL",
    lead: "Load any open model from the Hub, tokenize, generate, fine-tune with LoRA and align with preference training.",
    sections: [
      { t: "The Hub and the library family", body: `<p>The <b>Hugging Face Hub</b> hosts models, datasets and demo apps (Spaces), each a git repository with weights (in <b>safetensors</b> format), a config and a model card. The Python libraries: <code>transformers</code> (model architectures and the <code>Auto*</code> loaders), <code>tokenizers</code> (fast Rust tokenizers), <code>datasets</code> (Arrow-backed datasets with streaming), <code>accelerate</code> (multi-GPU and mixed precision), <code>peft</code> (LoRA and other parameter-efficient fine-tuning), <code>trl</code> (SFT, DPO, GRPO trainers), <code>huggingface_hub</code> (download, upload, inference API) and <code>evaluate</code>.</p>`,
        diagram: D.flow([{ t: "Hub repo", s: "config + safetensors" }, { t: "AutoTokenizer", s: "text → ids", c: "acc" }, { t: "AutoModel…", s: "ids → logits", c: "vio" }, { t: "generate()", s: "decode loop", c: "alt" }, { t: "tokenizer.decode", s: "ids → text" }]), caption: "The path from a model name to generated text." },
      { t: "pipeline: the one-line start", code: ex(R`
from transformers import pipeline

clf = pipeline("sentiment-analysis")                       # downloads a default model
print(clf(["I love this library", "This is broken"]))
# [{'label': 'POSITIVE', 'score': 0.9998}, {'label': 'NEGATIVE', 'score': 0.9997}]

emb = pipeline("feature-extraction", model="sentence-transformers/all-MiniLM-L6-v2")
gen = pipeline("text-generation", model="Qwen/Qwen3-0.6B", device_map="auto")
print(gen([{"role": "user", "content": "Explain LoRA in one sentence."}], max_new_tokens=60))`) },
      { t: "Tokenizers: text to ids and back", body: `<p>A tokenizer splits text into subword <b>tokens</b> (BPE, WordPiece or SentencePiece), maps them to integer ids, and adds special tokens. For batches it <b>pads</b> to equal length and returns an <b>attention mask</b> (1 = real token, 0 = padding). Chat models need their <b>chat template</b>: <code>apply_chat_template</code> formats a list of messages with the exact role markers the model was trained on. Using the wrong template silently degrades quality.</p>`, code: ex(R`
from transformers import AutoTokenizer
tok = AutoTokenizer.from_pretrained("Qwen/Qwen3-0.6B")

enc = tok(["Hello world", "Tokenization splits words into pieces"], padding=True, return_tensors="pt")
print(enc["input_ids"].shape, enc["attention_mask"][0])
print(tok.convert_ids_to_tokens(enc["input_ids"][1]))
print(tok.decode(enc["input_ids"][1], skip_special_tokens=True))

messages = [{"role": "system", "content": "Be brief."}, {"role": "user", "content": "What is RAG?"}]
prompt = tok.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
print(prompt)            # the exact string the model expects, with its special role tokens`) },
      { t: "Loading a model and generating", body: `<p><code>AutoModelForCausalLM.from_pretrained</code> builds the architecture from the config and loads the weights. Pass <code>torch_dtype=torch.bfloat16</code> to halve memory and <code>device_map="auto"</code> to place layers on available GPUs. <code>generate</code> runs the decoding loop with your sampling settings. For quantised loading use <code>BitsAndBytesConfig</code> (4-bit) or pre-quantised GPTQ/AWQ checkpoints. For serving many users, use vLLM or SGLang instead of <code>generate</code> (see Serving).</p>`, code: ex(R`
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

name = "Qwen/Qwen3-0.6B"
tok = AutoTokenizer.from_pretrained(name)
model = AutoModelForCausalLM.from_pretrained(name, torch_dtype=torch.bfloat16, device_map="auto")

msgs = [{"role": "user", "content": "Give three uses of embeddings."}]
inputs = tok.apply_chat_template(msgs, add_generation_prompt=True, return_tensors="pt", return_dict=True).to(model.device)
with torch.inference_mode():
    out = model.generate(**inputs, max_new_tokens=200, do_sample=True, temperature=0.7, top_p=0.9)
new_tokens = out[0, inputs["input_ids"].shape[1]:]          # drop the prompt
print(tok.decode(new_tokens, skip_special_tokens=True))`) },
      { t: "datasets: load, map, split, stream", code: ex(R`
from datasets import load_dataset

ds = load_dataset("imdb")                         # DatasetDict with train/test splits
print(ds["train"][0]["text"][:80], ds["train"].features)

def tokenize(batch):
    return tok(batch["text"], truncation=True, max_length=256)
ds = ds.map(tokenize, batched=True, num_proc=4)  # cached on disk, multi-process
small = ds["train"].shuffle(seed=0).select(range(2000)).train_test_split(test_size=0.1)

local = load_dataset("json", data_files="train.jsonl", split="train")   # your own JSONL
web = load_dataset("HuggingFaceFW/fineweb-edu", split="train", streaming=True)  # no full download
print(next(iter(web))["text"][:100])`) },
      { t: "Fine-tuning with LoRA (PEFT) and TRL", body: `<p>Full fine-tuning updates every weight and needs huge memory. <b>LoRA</b> freezes the model and trains small low-rank matrices added to chosen layers (often under 1% of parameters), so a 7–8B model fits on one GPU; <b>QLoRA</b> also loads the frozen base in 4-bit. TRL's <code>SFTTrainer</code> does supervised fine-tuning on chat-formatted data, applying the chat template and masking. After SFT, preference methods (<code>DPOTrainer</code>) or RL (<code>GRPOTrainer</code> with reward functions) align behaviour. Merge the adapter into the base for deployment, or serve adapters dynamically.</p>`,
        diagram: D.raw(`<svg viewBox="0 0 520 170" role="img" aria-label="LoRA"><rect x="30" y="40" width="150" height="90" rx="8" class="dg-box"/><text x="105" y="78" class="dg-text" text-anchor="middle" dominant-baseline="middle">W (frozen)</text><text x="105" y="100" class="dg-sub" text-anchor="middle" dominant-baseline="middle">d × d</text>
<rect x="250" y="30" width="40" height="110" rx="6" class="dg-box acc"/><text x="270" y="85" class="dg-sub" text-anchor="middle" dominant-baseline="middle">B</text><rect x="300" y="65" width="110" height="40" rx="6" class="dg-box acc"/><text x="355" y="85" class="dg-sub" text-anchor="middle" dominant-baseline="middle">A (r × d)</text>
<text x="215" y="85" class="dg-text" text-anchor="middle" dominant-baseline="middle">+</text><text x="270" y="158" class="dg-sub" text-anchor="middle">trainable, r ≪ d</text>
<text x="460" y="85" class="dg-sub" text-anchor="middle" dominant-baseline="middle">W' = W + BA</text></svg>`), caption: "LoRA learns a low-rank update BA instead of changing W.", code: ex(R`
from datasets import load_dataset
from peft import LoraConfig
from trl import SFTConfig, SFTTrainer

train = load_dataset("json", data_files="chats.jsonl", split="train")   # {"messages": [...]} per line
peft_cfg = LoraConfig(r=16, lora_alpha=32, lora_dropout=0.05, target_modules="all-linear", task_type="CAUSAL_LM")
args = SFTConfig(output_dir="out", num_train_epochs=2, per_device_train_batch_size=4,
                 gradient_accumulation_steps=4, learning_rate=2e-4, bf16=True,
                 logging_steps=10, save_strategy="epoch")
trainer = SFTTrainer(model="Qwen/Qwen3-1.7B", train_dataset=train, args=args, peft_config=peft_cfg)
trainer.train()
trainer.model.print_trainable_parameters()      # e.g. trainable params: 17M || all params: 1.7B || 1.0%
trainer.save_model("out/adapter")
# later: model = AutoPeftModelForCausalLM.from_pretrained("out/adapter").merge_and_unload()`) },
      { t: "Embeddings with sentence-transformers", code: ex(R`
from sentence_transformers import SentenceTransformer
model = SentenceTransformer("BAAI/bge-small-en-v1.5")
docs = ["The cat sat on the mat.", "GPUs accelerate matrix multiplication.", "Felines like rugs."]
E = model.encode(docs, normalize_embeddings=True)          # (3, 384) numpy array
q = model.encode(["Where do cats sit?"], normalize_embeddings=True)
scores = (q @ E.T)[0]
print(sorted(zip(scores.round(3), docs), reverse=True)[:2])`) },
    ],
    pitfalls: ["Forgetting the chat template for chat models.", "Loading in float32 by default and running out of memory (pass torch_dtype).", "trust_remote_code=True on repos you have not reviewed (it runs their Python).", "Padding on the wrong side for decoder-only generation (use left padding for batched generation)."],
    recall: [["What does the attention mask mark?", "Real tokens (1) vs padding (0)."], ["Function that formats chat messages for a model?", "tokenizer.apply_chat_template."], ["What does LoRA train?", "Small low-rank matrices added to frozen weights."], ["TRL trainer for supervised chat fine-tuning?", "SFTTrainer."], ["Safe weight format on the Hub?", "safetensors."]],
  },
  {
    id: "llm-sdks", title: "LLM SDKs: calling hosted models, tools and structured output",
    lead: "The request/response shape every provider SDK shares: messages, streaming, tool calls, structured outputs, retries and cost.",
    sections: [
      { t: "The common shape", body: `<p>Hosted model APIs (Anthropic, OpenAI, Google Gemini, Mistral, DeepSeek, Qwen and others) follow the same pattern: a client created from an API key in the environment; a request with a <b>model id</b>, a list of <b>messages</b> (roles: system/user/assistant, plus tool results), a <b>max tokens</b> limit and options; a response with content blocks, a <b>stop reason</b> and <b>usage</b> (input and output token counts, which determine cost). The official SDKs add typed responses, automatic retries with backoff, timeouts, streaming helpers, async clients and typed errors. Learn one well; the others map almost one-to-one.</p>`,
        diagram: D.flow([{ t: "messages + tools", s: "request", c: "acc" }, { t: "model", s: "hosted API", c: "vio" }, { t: "content blocks", s: "text / tool_use" }, { t: "stop_reason + usage", s: "why it stopped, tokens", c: "alt" }]), caption: "One request, one response; your code loops when the model asks for tools." },
      { t: "A basic call and streaming (Anthropic Python SDK)", code: ex(R`
import anthropic
client = anthropic.Anthropic()          # reads ANTHROPIC_API_KEY (or a profile from: ant auth login)

msg = client.messages.create(
    model="claude-opus-5-5",
    max_tokens=1024,
    system="You are a concise ML tutor.",
    messages=[{"role": "user", "content": "Explain overfitting in two sentences."}],
)
print(msg.content[0].text)
print(msg.stop_reason, msg.usage.input_tokens, msg.usage.output_tokens)

# streaming: print text as it arrives, then get the full message
with client.messages.stream(
    model="claude-opus-5-5", max_tokens=2048,
    messages=[{"role": "user", "content": "Write a haiku about gradients."}],
) as stream:
    for text in stream.text_stream:
        print(text, end="", flush=True)
    final = stream.get_final_message()`) },
      { t: "Tool use: letting the model call your functions", body: `<p>You describe tools with a name, a description and a JSON Schema for the input. When the model wants one, it stops with <code>stop_reason == "tool_use"</code> and returns a <code>tool_use</code> block with the arguments. Your code runs the function and sends back a <code>tool_result</code> (matched by id) in the next user message, then calls the model again. Repeat until it stops for another reason. This loop is the core of every agent.</p>`,
        diagram: D.cycle(["call model with tools", "stop_reason = tool_use", "run your function", "send tool_result"], "agent loop", { label: "tool loop" }), caption: "The loop ends when the model answers instead of requesting a tool.", code: ex(R`
import anthropic, json
client = anthropic.Anthropic()

def get_price(model_name: str) -> str:
    return json.dumps({"model": model_name, "usd_per_million_input": 0.10})

tools = [{
    "name": "get_price",
    "description": "Look up the input price of a model by name.",
    "input_schema": {"type": "object", "properties": {"model_name": {"type": "string"}},
                     "required": ["model_name"], "additionalProperties": False},
    "strict": True,
}]
messages = [{"role": "user", "content": "What does small-model cost per million input tokens?"}]
while True:
    resp = client.messages.create(model="claude-opus-5-5", max_tokens=4096, tools=tools, messages=messages)
    if resp.stop_reason != "tool_use":
        break
    messages.append({"role": "assistant", "content": resp.content})
    results = [{"type": "tool_result", "tool_use_id": b.id, "content": get_price(**b.input)}
               for b in resp.content if b.type == "tool_use"]
    messages.append({"role": "user", "content": results})
print(next(b.text for b in resp.content if b.type == "text"))`) },
      { t: "Structured output with Pydantic", body: `<p>For extraction and classification you want JSON that matches a schema, not prose. Define a Pydantic model; SDKs can constrain the model's output to its JSON schema and parse it into a validated object. Even without SDK support, validate every model output with Pydantic and retry on failure. Below, the validation part runs locally.</p>`, code: R`
from typing import Literal
from pydantic import BaseModel, Field, ValidationError

class Ticket(BaseModel):
    category: Literal["billing", "bug", "feature", "other"]
    urgency: int = Field(ge=1, le=5)
    summary: str = Field(max_length=80)

print(list(Ticket.model_json_schema()["properties"]))

good = '{"category": "bug", "urgency": "4", "summary": "Export button does nothing on Safari"}'
t = Ticket.model_validate_json(good)
print(t.category, t.urgency, type(t.urgency).__name__)

bad = '{"category": "complaint", "urgency": 9, "summary": "x"}'
try:
    Ticket.model_validate_json(bad)
except ValidationError as e:
    print(e.error_count(), "errors:", [err["loc"][0] for err in e.errors()])

# With the Anthropic SDK the model output is constrained and parsed for you:
# resp = client.messages.parse(model="claude-opus-5-5", max_tokens=1024,
#                              messages=[{"role": "user", "content": email_text}],
#                              output_format=Ticket)
# ticket = resp.parsed_output`, output: R`
['category', 'urgency', 'summary']
bug 4 int
2 errors: ['category', 'urgency']` },
      { t: "Production habits for API calls", body: `<ul><li><b>Keys</b> from the environment or a secret manager; never in code or notebooks you share.</li><li><b>Timeouts and retries</b>: SDKs retry transient errors (429, 5xx) with backoff; set sensible timeouts; catch specific error classes (rate limit vs bad request).</li><li><b>Concurrency</b>: use the async client with a semaphore (Advanced Python: asyncio), or the <b>Batches API</b> for large offline jobs at lower cost.</li><li><b>Cost and latency</b>: log usage per request; reuse long stable prefixes with <b>prompt caching</b>; choose the smallest model that passes your evals; control reasoning depth where the API offers an effort setting.</li><li><b>Evaluate</b>: keep a fixed eval set and rerun it whenever you change the prompt, model or parameters.</li><li><b>Provider-agnostic code</b>: hide the SDK behind your own small interface (a Protocol), so swapping providers or adding a fake for tests is easy.</li></ul>` },
    ],
    pitfalls: ["Reading content[0].text without checking stop_reason (it may be a tool call, a refusal or a max-tokens cut-off).", "Dropping the assistant's tool_use message before sending tool results.", "Trusting model JSON without validation.", "Unbounded concurrency hitting rate limits."],
    recall: [["Which field tells you why generation stopped?", "stop_reason."], ["What do you send back after running a tool?", "A tool_result block with the matching tool_use_id, in a user message."], ["Library to validate structured output?", "Pydantic."], ["Cheaper way to run a large offline job?", "The Batches API."], ["Where do token counts come from?", "The response's usage field."]],
  },
  {
    id: "llm-frameworks", title: "LLM app frameworks: LangChain, LangGraph and LlamaIndex",
    lead: "What these frameworks give you (integrations, retrieval, stateful agent graphs) and when plain SDK code is better.",
    sections: [
      { t: "What each framework is for", body: `<table class="mini-table"><thead><tr><th>Framework</th><th>Core idea</th><th>Best at</th></tr></thead><tbody>
<tr><td>LangChain</td><td>Standard interfaces for chat models, prompts, retrievers, tools; many integrations</td><td>Swapping providers and vector stores, quick prototypes</td></tr>
<tr><td>LangGraph</td><td>Agents and workflows as a graph of nodes over shared state, with checkpoints</td><td>Controllable multi-step agents, human-in-the-loop, durable execution</td></tr>
<tr><td>LlamaIndex</td><td>Ingest, index and query your data</td><td>RAG pipelines: loaders, chunking, indexes, query engines</td></tr>
<tr><td>Others</td><td>Pydantic AI, DSPy, Haystack, provider agent SDKs</td><td>Typed agents, prompt optimisation, search pipelines</td></tr></tbody></table><p>Frameworks save time on integrations but add abstraction layers. For a simple chatbot or a single tool loop, plain SDK code (previous chapter) is often clearer. Reach for LangGraph when you need branching, loops, persistence, or human approval steps.</p>` },
      { t: "LangGraph: a stateful graph", body: `<p>You define a <b>state</b> (a TypedDict), <b>nodes</b> (functions that take the state and return updates), and <b>edges</b> (fixed or conditional) between them, then <code>compile</code> the graph. A <b>checkpointer</b> saves state after each step, so a run can pause for human input and resume, or recover after a crash.</p>`,
        diagram: D.flow([{ t: "START" }, { t: "retrieve", s: "node", c: "acc" }, { t: "grade docs", s: "conditional edge", c: "hi" }, { t: "generate", s: "node", c: "alt" }, { t: "END" }]), caption: "A small corrective-RAG graph: if retrieved documents are irrelevant, the edge could route to a web search node instead.", code: ex(R`
from typing import TypedDict
from langgraph.graph import StateGraph, START, END

class State(TypedDict):
    question: str
    docs: list[str]
    answer: str

def retrieve(state: State):
    return {"docs": search_index(state["question"])}           # your retriever

def route(state: State) -> str:
    return "generate" if state["docs"] else "fallback"

def generate(state: State):
    return {"answer": llm_answer(state["question"], state["docs"])}

def fallback(state: State):
    return {"answer": "I could not find that in the documents."}

g = StateGraph(State)
g.add_node("retrieve", retrieve); g.add_node("generate", generate); g.add_node("fallback", fallback)
g.add_edge(START, "retrieve")
g.add_conditional_edges("retrieve", route, {"generate": "generate", "fallback": "fallback"})
g.add_edge("generate", END); g.add_edge("fallback", END)
app = g.compile()
print(app.invoke({"question": "What is LoRA?", "docs": [], "answer": ""})["answer"])`) },
      { t: "LlamaIndex: RAG over your files in a few lines", code: ex(R`
from llama_index.core import VectorStoreIndex, SimpleDirectoryReader, Settings
from llama_index.core.node_parser import SentenceSplitter

docs = SimpleDirectoryReader("docs/").load_data()               # PDFs, md, txt...
Settings.node_parser = SentenceSplitter(chunk_size=512, chunk_overlap=64)
index = VectorStoreIndex.from_documents(docs)                    # embeds + stores chunks
engine = index.as_query_engine(similarity_top_k=4)
resp = engine.query("What were the main findings?")
print(resp)
for n in resp.source_nodes:                                      # citations
    print(n.score, n.node.metadata.get("file_name"))
index.storage_context.persist("index/")                          # save, reload later`) },
    ],
    pitfalls: ["Adopting a framework before you understand the underlying API calls.", "Pinning nothing: these libraries change quickly; lock versions.", "Hiding prompts inside abstractions so you cannot see what is sent; turn on tracing (LangSmith, Langfuse, OpenTelemetry)."],
    recall: [["Three parts of a LangGraph graph?", "State, nodes, edges (plus compile)."], ["What does a checkpointer enable?", "Pause/resume, human-in-the-loop and recovery from saved state."], ["LlamaIndex's main purpose?", "Ingesting and indexing data for retrieval (RAG)."]],
  },
  {
    id: "serving", title: "Serving models: FastAPI, vLLM, Streamlit and Gradio",
    lead: "Turn a model into an API or a demo: typed HTTP endpoints, high-throughput LLM inference servers and quick UIs.",
    sections: [
      { t: "FastAPI: typed HTTP APIs", body: `<p>FastAPI builds web APIs from type-hinted functions. Request bodies are Pydantic models (validated automatically, with 422 errors on bad input), path and query parameters come from the signature, <code>async def</code> endpoints handle many concurrent requests, and interactive docs appear at <code>/docs</code>. Load the model once at startup (lifespan), not per request. Run with <code>uvicorn app:app</code> or <code>fastapi run</code>.</p>`, code: R`
from contextlib import asynccontextmanager
from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from pydantic import BaseModel, Field

MODEL = {}

@asynccontextmanager
async def lifespan(app):
    MODEL["clf"] = lambda text: ("pos", 0.93) if "good" in text else ("neg", 0.71)   # load once
    yield
    MODEL.clear()

app = FastAPI(title="Sentiment API", lifespan=lifespan)

class Req(BaseModel):
    text: str = Field(min_length=1, max_length=5000)

class Resp(BaseModel):
    label: str
    score: float

@app.post("/predict", response_model=Resp)
async def predict(req: Req):
    label, score = MODEL["clf"](req.text)
    return Resp(label=label, score=score)

@app.get("/health")
async def health():
    if "clf" not in MODEL:
        raise HTTPException(503, "model not loaded")
    return {"status": "ok"}

with TestClient(app) as client:
    print(client.get("/health").json())
    print(client.post("/predict", json={"text": "a good movie"}).json())
    r = client.post("/predict", json={"text": ""})
    print(r.status_code, r.json()["detail"][0]["type"])`, output: R`
{'status': 'ok'}
{'label': 'pos', 'score': 0.93}
422 string_too_short` },
      { t: "vLLM: high-throughput LLM serving", body: `<p>Calling <code>model.generate</code> per request wastes the GPU. <b>vLLM</b> (and <b>SGLang</b>, TensorRT-LLM, TGI) use <b>continuous batching</b> (requests join and leave the running batch at every step), <b>PagedAttention</b> (KV cache stored in pages, so memory is not wasted), prefix caching, quantisation and tensor parallelism. <code>vllm serve</code> exposes an OpenAI-compatible HTTP API, so any OpenAI-style client can talk to your open model.</p>`, code: { title: "Example (needs a GPU; not run here)", tabs: [["Server (shell)", "sh", R`
pip install vllm
vllm serve Qwen/Qwen3-8B --max-model-len 32768 --gpu-memory-utilization 0.9 \
     --enable-prefix-caching --tensor-parallel-size 1
# then: curl localhost:8000/v1/chat/completions -H "Content-Type: application/json" \
#   -d '{"model": "Qwen/Qwen3-8B", "messages": [{"role": "user", "content": "Hi"}]}'`], ["Offline batch (Python)", "py", R`
from vllm import LLM, SamplingParams
llm = LLM(model="Qwen/Qwen3-8B")
params = SamplingParams(temperature=0.7, top_p=0.9, max_tokens=256)
prompts = [f"Summarise document {i}: ..." for i in range(1000)]
outputs = llm.generate(prompts, params)          # batched across the GPU automatically
print(outputs[0].outputs[0].text)`]] } },
      { t: "Streamlit and Gradio: demos in minutes", body: `<p><b>Streamlit</b> turns a Python script into a web app; the script reruns top to bottom on every interaction, with <code>st.session_state</code> for memory and <code>st.cache_resource</code> to load a model once. <b>Gradio</b> wraps a function with input and output components (<code>gr.Interface</code>, <code>gr.ChatInterface</code>) and can be hosted on Hugging Face Spaces. Both are for demos and internal tools; use FastAPI plus a real frontend for production products.</p>`, code: { title: "Example (run with streamlit run app.py / python app.py)", tabs: [["Streamlit chat", "py", R`
import streamlit as st
st.title("Docs assistant")
if "history" not in st.session_state:
    st.session_state.history = []
for role, text in st.session_state.history:
    st.chat_message(role).write(text)
if prompt := st.chat_input("Ask something"):
    st.chat_message("user").write(prompt)
    answer = rag_answer(prompt)                       # your function
    st.chat_message("assistant").write(answer)
    st.session_state.history += [("user", prompt), ("assistant", answer)]`], ["Gradio", "py", R`
import gradio as gr
def classify(text):
    return {"positive": 0.8, "negative": 0.2}
gr.Interface(fn=classify, inputs=gr.Textbox(lines=3), outputs=gr.Label()).launch()
# chat: gr.ChatInterface(fn=lambda msg, history: reply(msg)).launch()`]] } },
    ],
    pitfalls: ["Loading the model inside the request handler.", "Blocking CPU/GPU work inside async endpoints (offload it or use sync def, which FastAPI runs in a thread pool).", "Serving an LLM with a naive generate loop instead of a batching server."],
    recall: [["How does FastAPI validate request bodies?", "With Pydantic models from the type hints (422 on invalid input)."], ["Where should you load a model in FastAPI?", "Once at startup, in the lifespan handler."], ["Two key vLLM techniques?", "Continuous batching and PagedAttention."], ["What API does vllm serve expose?", "An OpenAI-compatible HTTP API."]],
  },
  {
    id: "mlops-libs", title: "Experiment tracking, tuning and scale: MLflow, Optuna, Ray, W&B",
    lead: "Record every run, search hyperparameters efficiently and scale work across cores and machines.",
    sections: [
      { t: "MLflow and Weights & Biases: tracking runs", body: `<p>Every training run should record its <b>parameters</b>, <b>metrics</b> over time, <b>artifacts</b> (model files, plots), code version and data version, so results are comparable and reproducible. <b>MLflow</b> (open source, self-hostable, also a model registry and LLM tracing) and <b>Weights &amp; Biases</b> (hosted, strong dashboards) are the common choices.</p>`, code: ex(R`
import mlflow
mlflow.set_experiment("churn-model")
with mlflow.start_run(run_name="lgbm-baseline"):
    mlflow.log_params({"num_leaves": 31, "learning_rate": 0.05})
    for epoch, auc in enumerate([0.81, 0.85, 0.87]):
        mlflow.log_metric("val_auc", auc, step=epoch)
    mlflow.log_artifact("confusion_matrix.png")
    mlflow.sklearn.log_model(model, name="model")
# mlflow ui  → compare runs in the browser

# Weights & Biases equivalent
# import wandb; run = wandb.init(project="churn", config={"lr": 0.05}); wandb.log({"val_auc": 0.87}); run.finish()`) },
      { t: "Optuna: smarter hyperparameter search", body: `<p>Grid search wastes trials. <b>Optuna</b> samples hyperparameters adaptively (TPE, a Bayesian method) based on earlier results and can <b>prune</b> unpromising trials early. You write an <code>objective(trial)</code> that suggests values, trains, and returns a score.</p>`, code: R`
import optuna
from sklearn.datasets import load_breast_cancer
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import cross_val_score
optuna.logging.set_verbosity(optuna.logging.WARNING)

X, y = load_breast_cancer(return_X_y=True)

def objective(trial):
    params = {
        "n_estimators": trial.suggest_int("n_estimators", 50, 300, step=50),
        "max_depth": trial.suggest_int("max_depth", 2, 12),
        "max_features": trial.suggest_float("max_features", 0.2, 1.0),
    }
    clf = RandomForestClassifier(**params, random_state=0, n_jobs=-1)
    return cross_val_score(clf, X, y, cv=3, scoring="roc_auc").mean()

study = optuna.create_study(direction="maximize", sampler=optuna.samplers.TPESampler(seed=0))
study.optimize(objective, n_trials=15)
print(len(study.trials), "trials; best AUC > 0.98:", study.best_value > 0.98)
print(sorted(study.best_params))`, output: R`
15 trials; best AUC > 0.98: True
['max_depth', 'max_features', 'n_estimators']` },
      { t: "Ray: scaling Python across cores and clusters", body: `<p><b>Ray</b> turns functions into distributed <b>tasks</b> (<code>@ray.remote</code>, <code>.remote()</code>, <code>ray.get</code>) and classes into stateful <b>actors</b>, scheduling them across CPUs and GPUs on one machine or a cluster. Libraries on top: Ray Data (distributed batch inference and preprocessing), Ray Train (distributed training), Ray Tune (hyperparameter search) and Ray Serve (model serving). vLLM uses Ray for multi-node inference.</p>`, code: ex(R`
import ray
ray.init()                                   # or ray.init(address="auto") on a cluster

@ray.remote(num_gpus=0)
def embed_shard(paths):
    return [len(open(p).read()) for p in paths]   # stand-in for real work

shards = [["a.txt"], ["b.txt"], ["c.txt"]]
futures = [embed_shard.remote(s) for s in shards]  # run in parallel
print(ray.get(futures))

@ray.remote
class Counter:                               # an actor keeps state
    def __init__(self): self.n = 0
    def add(self, k): self.n += k; return self.n
c = Counter.remote()
print(ray.get([c.add.remote(1) for _ in range(3)]))  # [1, 2, 3]`) },
    ],
    recall: [["Four things to log for every run?", "Parameters, metrics, artifacts, code/data versions."], ["What does Optuna's pruning do?", "Stops unpromising trials early."], ["Ray primitives for stateless and stateful work?", "Tasks (@ray.remote functions) and actors (@ray.remote classes)."]],
  },
  {
    id: "nlp-vision-libs", title: "Classic NLP and vision: spaCy, NLTK, regex and OpenCV",
    lead: "Fast, cheap, deterministic text and image processing that still belongs in AI pipelines alongside LLMs.",
    sections: [
      { t: "spaCy: production NLP pipelines", body: `<p>spaCy processes text through a pipeline (tokenizer, tagger, parser, named-entity recogniser, lemmatizer) and returns a <code>Doc</code> of <code>Token</code>s and entity <code>Span</code>s. It is fast and deterministic: ideal for pre-processing (sentence splitting for chunking, entity extraction for metadata, PII detection), and as a cheap first pass before an LLM. <code>nlp.pipe</code> processes many texts efficiently. NLTK is the older teaching toolkit (stopword lists, stemmers, corpora).</p>`, code: ex(R`
import spacy
nlp = spacy.load("en_core_web_sm")          # python -m spacy download en_core_web_sm
doc = nlp("Apple is opening an office in Bengaluru in March 2027 for 2,000 engineers.")
print([(ent.text, ent.label_) for ent in doc.ents])
# [('Apple', 'ORG'), ('Bengaluru', 'GPE'), ('March 2027', 'DATE'), ('2,000', 'CARDINAL')]
print([t.lemma_ for t in doc if not t.is_stop and t.is_alpha])
print([s.text for s in nlp("First sentence. Second one here.").sents])
for doc in nlp.pipe(texts, batch_size=256, n_process=4):   # fast over many docs
    ...`) },
      { t: "Regular expressions for cleaning and extraction", body: `<p>The <code>re</code> module is still the fastest tool for structured patterns: emails, URLs, IDs, numbers, and stripping markup. Compile patterns you reuse; use raw strings; prefer named groups for readability.</p>`, code: R`
import re
text = "Contact ops@acme.io or sales@acme.co.uk. Order #A-1042 shipped 2026-11-30, refund $49.99."
EMAIL = re.compile(r"[\w.+-]+@[\w-]+(?:\.[\w-]+)+")
ORDER = re.compile(r"#(?P<prefix>[A-Z])-(?P<num>\d+)")
print(EMAIL.findall(text))
m = ORDER.search(text); print(m.group("prefix"), int(m.group("num")))
print(re.findall(r"\$(\d+(?:\.\d{2})?)", text), re.findall(r"\d{4}-\d{2}-\d{2}", text))
print(EMAIL.sub("[EMAIL]", text)[:40])`, output: R`
['ops@acme.io', 'sales@acme.co.uk']
A 1042
['49.99'] ['2026-11-30']
Contact [EMAIL] or [EMAIL]. Order #A-104` },
      { t: "OpenCV and Pillow: images as arrays", body: `<p>An image is a NumPy array of shape (height, width, channels) with dtype uint8. <b>Pillow</b> opens, resizes and saves images; <b>OpenCV</b> (<code>cv2</code>) adds fast computer-vision operations: colour conversion (note OpenCV loads <b>BGR</b>, not RGB), resizing, blurring, edge detection, contours, video capture. Vision models expect specific preprocessing: resize, convert to float, normalise with the training mean/std, and reorder to (channels, height, width) for PyTorch; Hugging Face image processors do this for you.</p>`, code: R`
import numpy as np
img = np.zeros((4, 6, 3), dtype=np.uint8)        # H=4, W=6, RGB
img[:, :3] = [255, 0, 0]                          # left half red
print(img.shape, img.dtype, img[0, 0], img[0, 5])
gray = (img @ np.array([0.299, 0.587, 0.114])).astype(np.uint8)
print(gray.shape, gray[0, 0])
x = img.astype(np.float32) / 255.0
mean, std = np.array([0.485, 0.456, 0.406]), np.array([0.229, 0.224, 0.225])
x = ((x - mean) / std).transpose(2, 0, 1)         # HWC → CHW for PyTorch
print(x.shape, round(float(x[0, 0, 0]), 3))
# With OpenCV: img = cv2.imread("cat.jpg"); rgb = cv2.cvtColor(img, cv2.COLOR_BGR2RGB)
#              edges = cv2.Canny(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY), 100, 200)`, output: R`
(4, 6, 3) uint8 [255   0   0] [0 0 0]
(4, 6) 76
(3, 4, 6) 2.249` },
    ],
    recall: [["spaCy object holding processed text?", "Doc (with Tokens and entity Spans in doc.ents)."], ["Channel order when OpenCV reads an image?", "BGR."], ["PyTorch image tensor layout?", "(channels, height, width), usually batched as (N, C, H, W)."]],
  }
);
const s = ATLAS.subj("python-ml");
s.cheats.push(
  ["scikit-learn", "fit/predict/transform · Pipeline + ColumnTransformer · StratifiedKFold · GridSearchCV step__param · precision/recall/F1/PR-AUC"],
  ["Boosting", "LightGBM/XGBoost/CatBoost · many trees + small lr + early stopping on validation"],
  ["PyTorch", "tensor.to(device) · requires_grad/backward/.grad · nn.Module __init__/forward · Dataset/DataLoader · forward→loss→zero_grad→backward→step · state_dict"],
  ["TF/JAX", "Keras compile/fit · GradientTape · tf.function · jax grad/jit/vmap, pure functions"],
  ["Hugging Face", "AutoTokenizer/AutoModelForCausalLM · apply_chat_template · generate · datasets.map · LoRA (peft) · SFTTrainer (trl)"],
  ["LLM SDKs", "messages.create · stream · tools + tool_result loop · stop_reason · usage · Pydantic validation · batches · caching"],
  ["Frameworks & serving", "LangGraph state/nodes/edges · LlamaIndex index → query engine · FastAPI + Pydantic · vLLM serve · Streamlit/Gradio"],
  ["MLOps libs", "MLflow/W&B log params+metrics+artifacts · Optuna objective(trial) · Ray tasks/actors"]
);
s.projects.push(
  ["Fine-tune and serve", "LoRA-fine-tune a small open model on a JSONL chat dataset with TRL, evaluate before/after on a held-out set, merge the adapter, and serve it with vLLM behind a FastAPI endpoint."],
  ["Tabular model end to end", "Build a scikit-learn ColumnTransformer + LightGBM pipeline, tune it with Optuna, track runs in MLflow, and expose predictions with FastAPI."]
);
s.resources.push(
  ["scikit-learn user guide", "https://scikit-learn.org/stable/user_guide.html"],
  ["PyTorch tutorials", "https://docs.pytorch.org/tutorials/"],
  ["Hugging Face LLM course", "https://huggingface.co/learn/llm-course"],
  ["Claude API documentation", "https://platform.claude.com/docs"],
  ["LangGraph documentation", "https://langchain-ai.github.io/langgraph/"],
  ["vLLM documentation", "https://docs.vllm.ai/"],
  ["FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/"]
);
})();
