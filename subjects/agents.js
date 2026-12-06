/* Subject: Agentic AI */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "agents", title: "Agentic AI", icon: "Ag", group: "Building with AI",
  blurb: "Systems where a model plans, calls tools, observes results and keeps going until a goal is met: the agent loop, tools and MCP, memory, planning, multi-agent patterns, coding and computer-use agents, evaluation and safety.",
  whyLearn: "2025–2026 is the era of agents: coding agents that ship pull requests, research agents, customer-service agents that take actions, and computer-use agents. Building them well is mostly engineering: tool design, context management, guardrails and evaluation.",
  outcomes: ["Implement the agent loop from scratch and explain when an agent beats a fixed workflow", "Design good tools and expose them through the Model Context Protocol (MCP)", "Manage context and memory over long tasks", "Apply planning, reflection and multi-agent orchestration patterns", "Use frameworks (LangGraph, OpenAI Agents SDK, Claude Agent SDK, Google ADK, CrewAI...) appropriately", "Evaluate agents and contain their risks"],
  chapters: [
  {
    id: "what", title: "What an agent is (and when not to build one)",
    lead: "An agent is a model using tools in a loop, deciding its own next step based on what it observes.",
    body: `<p><b>Spectrum of autonomy:</b></p>
<ol><li><b>Single call:</b> one prompt, one answer.</li>
<li><b>Workflow:</b> code decides the steps; models fill them (prompt chaining, routing, parallel map-reduce, evaluator–optimiser loops). Predictable, cheap, testable.</li>
<li><b>Agent:</b> the model decides which tool to call next and when to stop. Flexible for open-ended tasks whose steps cannot be known in advance (debugging a codebase, researching a question, operating a website).</li></ol>
<p><b>Rule:</b> use the simplest level that solves the problem. Agents cost more, are slower and fail in more creative ways. Choose an agent when the task needs many steps, the path depends on intermediate results, and errors are recoverable or checkable.</p>
<div class="eq">loop: think → act (tool call) → observe (tool result) → … → final answer</div>
<p>This is the ReAct pattern (Reason + Act, 2022), now built into every model's native tool-calling. Reasoning models interleave thinking with tool calls, which is what makes 2025–2026 agents much more capable than earlier ones.</p>`,
    recall: [["Workflow vs agent?", "In a workflow code fixes the steps; in an agent the model chooses the next step."], ["When is an agent justified?", "Open-ended multi-step tasks where the path depends on results, with recoverable/checkable errors."], ["What does ReAct stand for?", "Reasoning and Acting interleaved."]],
    next: ["agents-mcp"],
  },
  {
    id: "loop", title: "Build the agent loop from scratch",
    lead: "Before using a framework, write the 60 lines yourself. Every framework is this loop plus conveniences.",
    body: `<p>Components: a model client; a tool registry with schemas and handlers; a message list (the agent's working memory); a loop with a <b>step limit</b>, <b>timeouts</b> and a <b>budget</b>; error handling that turns exceptions into observations; and a stop condition (the model answers without a tool call, or calls a <code>finish</code> tool).</p>
<p>Add <b>tracing</b> from day one: record every model call, tool call, arguments, result, latency and tokens. You cannot debug an agent from its final answer alone.</p>`,
    code: { title: "A minimal coding-assistant agent", py: R`
import json, subprocess, pathlib, time

WORKDIR = pathlib.Path("sandbox"); WORKDIR.mkdir(exist_ok=True)

def read_file(path: str) -> str:
    p = (WORKDIR / path).resolve()
    if WORKDIR.resolve() not in p.parents and p != WORKDIR.resolve(): return "error: outside sandbox"
    return p.read_text()[:4000] if p.exists() else "error: not found"
def write_file(path: str, content: str) -> str:
    p = WORKDIR / path; p.parent.mkdir(parents=True, exist_ok=True); p.write_text(content); return f"wrote {len(content)} chars"
def run_tests() -> str:
    r = subprocess.run(["python", "-m", "pytest", "-q"], cwd=WORKDIR, capture_output=True, text=True, timeout=60)
    return (r.stdout + r.stderr)[-3000:]

TOOLS = {
  "read_file":  (read_file,  {"type": "object", "properties": {"path": {"type": "string"}}, "required": ["path"]}),
  "write_file": (write_file, {"type": "object", "properties": {"path": {"type": "string"}, "content": {"type": "string"}}, "required": ["path", "content"]}),
  "run_tests":  (run_tests,  {"type": "object", "properties": {}}),
}
SPEC = [{"type": "function", "function": {"name": n, "description": f.__name__.replace("_", " "), "parameters": s}} for n, (f, s) in TOOLS.items()]

def agent(client, model, goal, max_steps=15, budget_tokens=200_000):
    msgs = [{"role": "system", "content": "You are a careful coding agent. Work in small steps, run tests after changes, stop when tests pass."},
            {"role": "user", "content": goal}]
    used, trace = 0, []
    for step in range(max_steps):
        t0 = time.time(); r = client.chat.completions.create(model=model, messages=msgs, tools=SPEC)
        used += r.usage.total_tokens; m = r.choices[0].message; msgs.append(m)
        if not m.tool_calls: return m.content, trace
        for c in m.tool_calls:
            fn = TOOLS.get(c.function.name, (None,))[0]
            try: out = fn(**json.loads(c.function.arguments)) if fn else "error: unknown tool"
            except Exception as e: out = f"error: {e}"
            trace.append({"step": step, "tool": c.function.name, "args": c.function.arguments[:200], "out": str(out)[:200], "s": round(time.time() - t0, 2)})
            msgs.append({"role": "tool", "tool_call_id": c.id, "content": str(out)})
        if used > budget_tokens: return "stopped: token budget exceeded", trace
    return "stopped: step limit", trace
` },
    pitfalls: ["No step limit or budget: a confused agent loops forever and burns money.", "Tools that return huge outputs, flooding the context.", "Swallowing errors instead of showing them to the model.", "Giving file or shell tools access outside a sandbox."],
    recall: [["Three safety limits every agent loop needs?", "Step limit, time/tool timeouts, token/cost budget."], ["When does the loop stop?", "The model replies without a tool call (or calls a finish tool), or a limit is hit."], ["Why trace from day one?", "Agent failures are only diagnosable from the sequence of calls and observations."]],
  },
  {
    id: "tools-mcp", title: "Tool design and the Model Context Protocol",
    lead: "Agents are only as good as their tools. MCP is the standard way to plug tools and data into any agent.",
    body: `<p><b>Good tools are designed for a model, not wrapped from an API:</b></p>
<ul><li>Few, high-level tools that match tasks (<code>search_orders(customer, status)</code>) rather than dozens of low-level endpoints.</li>
<li>Clear names and descriptions saying when to use them, what they return, and examples.</li>
<li>Concise, relevant outputs with ids the agent can follow up on; pagination and filters instead of dumps.</li>
<li>Helpful errors ('date must be YYYY-MM-DD; you sent 12/05') so the agent can self-correct.</li>
<li>Safe by design: read-only where possible, dry-run modes, explicit confirmation for destructive actions.</li></ul>
<p><b>Model Context Protocol (MCP)</b>, introduced by Anthropic in November 2024 and since adopted by OpenAI, Google, Microsoft and most agent tools (and donated to the Linux Foundation's Agentic AI Foundation in late 2025), standardises how applications expose <b>tools</b>, <b>resources</b> (readable data) and <b>prompts</b> to models over JSON-RPC, via local stdio or remote Streamable HTTP with OAuth. Write a server once and it works in Claude, ChatGPT, Cursor, VS Code, Gemini CLI and others.</p>
<p><b>Related protocols:</b> Agent2Agent (A2A) for agents talking to other agents; agent skills (packaged instructions plus scripts loaded on demand) as a lightweight way to give agents procedures.</p>`,
    code: { title: "An MCP server in Python (official SDK, FastMCP style)", py: R`
# pip install "mcp[cli]"   run: uv run mcp dev server.py   or add to your MCP client config
from mcp.server.fastmcp import FastMCP

mcp = FastMCP("orders")
ORDERS = {"A100": {"customer": "sunita", "status": "shipped", "eta": "2026-12-09"},
          "A101": {"customer": "rahul", "status": "processing", "eta": "2026-12-12"}}

@mcp.tool()
def find_orders(customer: str, status: str | None = None) -> list[dict]:
    """Find a customer's orders. Use when the user asks about order status or delivery dates.
    Returns order ids with status and ETA. Status is one of: processing, shipped, delivered."""
    return [{"id": k, **v} for k, v in ORDERS.items()
            if v["customer"] == customer.lower() and (status is None or v["status"] == status)]

@mcp.tool()
def cancel_order(order_id: str, confirm: bool = False) -> str:
    """Cancel an order that is still processing. Call first with confirm=false to preview, then
    ask the user, then call with confirm=true."""
    o = ORDERS.get(order_id)
    if not o: return f"error: no order {order_id}"
    if o["status"] != "processing": return f"error: cannot cancel, status is {o['status']}"
    if not confirm: return f"preview: would cancel {order_id}; ask the user to confirm"
    o["status"] = "cancelled"; return f"cancelled {order_id}"

@mcp.resource("orders://policy")
def policy() -> str:
    return "Orders can be cancelled until they ship. Refunds take 5-7 business days."

if __name__ == "__main__":
    mcp.run()       # stdio transport by default
` },
    recall: [["Three things an MCP server can expose?", "Tools, resources, prompts."], ["MCP transports?", "stdio (local) and Streamable HTTP (remote, with OAuth)."], ["What makes a tool error message good?", "It says what was wrong and how to fix it, so the model can retry correctly."]],
    next: ["agents-mcp"],
  },
  {
    id: "context-memory", title: "Context management and memory",
    lead: "Long tasks overflow any context window. Decide what the agent remembers, forgets and looks up.",
    body: `<p><b>Short-term (working) memory</b> is the message list. Keep it lean: trim or summarise old turns (compaction), drop stale tool outputs, store large artefacts in files and pass references, and keep a running task list or plan in a scratchpad file the agent re-reads.</p>
<p><b>Long-term memory</b> persists across sessions: user preferences, facts learned, past decisions. Patterns: a key–value or document store the agent reads and writes through tools; vector retrieval over past conversations; structured profiles; or a memory file (like a project instructions file) loaded at start. Write memories deliberately (what is worth keeping?) and let users see and delete them.</p>
<p><b>Retrieval as memory:</b> agentic search (grep, file reads, web search) often beats pre-built vector indexes for codebases, because the agent can follow references precisely.</p>
<p><b>Sub-agents</b> are also a context tool: a sub-agent explores in its own context and returns only a summary, keeping the main agent's context clean.</p>`,
    code: { title: "Compaction: summarise old turns when the context gets large", py: R`
def count_tokens(msgs):                         # rough: 4 chars per token
    return sum(len(str(m.get("content", ""))) for m in msgs) // 4

def compact(msgs, summarise, limit=60_000, keep_recent=8):
    if count_tokens(msgs) < limit: return msgs
    system, old, recent = msgs[:1], msgs[1:-keep_recent], msgs[-keep_recent:]
    summary = summarise(
        "Summarise this agent transcript for your future self. Keep: the goal, decisions made, "
        "files changed, open problems, and next steps. Drop raw tool output.\n\n" +
        "\n".join(f"{m['role']}: {str(m.get('content',''))[:2000]}" for m in old))
    return system + [{"role": "user", "content": f"<summary of earlier work>\n{summary}\n</summary>"}] + recent
` },
    recall: [["What is compaction?", "Summarising older context to free space while keeping key state."], ["Why do sub-agents help context?", "They work in a separate context and return only a summary."], ["Two kinds of agent memory?", "Short-term working context and persistent long-term memory."]],
  },
  {
    id: "patterns", title: "Planning, reflection and multi-agent patterns",
    lead: "Reusable shapes for organising model calls into reliable systems.",
    body: `<table class="mini-table"><thead><tr><th>Pattern</th><th>How</th><th>Use when</th></tr></thead><tbody>
<tr><td>Prompt chaining</td><td>fixed sequence of calls, with checks between</td><td>task splits cleanly into steps</td></tr>
<tr><td>Routing</td><td>classifier sends input to a specialised prompt/model</td><td>distinct input types</td></tr>
<tr><td>Parallelisation</td><td>map sections in parallel, then reduce; or vote</td><td>large inputs, independent subtasks</td></tr>
<tr><td>Plan-and-execute</td><td>planner writes a plan; executor works through it; re-plan on failure</td><td>long tasks with clear subgoals</td></tr>
<tr><td>Reflection / evaluator–optimiser</td><td>generate → critique (or run tests) → revise</td><td>clear quality criteria or verifiers</td></tr>
<tr><td>Orchestrator–workers</td><td>lead agent spawns sub-agents for subtasks and merges results</td><td>broad research, big codebases</td></tr>
<tr><td>Handoffs</td><td>one agent transfers the conversation to a specialist</td><td>customer service with departments</td></tr></tbody></table>
<p><b>Multi-agent caveats:</b> more agents means more tokens (multi-agent research systems can use ~15× the tokens of a chat) and more coordination failures. They pay off for parallelisable, high-value tasks; for most products a single agent with good tools wins.</p>
<p><b>Verification is the strongest pattern:</b> agents improve most when they can check their own work: run the tests, re-read the page, validate the JSON, compare with the source.</p>`,
    code: { title: "Evaluator–optimiser loop with a real verifier", py: R`
def generate_with_verification(llm, task, verify, max_rounds=4):
    """verify(output) -> (ok: bool, feedback: str), e.g. run unit tests or a schema check."""
    draft = llm(f"Task:\n{task}\nWrite your best solution.")
    for round_ in range(max_rounds):
        ok, feedback = verify(draft)
        if ok: return draft, round_
        draft = llm(f"Task:\n{task}\n\nYour previous attempt:\n{draft}\n\nIt failed verification:\n{feedback}\n"
                    "Fix the specific problems. Return the full corrected solution.")
    return draft, max_rounds

def verify_python(code: str):
    try:
        ns = {}; exec(code, ns)
        assert ns["slugify"]("Hello, World!") == "hello-world"
        assert ns["slugify"]("  AI   Engineer ") == "ai-engineer"
        return True, ""
    except Exception as e:
        return False, f"{type(e).__name__}: {e}"
` },
    recall: [["Orchestrator–workers?", "A lead agent splits work, delegates to sub-agents and merges results."], ["Main cost of multi-agent systems?", "Many more tokens and coordination failures."], ["Strongest single reliability pattern?", "Giving the agent a way to verify its work (tests, validators) and iterate."]],
  },
  {
    id: "frameworks", title: "Agent frameworks and SDKs",
    lead: "Frameworks give you state, persistence, streaming, tracing and human-in-the-loop. Pick one that does not hide the loop.",
    body: `<table class="mini-table"><thead><tr><th>Framework</th><th>Model</th><th>Good for</th></tr></thead><tbody>
<tr><td>LangGraph</td><td>explicit state graph (nodes, edges, checkpoints)</td><td>controllable production agents, human-in-the-loop, durable execution</td></tr>
<tr><td>OpenAI Agents SDK</td><td>agents + tools + handoffs + guardrails + tracing</td><td>multi-agent apps on OpenAI-compatible models</td></tr>
<tr><td>Claude Agent SDK</td><td>the Claude Code agent harness as a library (tools, sub-agents, MCP, skills, compaction)</td><td>coding and general autonomous agents</td></tr>
<tr><td>Google ADK</td><td>agent development kit, multi-agent, A2A</td><td>Gemini / Vertex AI deployments</td></tr>
<tr><td>Microsoft Agent Framework</td><td>successor merging AutoGen and Semantic Kernel</td><td>enterprise .NET/Python, Azure</td></tr>
<tr><td>CrewAI</td><td>role-based crews and flows</td><td>quick multi-agent prototypes</td></tr>
<tr><td>Pydantic AI, smolagents, LlamaIndex agents</td><td>lightweight typed agents / code agents / RAG agents</td><td>small focused agents</td></tr>
<tr><td>Mastra, Vercel AI SDK</td><td>TypeScript agents and workflows</td><td>web products in JS/TS</td></tr></tbody></table>
<p>Whatever you choose: you must still be able to see every prompt and tool call (tracing via LangSmith, Langfuse, Logfire, Phoenix or OpenTelemetry), set limits, and run evals.</p>`,
    code: { title: "The same agent in LangGraph's prebuilt ReAct helper", py: R`
# pip install langgraph langchain-openai   (any chat model integration works)
from langgraph.prebuilt import create_react_agent
from langgraph.checkpoint.memory import InMemorySaver

def get_exchange_rate(base: str, quote: str) -> float:
    """Return the current exchange rate from base to quote currency, e.g. USD to INR."""
    return {("USD", "INR"): 88.9, ("EUR", "INR"): 103.2}.get((base.upper(), quote.upper()), -1.0)

agent = create_react_agent(model="openai:gpt-5-mini", tools=[get_exchange_rate],
                           prompt="You convert currencies precisely. Show the arithmetic.",
                           checkpointer=InMemorySaver())          # remembers the thread
cfg = {"configurable": {"thread_id": "user-42"}}
out = agent.invoke({"messages": [("user", "How many rupees is 250 dollars?")]}, cfg)
print(out["messages"][-1].content)
out = agent.invoke({"messages": [("user", "And in euros-to-rupees for the same amount?")]}, cfg)
print(out["messages"][-1].content)
` },
    recall: [["What does LangGraph model an agent as?", "A state graph with nodes, edges and checkpointed state."], ["What is the Claude Agent SDK?", "Claude Code's agent harness exposed as a library."], ["Non-negotiable regardless of framework?", "Tracing, limits and evals."]],
  },
  {
    id: "coding-computer", title: "Coding agents and computer-use agents",
    lead: "The two most commercially important agent types in 2026.",
    body: `<p><b>Coding agents</b> (Claude Code, OpenAI Codex, Cursor agent, GitHub Copilot agent, Gemini CLI, Devin, open-source OpenHands, Aider, Kimi CLI, Qwen Code) read a repository, plan changes, edit files, run commands and tests, and open pull requests. What makes them work: strong models trained with agentic RL on real repositories; tools for search (grep/glob), precise file edits and a shell; project instruction files (CLAUDE.md / AGENTS.md); tests as verifiers; sandboxes; and human review of diffs. Benchmarks: SWE-bench Verified/Pro, Terminal-Bench.</p>
<p><b>How to work with them as an engineer:</b> give a clear goal and acceptance criteria, point to relevant files, ask for a plan first on big changes, keep tasks small enough to review, insist on tests, and review every diff as if a colleague wrote it.</p>
<p><b>Computer-use / browser agents</b> operate GUIs from screenshots with mouse and keyboard actions (or the accessibility tree / DOM). Used for legacy systems without APIs, testing and web tasks. They are slower and more error-prone than API tools; prefer an API or MCP server when one exists. Benchmarks: OSWorld, WebArena, BrowseComp.</p>`,
    code: { title: "An AGENTS.md / CLAUDE.md that makes coding agents effective", sh: R`
# Project: billing-service

## Commands
- Install: uv sync
- Test everything: uv run pytest -q
- Test one file: uv run pytest tests/test_invoices.py -q
- Lint + format: uv run ruff check --fix . && uv run ruff format .

## Architecture
- app/api: FastAPI routes (thin; no business logic)
- app/domain: pure business logic, fully unit-tested
- app/adapters: Postgres, Stripe, email (mocked in tests)

## Rules
- Never call Stripe in tests; use tests/fakes/stripe.py
- Money is integer paise/cents, never float
- Every bug fix starts with a failing test
- Do not edit migrations that are already merged; add a new one
` },
    recall: [["Why do tests matter so much for coding agents?", "They are the verifier that lets the agent check and iterate on its own work."], ["When avoid computer-use agents?", "When an API or MCP tool exists for the task."], ["Two coding-agent benchmarks?", "SWE-bench (Verified/Pro) and Terminal-Bench."]],
  },
  {
    id: "eval-safety", title: "Evaluating and securing agents",
    lead: "Agents take actions in the world. Measure them on whole tasks and limit what can go wrong.",
    body: `<p><b>Evaluation:</b> end-to-end task success on realistic scenarios (did the ticket get resolved, do the tests pass, is the database in the right state?), plus trajectory metrics: steps, tokens, cost, time, tool-error rate, and whether it asked for confirmation when it should have. Run each task several times (agents are stochastic) and report pass@1 and pass^k (succeeds on all k tries) for reliability. Use simulated users for conversational agents (as in τ²-bench).</p>
<p><b>Security model:</b> treat the model as a capable but manipulable employee. Threats: prompt injection from tool results, over-broad permissions, data exfiltration (e.g. secrets placed into URLs), runaway loops, and irreversible actions.</p>
<ul><li>Least privilege per tool and per user; scoped, short-lived credentials.</li>
<li>Sandboxes (containers, VMs) for code execution and browsing; network allow-lists.</li>
<li>Human approval gates for spending money, sending external messages, deleting data or deploying.</li>
<li>Separate untrusted content; never let retrieved text expand permissions.</li>
<li>Audit logs of every action; kill switches; rate and budget limits.</li></ul>`,
    code: { title: "A permission gate for risky tools", py: R`
RISK = {"read_file": "low", "search": "low", "write_file": "medium", "send_email": "high", "delete_record": "high", "pay_invoice": "high"}

def gated_call(name, args, fn, ask_human, allow_medium=True, log=print):
    level = RISK.get(name, "high")                     # unknown tools are treated as high risk
    if level == "high" or (level == "medium" and not allow_medium):
        if not ask_human(f"Agent wants to call {name} with {args}. Allow?"):
            log({"tool": name, "args": args, "decision": "denied"})
            return "denied by user: explain to the user what you wanted to do and why"
    result = fn(**args)
    log({"tool": name, "args": args, "decision": "allowed", "result": str(result)[:200]})
    return result
` },
    recall: [["pass@1 vs pass^k?", "pass@1: success on one try; pass^k: succeeds on all k tries (reliability)."], ["Four agent security controls?", "Least privilege, sandboxing, human approval for risky actions, audit logs (plus budgets, allow-lists)."], ["What does τ²-bench simulate?", "A user interacting with a tool-using customer-service agent."]],
  },
  ],
  cheats: [
    ["Autonomy ladder", "single call → workflow → agent; use the simplest that works"],
    ["Loop", "think → tool call → observe → … → answer; limits on steps, time, tokens"],
    ["Tool design", "few task-level tools · clear descriptions · concise outputs · actionable errors · confirm destructive"],
    ["MCP", "tools + resources + prompts over JSON-RPC; stdio or Streamable HTTP + OAuth"],
    ["Context", "compaction · scratchpad files · references not dumps · sub-agents"],
    ["Patterns", "chain · route · parallel · plan-execute · reflect · orchestrator-workers · handoff"],
    ["Frameworks", "LangGraph · OpenAI Agents SDK · Claude Agent SDK · ADK · MS Agent Framework · CrewAI"],
    ["Coding agents", "instructions file · tests as verifier · small reviewable diffs"],
    ["Eval", "task success · pass@1 / pass^k · steps, cost, errors · simulated users"],
    ["Safety", "least privilege · sandbox · approval gates · audit logs · budgets"],
  ],
  projects: [["Agent from scratch", "Build the 60-line loop against two providers (one Chinese OpenAI-compatible API, one US) and compare success on 20 tasks."], ["MCP server", "Wrap a real API you use (GitHub issues, a database, your notes) as an MCP server with 3–5 well-designed tools; use it from two different clients."], ["Research agent", "Orchestrator + 3 search sub-agents that write a cited report; evaluate factual accuracy against sources."]],
  resources: [["Building effective agents (Anthropic)", "https://www.anthropic.com/engineering/building-effective-agents"], ["Model Context Protocol docs", "https://modelcontextprotocol.io/"], ["A practical guide to building agents (OpenAI)", "https://openai.com/business/guides-and-resources/a-practical-guide-to-building-ai-agents/"], ["LangGraph docs", "https://langchain-ai.github.io/langgraph/"], ["ReAct paper", "https://arxiv.org/abs/2210.03629"], ["Writing effective tools for agents (Anthropic)", "https://www.anthropic.com/engineering/writing-tools-for-agents"]],
});
})();
