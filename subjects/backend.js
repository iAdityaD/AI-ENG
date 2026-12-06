/* Subject: Servers, APIs and backend engineering */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "backend", title: "Servers, APIs & backends", icon: "API", group: "Computing & infrastructure",
  blurb: "What a server is and how web backends work: the client–server model, REST API design, building APIs with FastAPI, authentication, async and workers, queues and background jobs, caching, rate limiting, and scaling a service.",
  whyLearn: "AI features ship as backend services: an endpoint that retrieves documents and calls a model, a worker that processes uploads, a queue of agent jobs. Designing these well decides latency, cost and reliability.",
  outcomes: ["Explain clients, servers, processes, ports and the request lifecycle", "Design clean REST APIs with good resources, status codes, pagination and versioning", "Build and document an API with FastAPI and pydantic", "Implement authentication (API keys, OAuth, JWT) correctly", "Use queues, workers and caches for slow or expensive work", "Scale a stateless service horizontally and protect it with rate limits"],
  chapters: [
  {
    id: "client-server", title: "Clients, servers and the request lifecycle",
    lead: "A server is just a program that listens on a port and answers requests. Everything else is detail.",
    body: `<p>A <b>client</b> (browser, mobile app, script, another service) sends a request; a <b>server</b> process listening on an address and port handles it and replies. 'Server' also means the machine running such programs; one machine can run many server processes.</p>`,
    diagrams: [{ svg: D.flow([{ t: "Client", s: "browser / app" }, { t: "DNS + TLS" }, { t: "Load balancer", c: "vio" }, [{ t: "App server 1", c: "acc" }, { t: "App server 2", c: "acc" }], { t: "Database / cache / model API", c: "alt" }]), caption: "A typical request path. App servers are stateless copies; state lives in databases and caches so any server can handle any request." }],
    sections: [
      { t: "The request lifecycle inside a server", body: `<p>For each request: the web server (Uvicorn, Gunicorn, nginx) accepts the connection → parses HTTP → the framework routes the path to a handler function → middleware runs (logging, auth, CORS) → the handler validates input, does the work (queries, model calls) → serialises a response → middleware runs again → bytes go back. Errors at any step should become a clear status code and JSON error body.</p>` },
      { t: "Stateless servers", body: `<p>A server is <b>stateless</b> when it keeps no per-user data in memory between requests: sessions, uploads and conversation history live in a database, cache or object store. Then you can run 1 or 100 copies behind a load balancer, restart any of them, and scale horizontally.</p>`, tip: "If restarting your server loses user data, it is not stateless." },
      { t: "Processes, workers and concurrency", body: `<p>Python servers run several <b>worker processes</b> (one per CPU core is a good start) and, with async frameworks, each worker handles many concurrent requests while they wait on I/O. Blocking calls (a synchronous HTTP library, CPU-heavy work) inside an async handler freeze that worker for everyone; offload them to a thread pool or a background job.</p>`, code: R`
# run 4 worker processes of an ASGI app
# uvicorn app:app --host 0.0.0.0 --port 8000 --workers 4
import asyncio, time
from fastapi import FastAPI
app = FastAPI()

@app.get("/bad")
async def bad():
    time.sleep(2)              # BLOCKS the event loop: every other request on this worker waits
    return {"ok": True}

@app.get("/good")
async def good():
    await asyncio.sleep(2)     # yields while waiting: other requests keep flowing
    return {"ok": True}

@app.get("/cpu")
async def cpu():
    return await asyncio.to_thread(sum, range(50_000_000))   # push blocking work to a thread
` },
    ],
    recall: [["What makes a server stateless?", "No per-user data kept in process memory between requests; state lives in external stores."], ["Why is time.sleep inside an async handler bad?", "It blocks the event loop, stalling all concurrent requests on that worker."], ["What runs between routing and the handler?", "Middleware (auth, logging, CORS...)."]],
  },
  {
    id: "rest", title: "Designing REST APIs",
    lead: "A good API is predictable: resources are nouns, methods are verbs, errors are clear.",
    sections: [
      { t: "Resources and methods", body: `<p>Model your domain as <b>resources</b> with URLs: <code>/documents</code>, <code>/documents/{id}</code>, <code>/documents/{id}/chunks</code>. Use HTTP methods for actions: <code>GET</code> list or read, <code>POST</code> create, <code>PATCH</code> partial update, <code>PUT</code> replace, <code>DELETE</code> remove. Actions that are not CRUD become sub-resources or explicit verbs: <code>POST /documents/{id}:reindex</code> or <code>POST /searches</code>.</p>`,
        syntax: R`
GET    /v1/documents?limit=20&cursor=abc     -> 200 {"data": [...], "next_cursor": "def"}
POST   /v1/documents                          -> 201 {"id": "doc_123", ...}
GET    /v1/documents/doc_123                  -> 200 | 404
PATCH  /v1/documents/doc_123  {"title": "x"}  -> 200
DELETE /v1/documents/doc_123                  -> 204
POST   /v1/searches  {"query": "refund policy", "k": 5} -> 200 {"results": [...]}`, lang: "sh" },
      { t: "Status codes and error bodies", body: `<p>Return the right code (201 created, 400 malformed, 401 not logged in, 403 not allowed, 404 missing, 409 conflict, 422 invalid fields, 429 rate limited, 500 bug, 503 overloaded) and a consistent JSON error with a machine-readable code, a human message and a request id for support.</p>`, code: { title: "Consistent error format", sh: R`
HTTP/1.1 422 Unprocessable Entity
{"error": {"code": "invalid_parameter", "message": "k must be between 1 and 50", "param": "k", "request_id": "req_8f2c"}}` } },
      { t: "Pagination, filtering and idempotency", body: `<p>Never return unbounded lists. <b>Cursor pagination</b> (an opaque token for 'where you left off') is stable when data changes; offset pagination is simpler but skips or repeats items. Filter and sort with query parameters. For POSTs that create things or cost money (like starting a fine-tune), accept an <code>Idempotency-Key</code> header so a retried request does not create duplicates.</p>` },
      { t: "Versioning and compatibility", body: `<p>Put a version in the path (<code>/v1</code>) or a header. Within a version, only make backwards-compatible changes: add optional fields and new endpoints, never rename or remove. Document with <b>OpenAPI</b> (FastAPI generates it automatically) so clients and coding agents can generate SDKs.</p>`, tip: "Be strict in what you accept (validate everything) and stable in what you return." },
      { t: "Other API styles", body: `<p><b>GraphQL</b>: clients ask for exactly the fields they need in one query; good for complex front-ends. <b>gRPC</b>: typed, fast, internal service calls. <b>Webhooks</b>: your server calls the client when something happens (job finished). <b>Server-Sent Events</b> for streaming. Most LLM APIs are REST + SSE.</p>` },
    ],
    recall: [["How to model 'reindex a document' in REST?", "POST to a sub-resource or action endpoint, e.g. POST /documents/{id}:reindex."], ["Cursor vs offset pagination?", "Cursor is stable under inserts/deletes; offset can skip/duplicate."], ["What is an idempotency key for?", "Making retried create/charge requests safe from duplicates."]],
  },
  {
    id: "fastapi", title: "Building an API with FastAPI",
    lead: "Type hints become validation, documentation and editor support.",
    sections: [
      { t: "Routes, path and query parameters", body: `<p>Decorate functions with the method and path. Typed parameters are parsed and validated automatically; invalid input returns 422 with details.</p>`, code: R`
from fastapi import FastAPI, HTTPException, Query
app = FastAPI(title="Docs API", version="1.0")
DOCS = {"doc_1": {"id": "doc_1", "title": "Refund policy", "text": "Refunds within 30 days."}}

@app.get("/v1/documents/{doc_id}")
def get_document(doc_id: str):
    if doc_id not in DOCS:
        raise HTTPException(status_code=404, detail="document not found")
    return DOCS[doc_id]

@app.get("/v1/documents")
def list_documents(limit: int = Query(20, ge=1, le=100), q: str | None = None):
    items = [d for d in DOCS.values() if not q or q.lower() in d["title"].lower()]
    return {"data": items[:limit]}
# run: uvicorn app:app --reload   then open http://localhost:8000/docs (interactive OpenAPI UI)` },
      { t: "Request bodies and response models with pydantic", body: `<p>A pydantic model as a parameter means 'read and validate the JSON body'. <code>response_model</code> filters and documents what you return (so internal fields never leak).</p>`, code: R`
from pydantic import BaseModel, Field
class SearchIn(BaseModel):
    query: str = Field(min_length=1, max_length=500)
    k: int = Field(5, ge=1, le=50)
class Hit(BaseModel):
    id: str
    title: str
    score: float
class SearchOut(BaseModel):
    results: list[Hit]

@app.post("/v1/searches", response_model=SearchOut)
def search(body: SearchIn):
    hits = [Hit(id=d["id"], title=d["title"], score=1.0) for d in DOCS.values() if body.query.lower() in d["text"].lower()]
    return SearchOut(results=hits[: body.k])` },
      { t: "Dependencies: shared resources and auth", body: `<p><code>Depends</code> injects things a handler needs (a DB session, the current user, a model client) and makes them easy to replace in tests.</p>`, code: R`
from fastapi import Depends, Header
def current_user(authorization: str = Header(...)):
    token = authorization.removeprefix("Bearer ")
    if token != "secret-demo-token":                    # real apps verify a JWT or look up an API key hash
        raise HTTPException(401, "invalid token")
    return {"id": "u_1", "plan": "pro"}

@app.get("/v1/me")
def me(user: dict = Depends(current_user)):
    return user` },
      { t: "Lifespan: load models once", body: `<p>Load heavy things (embedding model, DB pool, HTTP client) at start-up, not per request.</p>`, code: R`
from contextlib import asynccontextmanager
import httpx
@asynccontextmanager
async def lifespan(app):
    app.state.http = httpx.AsyncClient(timeout=60)      # one pooled client for model APIs
    # app.state.embedder = SentenceTransformer("...")   # load once
    yield
    await app.state.http.aclose()
app = FastAPI(lifespan=lifespan)` },
      { t: "Testing the API", code: R`
from fastapi.testclient import TestClient
client = TestClient(app)
def test_search_validates_k():
    assert client.post("/v1/searches", json={"query": "refund", "k": 999}).status_code == 422
def test_search_finds_doc():
    r = client.post("/v1/searches", json={"query": "refunds"})
    assert r.status_code == 200 and r.json()["results"][0]["id"] == "doc_1"` },
    ],
    recall: [["What does FastAPI return for invalid input?", "422 with validation details."], ["Purpose of response_model?", "Validate, filter and document the response shape."], ["Where should a model be loaded?", "Once, in the lifespan/start-up hook."]],
  },
  {
    id: "auth", title: "Authentication and authorisation",
    lead: "Authentication: who are you? Authorisation: what may you do?",
    sections: [
      { t: "API keys", body: `<p>Long random secrets sent in a header (<code>Authorization: Bearer sk-...</code>). Store only a <b>hash</b> of each key server-side, show the key once at creation, allow multiple keys per account, support rotation and revocation, and scope keys (read-only, per project).</p>`, code: R`
import secrets, hashlib
def new_api_key():
    key = "sk_live_" + secrets.token_urlsafe(32)
    return key, hashlib.sha256(key.encode()).hexdigest()     # give key to user, store only the hash
key, stored_hash = new_api_key()
def verify(presented: str) -> bool:
    return secrets.compare_digest(hashlib.sha256(presented.encode()).hexdigest(), stored_hash)   # constant-time
print(verify(key), verify("sk_live_wrong"))` , output: "True False" },
      { t: "Sessions, OAuth 2.0 and OpenID Connect", body: `<p>For users in browsers: after login, the server sets a secure, HttpOnly <b>session cookie</b>. 'Sign in with Google/GitHub' uses <b>OAuth 2.0</b> (authorisation code flow with PKCE) and <b>OpenID Connect</b> (identity on top). OAuth also lets an app (or an MCP server) act on a user's behalf with scoped, revocable <b>access tokens</b> and longer-lived refresh tokens.</p>`,
        diagram: D.flow([{ t: "User clicks 'Sign in'" }, { t: "Redirect to provider", c: "vio" }, { t: "User consents" }, { t: "Code back to app", c: "acc" }, { t: "App exchanges code → tokens", c: "alt" }]), caption: "OAuth 2.0 authorisation code flow (with PKCE for public clients)." },
      { t: "JWTs", body: `<p>A <b>JSON Web Token</b> is a signed (not encrypted) JSON payload: header.payload.signature. Services can verify it without a database lookup. Keep them short-lived, verify signature, issuer, audience and expiry, and never put secrets in the payload.</p>` },
      { t: "Authorisation", body: `<p>Check permissions on every request, server-side: role-based (admin, member), attribute-based (owner of this document, same organisation), and row-level filters in queries. For RAG, apply the user's document permissions at retrieval time, so the model never sees what the user may not.</p>`, warn: "Never trust the client to hide data: if the API returns it, an attacker can read it." },
    ],
    recall: [["Why store API key hashes, not keys?", "A database leak then does not expose usable keys."], ["Is a JWT encrypted?", "No, it is signed; anyone can read the payload."], ["Authentication vs authorisation?", "Identity vs permissions."]],
  },
  {
    id: "async-jobs", title: "Queues, workers and background jobs",
    lead: "Anything slower than a few seconds should not block a request.",
    body: `<p>Examples: indexing an uploaded 300-page PDF, batch-embedding a corpus, running a long agent task, fine-tuning, sending emails. The API puts a <b>job</b> on a <b>queue</b> and immediately returns <code>202 Accepted</code> with a job id; <b>workers</b> pull jobs, process them and record status; the client polls <code>GET /jobs/{id}</code>, receives a webhook, or listens on SSE.</p>`,
    diagrams: [{ svg: D.flow([{ t: "API", s: "POST /uploads → 202 + job_id" }, { t: "Queue", s: "Redis / SQS / Kafka", c: "vio" }, [{ t: "Worker 1", c: "acc" }, { t: "Worker 2", c: "acc" }, { t: "Worker 3", c: "acc" }], { t: "Results store", s: "DB + object storage", c: "alt" }]), caption: "Asynchronous job processing. Scale workers independently of the API; retry failed jobs; send poison jobs to a dead-letter queue." }],
    sections: [
      { t: "Tools", body: `<p>Python: Celery, RQ, Dramatiq, arq, Huey; durable workflow engines: Temporal, Prefect, Airflow (scheduled pipelines), Inngest; brokers: Redis, RabbitMQ, AWS SQS, Google Pub/Sub; event streams: Kafka, Redpanda. Cloud functions triggered by queue messages are a serverless option.</p>` },
      { t: "Reliability rules", body: `<ul><li>Jobs must be <b>idempotent</b> (safe to run twice), because queues deliver at least once.</li><li>Retries with back-off; a <b>dead-letter queue</b> for jobs that keep failing.</li><li>Timeouts and heartbeats for long jobs; checkpoint progress.</li><li>Record status transitions (queued → running → succeeded/failed) with timestamps.</li></ul>` },
      { t: "A minimal job system", code: R`
# pip install rq redis ; run a worker with: rq worker
import time, uuid
from redis import Redis
from rq import Queue
q = Queue("index", connection=Redis())

def index_document(doc_id: str) -> dict:          # must be importable by workers
    time.sleep(3)                                  # parse, chunk, embed, upsert...
    return {"doc_id": doc_id, "chunks": 42}

job = q.enqueue(index_document, "doc_123", job_id=str(uuid.uuid4()), retry=None, job_timeout=600)
print(job.id, job.get_status())                    # queued -> started -> finished
` },
    ],
    recall: [["Status code for 'accepted for processing'?", "202 Accepted."], ["Why must jobs be idempotent?", "At-least-once delivery means they may run more than once."], ["What is a dead-letter queue?", "Where repeatedly failing jobs go for inspection instead of retrying forever."]],
  },
  {
    id: "cache-limits", title: "Caching, rate limiting and scaling",
    lead: "Do less work, protect your service, and grow by adding copies.",
    sections: [
      { t: "Caching", body: `<p>Cache expensive results close to where they are needed: in-process (<code>functools.lru_cache</code>), shared (<b>Redis</b>, Memcached), HTTP/CDN caches, and LLM-specific caches (provider prompt caching, exact-match response caches keyed by a hash of model + prompt + parameters, semantic caches by embedding similarity). Choose a TTL and an invalidation strategy; 'there are only two hard things: cache invalidation and naming things'.</p>`, code: R`
import hashlib, json, redis
r = redis.Redis()
def cached_completion(client, model, messages, ttl=3600, **params):
    key = "llm:" + hashlib.sha256(json.dumps([model, messages, params], sort_keys=True).encode()).hexdigest()
    if (hit := r.get(key)) is not None:
        return json.loads(hit)
    out = client.chat.completions.create(model=model, messages=messages, **params).choices[0].message.content
    r.setex(key, ttl, json.dumps(out))
    return out` , warn: "Only cache deterministic requests (temperature 0) or ones where reusing an answer is acceptable." },
      { t: "Rate limiting", body: `<p>Protect your service and your model budget: limits per API key, per user and per IP. Algorithms: fixed window, sliding window, and <b>token bucket</b> (tokens refill at a steady rate; each request spends one; bursts allowed up to bucket size). For LLM apps limit tokens per minute as well as requests. Return 429 with <code>Retry-After</code>.</p>`, code: R`
import time
class TokenBucket:
    def __init__(self, rate_per_s: float, capacity: int):
        self.rate, self.capacity, self.tokens, self.t = rate_per_s, capacity, capacity, time.monotonic()
    def allow(self, cost: float = 1) -> bool:
        now = time.monotonic()
        self.tokens = min(self.capacity, self.tokens + (now - self.t) * self.rate); self.t = now
        if self.tokens >= cost:
            self.tokens -= cost; return True
        return False
b = TokenBucket(rate_per_s=2, capacity=5)
print([b.allow() for _ in range(8)])` , output: "[True, True, True, True, True, False, False, False]" },
      { t: "Scaling", body: `<p><b>Vertical</b>: a bigger machine (simple, limited). <b>Horizontal</b>: more stateless copies behind a load balancer, autoscaled on CPU, latency or queue depth. Then scale the data layer: read replicas, connection pooling, caching, partitioning/sharding. Use timeouts everywhere, circuit breakers for failing dependencies, and graceful degradation (fall back to a smaller model or cached answer instead of failing).</p>` },
    ],
    recall: [["Token bucket in one line?", "Tokens refill at a fixed rate up to a capacity; each request spends tokens; empty bucket = reject."], ["Horizontal vs vertical scaling?", "More machines vs a bigger machine."], ["What is a circuit breaker?", "Stops calling a failing dependency for a while to let it recover and fail fast."]],
  },
  ],
  cheats: [
    ["Server", "process listening on a port; stateless copies behind a LB"],
    ["Async rule", "never block the event loop; to_thread for blocking work"],
    ["REST", "nouns + methods · 201/204/400/401/403/404/409/422/429/5xx · cursor pagination · /v1"],
    ["FastAPI", "typed params · pydantic bodies · response_model · Depends · lifespan · TestClient · /docs"],
    ["Auth", "hashed API keys · OAuth2 code + PKCE · OIDC · short-lived JWTs · check authz server-side"],
    ["Jobs", "202 + job id · queue · idempotent workers · retries · DLQ"],
    ["Cache", "lru_cache · Redis · CDN · prompt cache · TTL + invalidation"],
    ["Protect", "token bucket · 429 + Retry-After · timeouts · circuit breakers · degrade gracefully"],
  ],
  projects: [["Docs API", "FastAPI service with upload (background indexing job), search, and answer endpoints; API-key auth, rate limits, tests and OpenAPI docs."], ["Job dashboard", "Add job status via SSE so the UI updates live as documents are indexed."]],
  resources: [["FastAPI tutorial", "https://fastapi.tiangolo.com/tutorial/"], ["Microsoft REST API guidelines", "https://github.com/microsoft/api-guidelines"], ["Stripe API reference (an exemplary API)", "https://docs.stripe.com/api"], ["OAuth 2.0 simplified", "https://www.oauth.com/"]],
});
})();
