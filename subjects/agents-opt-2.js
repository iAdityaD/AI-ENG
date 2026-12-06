/* Agentic AI and optimization: deeper hands-on chapters (Milestone 5). Every Python example was run; outputs are real. */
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
const insA = mk("agents");
const insO = mk("optimization");

/* A deterministic stand-in for an LLM, reused by several agent examples so they run offline. */
const FAKE = R`
import json
class Block(dict):
    __getattr__ = dict.get
def text(t): return Block(type="text", text=t)
def tool(name, **inp):
    tool.n = getattr(tool, "n", 0) + 1
    return Block(type="tool_use", id=f"toolu_{tool.n:02d}", name=name, input=inp)
class Response:
    def __init__(self, content):
        self.content = content
        self.stop_reason = "tool_use" if any(b.type == "tool_use" for b in content) else "end_turn"
`;

/* ---------------------------------------------------------------- agents */
insA(null, {
  id: "ag-start", title: "Start here: from a chatbot to an agent, one step at a time",
  lead: "What changes when a model can call tools and loop: the ideas in plain language, then the smallest possible agent you can run without an API key.",
  sections: [
    { t: "Three levels of LLM application", body: `<ol><li><b>Single call</b>: prompt in, text out (summarise, classify, extract). Your code decides everything.</li>
<li><b>Workflow</b>: your code chains several model calls in a fixed order (retrieve, then draft, then check). Predictable and testable.</li>
<li><b>Agent</b>: the model decides which tool to call next, sees the result, and repeats until the task is done. Flexible for open-ended tasks, but less predictable, slower and more expensive.</li></ol>
<p>Rule of thumb: use the simplest level that works. Reach for an agent when the steps cannot be known in advance (debugging code, researching a question, operating a computer).</p>`,
      diagram: D.stack([{ t: "Single call: prompt → answer" }, { t: "Workflow: fixed chain of calls", c: "acc" }, { t: "Agent: model chooses tools in a loop", c: "vio" }, { t: "Multi-agent: agents delegating to agents", c: "alt" }], { label: "autonomy" }), caption: "Read bottom to top: more autonomy, more power, more things to control." },
    { t: "The ingredients", body: `<ul><li><b>Model</b>: decides what to do next.</li><li><b>Tools</b>: functions the model may call, each described by a name, a description and a JSON Schema for its input.</li><li><b>Loop</b>: your code calls the model, runs requested tools, feeds results back, and stops when the model gives a final answer or a limit is hit.</li><li><b>Context</b>: everything the model sees: instructions, conversation, tool results, memory.</li><li><b>Guard rails</b>: step limits, permissions, human approval for risky actions, logging.</li></ul>`,
      diagram: D.cycle([{ t: "model decides" }, { t: "tool call", c: "acc" }, { t: "your code runs it", c: "vio" }, { t: "result into context", c: "alt" }], "loop until done"), caption: "The agent loop." },
    { t: "The smallest agent", body: `<p>The "model" here is a stand-in function with fixed behaviour so the example runs offline and gives the same result every time. Its replies have the same shape as a real API response: a list of content blocks (text or tool_use) and a stop_reason. The next chapter swaps in a real model.</p>`, code: FAKE + R`
def fake_model(messages):                      # pretends to be the LLM
    last = messages[-1]["content"]
    if isinstance(last, str):                  # first turn: needs data, so ask for a tool
        return Response([text("I'll look up the price."), tool("get_price", item="A100 hour")])
    price = json.loads(last[0]["content"])["usd"]
    return Response([text(f"An A100 hour costs about {price} USD, so 10 hours is {10 * price:.2f} USD.")])

def get_price(item):                           # a real tool would query a database or API
    return json.dumps({"item": item, "usd": 1.89})

messages = [{"role": "user", "content": "How much do 10 A100 hours cost?"}]
for step in range(5):                          # always cap the steps
    resp = fake_model(messages)
    messages.append({"role": "assistant", "content": resp.content})
    if resp.stop_reason != "tool_use":
        break
    results = [{"type": "tool_result", "tool_use_id": b.id, "content": get_price(**b.input)}
               for b in resp.content if b.type == "tool_use"]
    messages.append({"role": "user", "content": results})
    print(f"step {step}: called", [b.name for b in resp.content if b.type == "tool_use"])
print("final:", resp.content[0].text)
print("messages in context:", len(messages))`, output: R`
step 0: called ['get_price']
final: An A100 hour costs about 1.89 USD, so 10 hours is 18.90 USD.
messages in context: 4` },
  ],
  recall: [["Workflow vs agent?", "Workflow: your code fixes the steps; agent: the model chooses the next step."], ["Three things a tool definition contains?", "Name, description, input JSON Schema."], ["How does the loop know to stop?", "The model's stop_reason is not tool_use (it answered), or a step limit is reached."], ["Where do tool results go?", "Back into the conversation as tool_result blocks in a user message."], ["When to prefer a workflow over an agent?", "When the steps are known in advance."]],
});

insA("loop", {
  id: "ag-loop-lab", title: "A production-shaped agent loop: tool registry, validation, errors and limits",
  lead: "Grow the minimal loop into one you could ship: tools registered with schemas, argument validation, errors returned to the model instead of crashing, parallel tool calls, and step and cost budgets.",
  sections: [
    { t: "A tool registry", body: `<p>Register each tool once with its schema and implementation. The registry produces the tool list for the API and dispatches calls. Validating arguments against the schema before running catches malformed calls; returning errors <i>to the model</i> (with <code>is_error</code>) lets it correct itself.</p>`,
      syntax: R`
@registry.tool("search_docs", "Search the docs. Use for product questions.",
               {"type": "object", "properties": {"query": {"type": "string"}}, "required": ["query"]})
def search_docs(query: str) -> str: ...`,
      code: FAKE + R`
class Registry:
    def __init__(self): self.tools = {}
    def tool(self, name, description, schema):
        def deco(fn):
            self.tools[name] = {"fn": fn, "spec": {"name": name, "description": description, "input_schema": schema}}
            return fn
        return deco
    def specs(self): return [t["spec"] for t in self.tools.values()]
    def call(self, block):
        t = self.tools.get(block.name)
        if t is None:
            return {"type": "tool_result", "tool_use_id": block.id, "is_error": True, "content": f"unknown tool {block.name}"}
        schema = t["spec"]["input_schema"]
        missing = [k for k in schema.get("required", []) if k not in block.input]
        if missing:
            return {"type": "tool_result", "tool_use_id": block.id, "is_error": True, "content": f"missing {missing}"}
        try:
            return {"type": "tool_result", "tool_use_id": block.id, "content": str(t["fn"](**block.input))}
        except Exception as e:                                  # never crash the loop on a tool error
            return {"type": "tool_result", "tool_use_id": block.id, "is_error": True, "content": f"{type(e).__name__}: {e}"}

reg = Registry()
@reg.tool("gpu_spec", "Memory in GB of a GPU model.", {"type": "object", "properties": {"gpu": {"type": "string"}}, "required": ["gpu"]})
def gpu_spec(gpu): return {"H100": 80, "A100": 80, "L4": 24}[gpu]
@reg.tool("calc", "Evaluate arithmetic.", {"type": "object", "properties": {"expr": {"type": "string"}}, "required": ["expr"]})
def calc(expr):
    if not set(expr) <= set("0123456789.+-*/() "): raise ValueError("only arithmetic allowed")
    return eval(expr)

script = iter([                                                  # what the fake model will do, turn by turn
    [text("Checking both GPUs."), tool("gpu_spec", gpu="H100"), tool("gpu_spec", gpu="L4")],   # parallel calls
    [tool("gpu_spec", gpu="B300")],                              # a mistake: unknown key
    [tool("calc")],                                              # a mistake: missing argument
    [tool("calc", expr="70 * 2 / 80")],
    [text("A 70B model in bf16 needs 140 GB: 2 H100s just for weights; L4s (24 GB) need 6 or more.")],
])
def model(messages, tools): return Response(next(script))

def run_agent(task, max_steps=8):
    messages, steps = [{"role": "user", "content": task}], 0
    while steps < max_steps:
        resp = model(messages, reg.specs()); steps += 1
        messages.append({"role": "assistant", "content": resp.content})
        if resp.stop_reason != "tool_use":
            return resp.content[-1].text, steps
        results = [reg.call(b) for b in resp.content if b.type == "tool_use"]
        for r in results:
            print(f"  step {steps}: {'ERROR ' if r.get('is_error') else ''}{r['content']}")
        messages.append({"role": "user", "content": results})
    return "stopped: step limit", steps

answer, steps = run_agent("How many GPUs to hold a 70B model in bf16?")
print(answer, f"({steps} model calls)")`, output: R`
  step 1: 80
  step 1: 24
  step 2: ERROR KeyError: 'B300'
  step 3: ERROR missing ['expr']
  step 4: 1.75
A 70B model in bf16 needs 140 GB: 2 H100s just for weights; L4s (24 GB) need 6 or more. (5 model calls)`,
      tip: "Errors like 'unknown key' and 'missing argument' are normal: models recover well when the error message says exactly what was wrong." },
    { t: "The same loop with a real model", body: `<p>Swap the fake model for the API. The loop does not change: call, check <code>stop_reason</code>, run tools, append results with matching ids, repeat. The SDKs also ship a tool runner that does this for you.</p>`, code: { title: "agent.py (Anthropic Python SDK)", py: R`
import anthropic
client = anthropic.Anthropic()            # uses ANTHROPIC_API_KEY or 'ant auth login' credentials

def model(messages, tools):
    return client.messages.create(
        model="claude-opus-5-5", max_tokens=4096,
        system="You are a capacity-planning assistant. Use tools for facts and arithmetic.",
        tools=tools, messages=messages,
    )
answer, steps = run_agent("How many GPUs to hold a 70B model in bf16?")` } },
    { t: "Budgets and limits", body: `<ul><li><b>Step limit</b>: stop after N model calls; report partial progress.</li><li><b>Token / cost budget</b>: sum <code>usage</code> from each response and stop when over budget.</li><li><b>Wall-clock timeout</b> per tool and overall.</li><li><b>Output size limits</b>: truncate huge tool results (and say so) so one call cannot flood the context.</li><li><b>Loop detection</b>: the same tool with the same arguments three times in a row usually means the agent is stuck.</li></ul>` },
  ],
  pitfalls: ["Raising exceptions from tools and crashing the loop instead of returning an error result.", "Forgetting to append the assistant message (with its tool_use blocks) before the tool results.", "No step or cost limit.", "Dumping 100k-token tool outputs into the context."],
  recall: [["Why return tool errors to the model?", "So it can correct its call and continue."], ["What flag marks a failed tool result?", "is_error: true."], ["Parallel tool calls appear how?", "Several tool_use blocks in one response; return all results in one user message."], ["Three budgets for an agent?", "Steps, tokens/cost, wall-clock time."], ["Sign of a stuck agent?", "Repeating the same tool call with the same arguments."]],
});

insA("tools-mcp", {
  id: "ag-mcp-lab", title: "MCP hands on: the protocol messages and your own server",
  lead: "The Model Context Protocol lets any agent use any tool server. See the JSON-RPC messages a client and server exchange, run a toy dispatcher, then write a real server with the Python SDK.",
  sections: [
    { t: "What MCP standardises", body: `<p>Without a standard, every agent framework needs its own integration for every service. <b>MCP</b> defines one protocol: a <b>server</b> exposes <b>tools</b> (functions), <b>resources</b> (readable data such as files) and <b>prompts</b> (templates); a <b>client</b> inside the agent host discovers and calls them. Messages are <b>JSON-RPC 2.0</b> over stdio (local servers) or Streamable HTTP (remote servers, usually with OAuth).</p>`,
      diagram: D.flow([{ t: "agent host", s: "IDE, chat app, your agent" }, { t: "MCP client", s: "one per server", c: "acc" }, { t: "JSON-RPC", s: "stdio or HTTP", c: "vio" }, { t: "MCP server", s: "tools · resources · prompts", c: "alt" }, { t: "real system", s: "GitHub, DB, files", c: "hi" }]), caption: "Write a server once; every MCP-capable agent can use it." },
    { t: "The messages", body: `<p>A session starts with <code>initialize</code> (exchange versions and capabilities), then the client lists tools and calls them. Below is a toy server dispatcher handling those requests, so you can see the exact shapes.</p>`, code: R`
import json
TOOLS = {
    "add_note": {"description": "Save a note.", "inputSchema": {"type": "object", "properties": {"text": {"type": "string"}}, "required": ["text"]}},
    "list_notes": {"description": "List saved notes.", "inputSchema": {"type": "object", "properties": {}}},
}
notes = []
def handle(req):
    m, p = req["method"], req.get("params", {})
    if m == "initialize":
        result = {"protocolVersion": p["protocolVersion"], "capabilities": {"tools": {}}, "serverInfo": {"name": "notes", "version": "0.1"}}
    elif m == "tools/list":
        result = {"tools": [{"name": n, **spec} for n, spec in TOOLS.items()]}
    elif m == "tools/call":
        if p["name"] == "add_note":
            notes.append(p["arguments"]["text"]); out = f"saved ({len(notes)} notes)"
        else:
            out = "\n".join(notes) or "(none)"
        result = {"content": [{"type": "text", "text": out}], "isError": False}
    else:
        return {"jsonrpc": "2.0", "id": req["id"], "error": {"code": -32601, "message": f"method not found: {m}"}}
    return {"jsonrpc": "2.0", "id": req["id"], "result": result}

session = [
    {"jsonrpc": "2.0", "id": 1, "method": "initialize", "params": {"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "demo", "version": "1"}}},
    {"jsonrpc": "2.0", "id": 2, "method": "tools/list"},
    {"jsonrpc": "2.0", "id": 3, "method": "tools/call", "params": {"name": "add_note", "arguments": {"text": "try MCP"}}},
    {"jsonrpc": "2.0", "id": 4, "method": "tools/call", "params": {"name": "list_notes", "arguments": {}}},
    {"jsonrpc": "2.0", "id": 5, "method": "resources/subscribe"},
]
for req in session:
    resp = handle(req)
    print("->", req["method"], "\n<-", json.dumps(resp.get("result", resp.get("error")))[:110])`, output: R`
-> initialize 
<- {"protocolVersion": "2025-06-18", "capabilities": {"tools": {}}, "serverInfo": {"name": "notes", "version": "0
-> tools/list 
<- {"tools": [{"name": "add_note", "description": "Save a note.", "inputSchema": {"type": "object", "properties":
-> tools/call 
<- {"content": [{"type": "text", "text": "saved (1 notes)"}], "isError": false}
-> tools/call 
<- {"content": [{"type": "text", "text": "try MCP"}], "isError": false}
-> resources/subscribe 
<- {"code": -32601, "message": "method not found: resources/subscribe"}`,
      tip: "The real protocol also sends an 'initialized' notification after initialize, and supports progress, cancellation, logging and server-initiated requests. The SDKs handle all of that." },
    { t: "A real server with the Python SDK", body: `<p>The official <code>mcp</code> package's <b>FastMCP</b> turns typed Python functions into tools: the docstring becomes the description and the type hints become the input schema. Run it over stdio and register it in any MCP client.</p>`, code: { title: "notes_server.py", py: R`
# pip install "mcp[cli]"
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("notes")
NOTES: list[str] = []

@mcp.tool()
def add_note(text: str) -> str:
    """Save a short note for later."""
    NOTES.append(text)
    return f"saved ({len(NOTES)} notes)"

@mcp.tool()
def search_notes(query: str, limit: int = 5) -> list[str]:
    """Return notes containing the query (case-insensitive)."""
    return [n for n in NOTES if query.lower() in n.lower()][:limit]

@mcp.resource("notes://all")
def all_notes() -> str:
    """Every note, one per line."""
    return "\n".join(NOTES)

if __name__ == "__main__":
    mcp.run()          # stdio transport; use mcp.run(transport="streamable-http") for a remote server

# Register with a client, for example Claude Code:
#   claude mcp add notes -- python notes_server.py
# Debug interactively:
#   mcp dev notes_server.py` } },
    { t: "Designing good tools", body: `<ul><li><b>Few, task-shaped tools</b> beat many thin API wrappers: <code>schedule_meeting</code> instead of <code>list_calendars</code> + <code>get_free_busy</code> + <code>create_event</code>.</li><li><b>Descriptions are prompts</b>: say when to use the tool, what each argument means, and give an example.</li><li><b>Return concise, meaningful output</b> (names, not opaque IDs; paginate; truncate with a note).</li><li><b>Make errors actionable</b>: "date must be YYYY-MM-DD" beats "400 Bad Request".</li><li><b>Least privilege</b>: separate read and write tools so hosts can require approval for writes.</li></ul>` },
  ],
  recall: [["Three things an MCP server can expose?", "Tools, resources, prompts."], ["Message format?", "JSON-RPC 2.0."], ["Two transports?", "stdio (local) and Streamable HTTP (remote)."], ["First request in a session?", "initialize."], ["Method to discover tools? to call one?", "tools/list; tools/call."], ["How does FastMCP build a tool's schema?", "From the function's type hints; the docstring becomes the description."]],
});

insA("context-memory", {
  id: "ag-memory-lab", title: "Context and memory lab: budgets, compaction and a memory store",
  lead: "Keep a long-running agent inside its context window: count and budget tokens, compact old turns into summaries, and store facts in an external memory it can search.",
  sections: [
    { t: "Why context management matters", body: `<p>Every model call re-sends the whole conversation. Long agent runs accumulate tool results until they hit the context limit, get slower and more expensive, and quality drops as relevant facts are buried ("context rot"). Strategies, from simplest: <b>trim</b> old tool results, <b>compact</b> old turns into a summary, keep <b>external memory</b> the agent reads and writes with tools, and hand subtasks to <b>sub-agents</b> with their own fresh context that return only a short result.</p>`,
      diagram: D.stack([{ t: "System prompt + tools (stable, cacheable)" }, { t: "Memory / summary of earlier work", c: "acc" }, { t: "Recent turns kept verbatim", c: "vio" }, { t: "Current task + latest tool results", c: "alt" }], { label: "context layout" }), caption: "Stable content first (so prompt caching works), freshest content last." },
    { t: "Budgeting and compaction", code: R`
import re
def n_tokens(text):                       # rough rule: ~4 characters per token for English
    return max(1, len(text) // 4)

def compact(messages, budget, keep_last=4, summarize=None):
    total = sum(n_tokens(m["content"]) for m in messages)
    if total <= budget:
        return messages, total, False
    head, old, recent = messages[:1], messages[1:-keep_last], messages[-keep_last:]
    summary = summarize(old)
    new = head + [{"role": "user", "content": "Summary of earlier work: " + summary}] + recent
    return new, sum(n_tokens(m["content"]) for m in new), True

def fake_summarize(msgs):                 # a real agent asks the model to summarise
    facts = [re.search(r"page \d+ says fact-\d+", m["content"]).group() for m in msgs if m["content"].startswith("RESULT")]
    return "; ".join(facts)

msgs = [{"role": "system", "content": "You are a research agent." * 5}]
for i in range(12):
    msgs.append({"role": "assistant", "content": f"call search(page {i})"})
    msgs.append({"role": "user", "content": f"RESULT: page {i} says fact-{i} " + "filler " * 120})
before = sum(n_tokens(m["content"]) for m in msgs)
msgs2, after, did = compact(msgs, budget=2000, summarize=fake_summarize)
print(f"before {before} tokens in {len(msgs)} messages")
print(f"after  {after} tokens in {len(msgs2)} messages, compacted={did}")
print(msgs2[1]["content"][:120] + "...")`, output: R`
before 2675 tokens in 25 messages
after  530 tokens in 6 messages, compacted=True
Summary of earlier work: page 0 says fact-0; page 1 says fact-1; page 2 says fact-2; page 3 says fact-3; page 4 says fac...`,
      tip: "Use the provider's token-counting endpoint or tokenizer for exact numbers, and leave headroom for the model's output." },
    { t: "An external memory store", body: `<p>Long-term memory lives outside the context: a file, a database or a vector store. Give the agent two tools, <code>remember(fact)</code> and <code>recall(query)</code>, and it can carry knowledge across sessions. Real systems use embeddings for recall and add timestamps, sources and deduplication.</p>`, code: R`
import math, re
from collections import Counter
STOP = {"the", "a", "in", "to", "is", "what", "which", "does", "do", "of"}
class Memory:
    def __init__(self): self.items = []
    def remember(self, fact, tags=()):
        if fact not in (i["fact"] for i in self.items):           # dedupe
            self.items.append({"fact": fact, "tags": set(tags)})
    def recall(self, query, k=2):
        q = Counter(w for w in re.findall(r"\w+", query.lower()) if w not in STOP)
        def score(item):
            words = Counter(re.findall(r"\w+", item["fact"].lower()))
            overlap = sum((q & words).values())
            return overlap / math.sqrt(len(words))
        ranked = sorted(self.items, key=score, reverse=True)
        return [i["fact"] for i in ranked[:k] if score(i) > 0]

mem = Memory()
mem.remember("The user prefers answers in metric units.", ["preference"])
mem.remember("Project Atlas deploys to the eu-west region.", ["project"])
mem.remember("The staging database is Postgres 17.", ["infra"])
mem.remember("The user prefers answers in metric units.")       # duplicate ignored
print(len(mem.items), "facts stored")
print(mem.recall("which region does atlas deploy to"))
print(mem.recall("what database is staging"))
print(mem.recall("weather in Paris"))`, output: R`
3 facts stored
['Project Atlas deploys to the eu-west region.']
['The staging database is Postgres 17.']
[]` },
    { t: "Sub-agents as context isolation", body: `<p>A research sub-agent may read 50 pages, but returns a 200-word answer: the parent's context only grows by the answer. That is the main reason multi-agent setups help on broad tasks. The cost is more total tokens, so use it when the subtask is large and separable.</p>` },
  ],
  recall: [["Why does a long agent run degrade?", "The context fills with stale tool output: slower, costlier, and relevant facts get buried."], ["Compaction?", "Replacing old turns with a summary while keeping recent turns verbatim."], ["Two memory tools to give an agent?", "remember (write) and recall (search)."], ["Why put stable content first?", "So prompt caching can reuse the prefix."], ["How do sub-agents save context?", "They do the heavy reading in their own context and return only a short result."]],
});

insA("patterns", {
  id: "ag-patterns-lab", title: "Agent patterns you can run: routing, plan-and-execute, reflection, orchestrator-workers",
  lead: "Four patterns that cover most real systems, each in a small runnable form with a stand-in model, so you can see the control flow before adding a real LLM.",
  sections: [
    { t: "Routing", body: `<p>Classify the request first, then send it to a specialised prompt, tool set or a cheaper/stronger model. Cuts cost and improves quality because each branch is simpler.</p>`, code: R`
def classify(q):                          # in practice: a small fast model or a classifier
    q = q.lower()
    if any(w in q for w in ("refund", "invoice", "charge")): return "billing"
    if any(w in q for w in ("error", "crash", "bug")): return "technical"
    return "general"
ROUTES = {"billing": ("small-model", ["lookup_invoice"]), "technical": ("large-model", ["search_docs", "run_diagnostics"]),
          "general": ("small-model", [])}
for q in ["I was charged twice", "The app crashes on start", "What are your hours?"]:
    route = classify(q); model, tools = ROUTES[route]
    print(f"{q:<28} -> {route:<9} model={model:<11} tools={tools}")`, output: R`
I was charged twice          -> billing   model=small-model tools=['lookup_invoice']
The app crashes on start     -> technical model=large-model tools=['search_docs', 'run_diagnostics']
What are your hours?         -> general   model=small-model tools=[]` },
    { t: "Plan-and-execute", body: `<p>One call writes a plan (a list of steps); the steps are then executed one by one (each possibly an agent loop), and the plan is revised if a step fails. Makes long tasks more reliable and the progress visible.</p>`, code: R`
def planner(goal):
    return ["collect GPU prices", "estimate hours needed", "compute total cost", "write recommendation"]
def execute(step, state):
    if step == "collect GPU prices": state["price"] = {"H100": 2.5, "A100": 1.9}
    elif step == "estimate hours needed": state["hours"] = {"H100": 100, "A100": 170}
    elif step == "compute total cost": state["cost"] = {g: state["price"][g] * state["hours"][g] for g in state["price"]}
    elif step == "write recommendation":
        best = min(state["cost"], key=state["cost"].get)
        state["answer"] = f"Use {best}: {state['cost'][best]:.0f} USD vs {max(state['cost'].values()):.0f} USD"
    return state
state = {}
for i, step in enumerate(planner("cheapest way to fine-tune"), 1):
    state = execute(step, state); print(f"[{i}/4] done: {step}")
print(state["answer"])`, output: R`
[1/4] done: collect GPU prices
[2/4] done: estimate hours needed
[3/4] done: compute total cost
[4/4] done: write recommendation
Use H100: 250 USD vs 323 USD` },
    { t: "Reflection (evaluator-optimizer)", body: `<p>A generator produces a draft; an evaluator checks it against explicit criteria and returns feedback; the generator revises. Stop when the checks pass or after N rounds. Works best when the criteria are concrete (tests pass, schema valid, word limit met).</p>`,
      diagram: D.cycle([{ t: "generate draft" }, { t: "evaluate vs criteria", c: "acc" }, { t: "feedback", c: "vio" }], "until pass or N rounds"), caption: "Concrete, checkable criteria make reflection effective.",
      code: R`
def generate(task, feedback):
    draft = "def area(r): return 3.14 * r * r"
    if "use math.pi" in feedback: draft = "import math\ndef area(r): return math.pi * r * r"
    if "reject negatives" in feedback:
        draft = "import math\ndef area(r):\n    if r < 0: raise ValueError('r < 0')\n    return math.pi * r * r"
    return draft
def evaluate(code):
    ns = {}; exec(code, ns); problems = []
    if abs(ns["area"](1) - 3.141592653589793) > 1e-12: problems.append("use math.pi")
    try: ns["area"](-1); problems.append("reject negatives")
    except ValueError: pass
    return problems
feedback = []
for rnd in range(1, 5):
    code = generate("circle area", feedback)
    problems = evaluate(code)
    print(f"round {rnd}: problems={problems}")
    if not problems: break
    feedback += problems
print(code)`, output: R`
round 1: problems=['use math.pi', 'reject negatives']
round 2: problems=[]
import math
def area(r):
    if r < 0: raise ValueError('r < 0')
    return math.pi * r * r` },
    { t: "Orchestrator-workers", body: `<p>An orchestrator splits a broad task into independent subtasks, runs worker agents in parallel (each with its own context), and synthesises their results. Good for research across many sources or changes across many files; costly in tokens.</p>`, code: R`
import asyncio
async def worker(topic):
    await asyncio.sleep(0.01 * len(topic))           # pretend: search + read + summarise
    return f"{topic}: {len(topic)} key findings"
async def orchestrator(question):
    subtasks = ["pricing", "latency benchmarks", "licensing", "community"]
    results = await asyncio.gather(*(worker(t) for t in subtasks))      # parallel, isolated contexts
    return f"Answer to '{question}' synthesised from {len(results)} workers:\n  " + "\n  ".join(results)
print(asyncio.run(orchestrator("Which open model should we adopt?")))`, output: R`
Answer to 'Which open model should we adopt?' synthesised from 4 workers:
  pricing: 7 key findings
  latency benchmarks: 18 key findings
  licensing: 9 key findings
  community: 9 key findings` },
  ],
  recall: [["Routing does what?", "Classifies a request and sends it to a specialised prompt, tool set or model."], ["Plan-and-execute?", "Write a plan, execute steps one by one, revise on failure."], ["What makes reflection work well?", "Concrete, checkable evaluation criteria."], ["Orchestrator-workers trade-off?", "Parallel, isolated contexts for broad tasks, at higher token cost."], ["Pattern for a support bot with billing vs tech questions?", "Routing."]],
});

insA("eval-safety", {
  id: "ag-eval-lab", title: "Evaluating agents: tasks, graders and metrics you can compute",
  lead: "Build a small evaluation harness: define tasks with checkable outcomes, run the agent several times, and report success rate, pass@k, steps, cost and failure categories.",
  sections: [
    { t: "What to measure", body: `<ul><li><b>Outcome</b>: did the task succeed? Prefer programmatic checks (tests pass, the database has the right row, the answer matches) over judging the text.</li><li><b>Reliability</b>: agents are stochastic, so run each task several times: <b>pass@k</b> (at least one success in k tries) and <b>pass^k</b> (all k succeed, what users experience).</li><li><b>Efficiency</b>: steps, tokens, cost, latency.</li><li><b>Trajectory quality</b>: wrong tools, loops, unsafe actions attempted.</li><li><b>LLM-as-judge</b> for open-ended outputs, with a rubric and calibration against human labels.</li></ul>`,
      diagram: D.flow([{ t: "task set", s: "inputs + checks" }, { t: "run agent × k", s: "log trajectories", c: "acc" }, { t: "grade", s: "code checks, judge", c: "vio" }, { t: "metrics", s: "pass@k, cost, steps", c: "alt" }, { t: "failure review", s: "categorise, fix", c: "hi" }]), caption: "Evaluation is a loop: read failures, fix, re-run." },
    { t: "A harness", code: R`
import random, statistics
from math import comb
TASKS = [
    {"id": "sum", "difficulty": 0.95, "check": lambda out: out == 42},
    {"id": "parse", "difficulty": 0.75, "check": lambda out: out == 42},
    {"id": "multi-step", "difficulty": 0.45, "check": lambda out: out == 42},
    {"id": "hard", "difficulty": 0.15, "check": lambda out: out == 42},
]
def agent(task, rng):                       # stand-in: succeeds with the task's probability
    steps = rng.randint(2, 9)
    ok = rng.random() < task["difficulty"]
    failure = None if ok else rng.choice(["wrong tool", "gave up", "loop", "bad final answer"])
    return {"output": 42 if ok else None, "steps": steps, "tokens": steps * 1800, "failure": failure}

def pass_at_k(n, c, k):                     # unbiased estimator: P(at least one of k samples passes)
    return 1.0 if n - c < k else 1 - comb(n - c, k) / comb(n, k)

rng, n = random.Random(7), 10
failures = {}
print(f"{'task':<11}{'success':>8}{'pass@3':>8}{'pass^3':>8}{'avg steps':>11}")
for t in TASKS:
    runs = [agent(t, rng) for _ in range(n)]
    c = sum(t["check"](r["output"]) for r in runs)
    p = c / n
    for r in runs:
        if r["failure"]: failures[r["failure"]] = failures.get(r["failure"], 0) + 1
    print(f"{t['id']:<11}{p:>8.1f}{pass_at_k(n, c, 3):>8.2f}{p ** 3:>8.2f}{statistics.mean(r['steps'] for r in runs):>11.1f}")
print("failure categories:", dict(sorted(failures.items(), key=lambda kv: -kv[1])))`, output: R`
task        success  pass@3  pass^3  avg steps
sum             1.0    1.00    1.00        5.2
parse           1.0    1.00    1.00        4.6
multi-step      0.5    0.92    0.12        6.2
hard            0.2    0.53    0.01        4.6
failure categories: {'bad final answer': 7, 'loop': 5, 'gave up': 1}`,
      tip: "pass^k drops fast: a task solved 75% of the time succeeds three times in a row only about 42% of the time. Users notice pass^k." },
    { t: "Making evals trustworthy", body: `<ul><li>Start with 20–50 real tasks from actual usage, including failures you have seen; grow from there.</li><li>Check the grader: a buggy check silently reports wrong numbers. Read some passing and failing transcripts by hand.</li><li>Isolate runs: fresh environment per trial so one run cannot affect another.</li><li>Track evals over time in CI; a model, prompt or tool change must not regress them.</li><li>Report cost and latency next to success: a 2% gain that triples cost may not be worth it.</li></ul>` },
  ],
  recall: [["pass@k vs pass^k?", "pass@k: at least one of k tries succeeds; pass^k: all k succeed."], ["Why programmatic checks?", "They are objective, cheap and repeatable compared with judging text."], ["Why run each task several times?", "Agents are stochastic; one run is noisy."], ["What should you read besides the metrics?", "Failure transcripts, categorised."], ["Typical size of a first agent eval set?", "20–50 real tasks."]],
});

/* ---------------------------------------------------------------- optimization */
insO("gd", {
  id: "opt-gd-lab", title: "Gradient descent lab: learning rates, conditioning and noise",
  lead: "Run gradient descent on simple functions and watch it converge, crawl, oscillate or diverge, and see why mini-batch noise and badly scaled features matter.",
  sections: [
    { t: "One dimension: the learning rate", body: `<p>Minimise f(x) = x² (gradient 2x). Update: x ← x − η·2x = (1 − 2η)x. If 0 &lt; η &lt; 1 the factor |1 − 2η| is below 1 and x shrinks to 0; at η = 0.5 it jumps to the minimum in one step; above 1 the factor exceeds 1 and it <b>diverges</b>. In general, for curvature L (the largest second derivative), the step size must be below 2/L.</p>`, code: R`
def gd(lr, x=5.0, steps=8):
    path = [x]
    for _ in range(steps):
        x = x - lr * 2 * x
        path.append(round(x, 3))
    return path
for lr in [0.01, 0.1, 0.5, 0.9, 1.1]:
    print(f"lr={lr:<4} {gd(lr)}")`, output: R`
lr=0.01 [5.0, 4.9, 4.802, 4.706, 4.612, 4.52, 4.429, 4.341, 4.254]
lr=0.1  [5.0, 4.0, 3.2, 2.56, 2.048, 1.638, 1.311, 1.049, 0.839]
lr=0.5  [5.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0]
lr=0.9  [5.0, -4.0, 3.2, -2.56, 2.048, -1.638, 1.311, -1.049, 0.839]
lr=1.1  [5.0, -6.0, 7.2, -8.64, 10.368, -12.442, 14.93, -17.916, 21.499]` },
    { t: "Two dimensions: ill-conditioning", body: `<p>For f(x, y) = ½(x² + κy²) the curvature is 1 along x and κ along y. The learning rate must be small enough for the steep y direction (below 2/κ), so progress along the shallow x direction is slow: the <b>condition number</b> κ sets how many steps you need. This is why we normalise inputs, use normalisation layers, and use adaptive optimisers like Adam.</p>`,
      diagram: D.raw('<svg viewBox="0 0 560 200" role="img" aria-label="zig-zag on elongated valley"><ellipse cx="280" cy="100" rx="250" ry="40" fill="none" stroke="var(--border)"/><ellipse cx="280" cy="100" rx="170" ry="26" fill="none" stroke="var(--border)"/><ellipse cx="280" cy="100" rx="80" ry="12" fill="none" stroke="var(--border)"/><polyline points="40,75 70,128 100,74 130,126 160,76 190,122 220,80 250,116" fill="none" stroke="var(--hl)" stroke-width="2.5"/><circle cx="280" cy="100" r="5" fill="var(--good)"/><text x="280" y="175" text-anchor="middle" class="dg-sub">steep in y, shallow in x: gradient descent zig-zags and crawls toward the minimum</text></svg>'), caption: "An elongated valley: high condition number.",
      code: R`
import numpy as np
def steps_to_converge(kappa, tol=1e-6, max_steps=100_000):
    lr = 1.0 / kappa                          # a safe step for the steep direction
    p = np.array([1.0, 1.0])
    for t in range(1, max_steps + 1):
        grad = np.array([p[0], kappa * p[1]])
        p = p - lr * grad
        if np.linalg.norm(p) < tol:
            return t
    return max_steps
for kappa in [1, 10, 100, 1000]:
    print(f"condition number {kappa:>5}: {steps_to_converge(kappa):>6} steps")`, output: R`
condition number     1:      1 steps
condition number    10:    132 steps
condition number   100:   1375 steps
condition number  1000:  13809 steps` },
    { t: "Feature scaling fixes conditioning", body: `<p>Linear regression with one feature in metres and another in millimetres has a terribly conditioned loss. Standardising features (zero mean, unit variance) makes the valley round and gradient descent fast.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(0)
X = np.c_[rng.normal(0, 1, 500), rng.normal(0, 1000, 500)]          # second feature 1000x larger
y = X @ np.array([2.0, 0.003]) + rng.normal(0, 0.1, 500)
def fit(X, y, steps=2000):
    H = X.T @ X / len(X)
    lr = 1.0 / np.linalg.eigvalsh(H).max()                            # safe step for this problem
    w = np.zeros(X.shape[1])
    for _ in range(steps):
        w -= lr * X.T @ (X @ w - y) / len(X)
    return np.mean((X @ w - y) ** 2), np.linalg.cond(H)
mse_raw, cond_raw = fit(X, y)
Xs = (X - X.mean(0)) / X.std(0)
mse_std, cond_std = fit(Xs, y - y.mean())
print(f"raw features:          condition {cond_raw:12.0f}  MSE after 2000 steps {mse_raw:.4f}")
print(f"standardised features: condition {cond_std:12.2f}  MSE after 2000 steps {mse_std:.4f}")`, output: R`
raw features:          condition       860461  MSE after 2000 steps 4.1132
standardised features: condition         1.01  MSE after 2000 steps 0.0102` },
    { t: "Mini-batches and noise", body: `<p>Full-batch gradients are exact but expensive. A mini-batch gradient is an unbiased but noisy estimate; its standard deviation shrinks like 1/√B. Noise lets SGD make many cheap updates and can help escape sharp minima, but near the optimum it causes jitter, which is why learning rates are decayed.</p>`, code: R`
import numpy as np
rng = np.random.default_rng(1)
X = rng.normal(size=(10_000, 1)); y = 3 * X[:, 0] + rng.normal(0, 1, 10_000)
w = 0.0
full = np.mean(2 * (w * X[:, 0] - y) * X[:, 0])
for B in [1, 16, 256, 4096]:
    grads = []
    for _ in range(300):
        idx = rng.integers(0, len(X), B)
        grads.append(np.mean(2 * (w * X[idx, 0] - y[idx]) * X[idx, 0]))
    print(f"batch {B:>4}: mean grad {np.mean(grads):6.2f} (full {full:.2f}), std {np.std(grads):5.2f}")`, output: R`
batch    1: mean grad  -6.81 (full -6.05), std  9.87
batch   16: mean grad  -6.09 (full -6.05), std  2.18
batch  256: mean grad  -6.02 (full -6.05), std  0.57
batch 4096: mean grad  -6.04 (full -6.05), std  0.14` },
  ],
  pitfalls: ["Tuning everything else before the learning rate: it is the single most important hyperparameter.", "Unscaled input features.", "Reading one noisy mini-batch loss as a trend; smooth the curve."],
  recall: [["Stability limit for GD step size with curvature L?", "η < 2/L."], ["What does the condition number control?", "How slowly GD converges along shallow directions relative to steep ones."], ["Cheap fix for bad conditioning in linear models?", "Standardise features."], ["How does mini-batch gradient noise scale with batch size B?", "Standard deviation ∝ 1/√B."], ["Why decay the learning rate?", "To reduce jitter from gradient noise near the optimum."]],
});

insO("momentum-adam", {
  id: "opt-adam-scratch", title: "Momentum, RMSProp and Adam from scratch, checked against PyTorch",
  lead: "Implement the three optimisers in a few lines of NumPy, race them on the Rosenbrock valley, and confirm your Adam matches torch.optim.Adam to many decimal places.",
  sections: [
    { t: "The update rules", body: `<p>With gradient g at step t:</p><ul><li><b>Momentum</b>: v ← βv + g; θ ← θ − ηv. Accumulates velocity along consistent directions and damps zig-zags.</li><li><b>RMSProp</b>: s ← ρs + (1−ρ)g²; θ ← θ − ηg/(√s + ε). Divides by a running RMS of the gradient so every parameter gets a similar step size.</li><li><b>Adam</b>: m ← β₁m + (1−β₁)g; v ← β₂v + (1−β₂)g²; bias-correct m̂ = m/(1−β₁ᵗ), v̂ = v/(1−β₂ᵗ); θ ← θ − η m̂/(√v̂ + ε). Momentum plus per-parameter scaling.</li><li><b>AdamW</b>: Adam plus decoupled weight decay θ ← θ − ηλθ applied separately from the adaptive step.</li></ul>`,
      syntax: R`
m = b1 * m + (1 - b1) * g
v = b2 * v + (1 - b2) * g**2
m_hat = m / (1 - b1**t);  v_hat = v / (1 - b2**t)
theta -= lr * m_hat / (sqrt(v_hat) + eps)
theta -= lr * weight_decay * theta          # AdamW`, lang: "py" },
    { t: "Race on the Rosenbrock function", body: `<p>Rosenbrock f(x, y) = (1 − x)² + 100(y − x²)² has a long, curved, narrow valley with the minimum at (1, 1): a classic hard case for plain gradient descent.</p>`, code: R`
import numpy as np
f = lambda p: (1 - p[0]) ** 2 + 100 * (p[1] - p[0] ** 2) ** 2
grad = lambda p: np.array([-2 * (1 - p[0]) - 400 * p[0] * (p[1] - p[0] ** 2), 200 * (p[1] - p[0] ** 2)])

def sgd(p, g, s, lr=1e-3): return p - lr * g
def momentum(p, g, s, lr=1e-3, beta=0.9):
    s["v"] = beta * s.get("v", 0) + g; return p - lr * s["v"]
def rmsprop(p, g, s, lr=1e-2, rho=0.9, eps=1e-8):
    s["s"] = rho * s.get("s", 0) + (1 - rho) * g ** 2; return p - lr * g / (np.sqrt(s["s"]) + eps)
def adam(p, g, s, lr=2e-2, b1=0.9, b2=0.999, eps=1e-8):
    s["t"] = s.get("t", 0) + 1
    s["m"] = b1 * s.get("m", 0) + (1 - b1) * g
    s["v"] = b2 * s.get("v", 0) + (1 - b2) * g ** 2
    mh, vh = s["m"] / (1 - b1 ** s["t"]), s["v"] / (1 - b2 ** s["t"])
    return p - lr * mh / (np.sqrt(vh) + eps)

for name, step in [("SGD", sgd), ("momentum", momentum), ("RMSProp", rmsprop), ("Adam", adam)]:
    p, state = np.array([-1.5, 2.0]), {}
    for t in range(1, 5001):
        p = step(p, grad(p), state)
        if f(p) < 1e-4: break
    print(f"{name:<9} steps={t:>5}  final f={f(p):.2e}  at ({p[0]:.3f}, {p[1]:.3f})")`, output: R`
SGD       steps= 5000  final f=6.51e-03  at (0.919, 0.845)
momentum  steps=  934  final f=9.93e-05  at (0.990, 0.980)
RMSProp   steps= 5000  final f=2.25e-02  at (0.979, 0.973)
Adam      steps= 1839  final f=9.96e-05  at (0.990, 0.980)`,
      tip: "Rankings on toy functions do not transfer directly to deep networks, but the behaviours do: plain SGD crawls along valleys, momentum speeds up, adaptive methods rescale per direction." },
    { t: "Check against PyTorch", body: `<p>The best way to know your implementation is right: run the same steps as the library and compare.</p>`, code: R`
import numpy as np, torch
torch.manual_seed(0)
w0 = torch.randn(5, dtype=torch.float64)
grads = [torch.randn(5, dtype=torch.float64) for _ in range(20)]

w = w0.clone().requires_grad_(True)
opt = torch.optim.AdamW([w], lr=0.01, betas=(0.9, 0.999), eps=1e-8, weight_decay=0.1)
for g in grads:
    opt.zero_grad(); w.grad = g.clone(); opt.step()

theta, m, v = w0.numpy().copy(), np.zeros(5), np.zeros(5)
lr, b1, b2, eps, wd = 0.01, 0.9, 0.999, 1e-8, 0.1
for t, g in enumerate(grads, 1):
    g = g.numpy()
    theta -= lr * wd * theta                                  # decoupled weight decay (AdamW)
    m = b1 * m + (1 - b1) * g; v = b2 * v + (1 - b2) * g ** 2
    theta -= lr * (m / (1 - b1 ** t)) / (np.sqrt(v / (1 - b2 ** t)) + eps)
print("max difference vs torch.optim.AdamW:", f"{np.abs(theta - w.detach().numpy()).max():.1e}")`, output: R`
max difference vs torch.optim.AdamW: 1.1e-16` },
    { t: "Memory cost", body: `<p>Momentum stores one extra value per parameter; Adam stores two (m and v), usually in fp32. For a 7B-parameter model that is 56 GB of optimiser state alone, which is why memory-saving optimisers exist (8-bit Adam, Adafactor's factored second moment) and why ZeRO/FSDP shard optimiser state across GPUs. Newer optimisers such as Muon (orthogonalised momentum updates for matrix parameters) have shown gains in some large-scale training, typically used alongside AdamW for embeddings and norms.</p>` },
  ],
  pitfalls: ["Using Adam's L2 penalty (weight_decay in torch.optim.Adam) when you meant AdamW's decoupled decay.", "Forgetting bias correction, so early steps are far too small.", "Changing epsilon casually: it matters in low precision."],
  recall: [["Momentum update?", "v ← βv + g; θ ← θ − ηv."], ["What does RMSProp divide by?", "A running root-mean-square of the gradient."], ["Why bias correction in Adam?", "m and v start at zero, so early averages are biased toward zero."], ["Adam vs AdamW?", "AdamW applies weight decay directly to the weights, decoupled from the adaptive update."], ["Optimiser state per parameter for Adam?", "Two values (m and v)."]],
});

insO("lr", {
  id: "opt-lr-lab", title: "Schedules lab: warm-up, cosine decay and the LR range test",
  lead: "Compute warm-up and cosine schedules by hand, reproduce them with PyTorch schedulers, and find a good learning rate with a range test on a real small model.",
  sections: [
    { t: "Warm-up + cosine decay", body: `<p>Most modern training uses a short linear <b>warm-up</b> (Adam's statistics are unreliable at the start and large early steps destabilise training), then <b>cosine decay</b> to a small minimum: lr(t) = min + ½(max − min)(1 + cos(π·progress)). Warm-up-stable-decay (WSD: constant, then a short final decay) is a popular alternative because you can extend training without restarting the schedule.</p>`, code: R`
import math, torch
def lr_at(step, max_lr=3e-4, min_lr=3e-5, warmup=100, total=1000):
    if step < warmup:
        return max_lr * (step + 1) / warmup
    progress = (step - warmup) / (total - warmup)
    return min_lr + 0.5 * (max_lr - min_lr) * (1 + math.cos(math.pi * progress))

for s in [0, 49, 99, 100, 325, 550, 775, 999]:
    print(f"step {s:>3}: {lr_at(s):.2e}")

opt = torch.optim.AdamW([torch.zeros(1, requires_grad=True)], lr=3e-4)
sched = torch.optim.lr_scheduler.LambdaLR(opt, lambda s: lr_at(s) / 3e-4)
ours, theirs = [], []
for s in range(1000):
    ours.append(lr_at(s)); theirs.append(opt.param_groups[0]["lr"])
    opt.step(); sched.step()
print("matches LambdaLR:", max(abs(a - b) for a, b in zip(ours, theirs)) < 1e-12)`, output: R`
step   0: 3.00e-06
step  49: 1.50e-04
step  99: 3.00e-04
step 100: 3.00e-04
step 325: 2.60e-04
step 550: 1.65e-04
step 775: 6.95e-05
step 999: 3.00e-05
matches LambdaLR: True` },
    { t: "The learning-rate range test", body: `<p>Train for a few hundred steps while increasing the learning rate exponentially, record the loss, and pick a value somewhat below where the loss is lowest (before it blows up). It takes a minute and replaces guesswork.</p>`, code: R`
import torch, math
torch.manual_seed(0)
X = torch.randn(2048, 20); w_true = torch.randn(20, 1)
y = (X @ w_true + 0.1 * torch.randn(2048, 1) > 0).float()
model = torch.nn.Sequential(torch.nn.Linear(20, 64), torch.nn.ReLU(), torch.nn.Linear(64, 1))
opt = torch.optim.SGD(model.parameters(), lr=1e-5)
lrs = [1e-5 * (10 ** (6 * i / 199)) for i in range(200)]          # 1e-5 to 10
losses = []
for lr in lrs:
    for g in opt.param_groups: g["lr"] = lr
    idx = torch.randint(0, 2048, (64,))
    loss = torch.nn.functional.binary_cross_entropy_with_logits(model(X[idx]), y[idx])
    opt.zero_grad(); loss.backward(); opt.step()
    losses.append(loss.item())
smooth = [sum(losses[max(0, i - 9):i + 1]) / len(losses[max(0, i - 9):i + 1]) for i in range(len(losses))]
best = min(range(len(smooth)), key=smooth.__getitem__)
blowup = next((i for i in range(best, len(smooth)) if smooth[i] > 2 * smooth[best] or math.isnan(smooth[i])), None)
print(f"lowest smoothed loss {smooth[best]:.3f} at lr {lrs[best]:.1e}")
print("loss blows up from lr", f"{lrs[blowup]:.1e}" if blowup is not None else "(not reached)")
print(f"suggested lr (10x below the minimum): {lrs[best] / 10:.1e}")`, output: R`
lowest smoothed loss 0.130 at lr 2.3e+00
loss blows up from lr 5.0e+00
suggested lr (10x below the minimum): 2.3e-01` },
    { t: "Batch size and learning rate", body: `<p>When you increase the batch size, the gradient is less noisy and you can usually raise the learning rate (roughly linearly for SGD up to a point, more like the square root for Adam), with a longer warm-up. Beyond the "critical batch size" extra batch gives diminishing returns. Re-run a short range test after changing batch size, model width or optimiser.</p>` },
  ],
  recall: [["Why warm up?", "Early optimiser statistics are unreliable; large early steps destabilise training."], ["Cosine decay formula?", "min + ½(max − min)(1 + cos(π·progress))."], ["WSD schedule?", "Warm-up, long constant phase, short final decay."], ["LR range test?", "Increase LR exponentially over a short run; pick below where loss is lowest before blow-up."], ["Bigger batch implies?", "Usually a larger learning rate and longer warm-up, with diminishing returns past the critical batch size."]],
});

})();
