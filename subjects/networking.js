/* Subject: Networking */
(function () {
const R = String.raw;
ATLAS.subject({
  id: "networking", title: "Networking & the internet", icon: "Net", group: "Computing & infrastructure",
  blurb: "How data moves between machines: the layered model, IP addresses and routing, TCP and UDP, DNS, HTTP/1.1, HTTP/2 and HTTP/3, TLS and certificates, WebSockets and SSE for streaming, load balancers, CDNs and debugging tools.",
  whyLearn: "Every model API call, every streaming chat response, every multi-GPU cluster and every deployment crosses a network. When a request times out, a certificate fails, or latency doubles, networking knowledge is how you find out why.",
  outcomes: ["Explain the layered model and what happens when you open a URL", "Work with IP addresses, subnets, ports, NAT and private networks", "Compare TCP and UDP and explain connection setup costs", "Understand DNS resolution, HTTP versions, headers, status codes and caching", "Explain TLS, certificates and HTTPS", "Use streaming (SSE, WebSockets), load balancers, CDNs and network debugging tools"],
  chapters: [
  {
    id: "layers", title: "Layers and the journey of a request",
    lead: "Networking is built in layers; each solves one problem and hands off to the next.",
    body: `<table class="mini-table"><thead><tr><th>Layer (TCP/IP)</th><th>Job</th><th>Examples</th></tr></thead><tbody>
<tr><td>Application</td><td>meaning of messages</td><td>HTTP, DNS, SSH, gRPC, WebSocket</td></tr>
<tr><td>Transport</td><td>delivery between programs (ports), reliability</td><td>TCP, UDP, QUIC</td></tr>
<tr><td>Network (Internet)</td><td>addressing and routing between networks</td><td>IPv4, IPv6, ICMP</td></tr>
<tr><td>Link / physical</td><td>moving frames on one local network</td><td>Ethernet, Wi-Fi, InfiniBand</td></tr></tbody></table>
<p><b>What happens when you call <code>https://api.example.com/v1/chat</code>:</b> (1) DNS turns the name into an IP address; (2) your machine opens a TCP (or QUIC) connection to that IP on port 443; (3) TLS handshake negotiates encryption and verifies the server's certificate; (4) the HTTP request (method, path, headers, JSON body) is sent; (5) packets are routed hop by hop across networks; (6) a load balancer forwards to a server, which runs your model call; (7) the response streams back; (8) the connection may be reused for the next request (keep-alive).</p>
<p>Each step adds latency. Reusing connections (one HTTP client object, not a new one per request) avoids repeating steps 1–3.</p>`,
    code: { title: "Time each phase of a request", sh: R`
curl -o /dev/null -s -w "dns %{time_namelookup}s | tcp %{time_connect}s | tls %{time_appconnect}s | first byte %{time_starttransfer}s | total %{time_total}s\n" https://huggingface.co
`, py: R`
import httpx, time
urls = ["https://huggingface.co"] * 5
t = time.perf_counter()
for u in urls: httpx.get(u)                           # new connection every time
print("no reuse", round(time.perf_counter() - t, 2), "s")
t = time.perf_counter()
with httpx.Client() as c:                             # connection pool: DNS+TCP+TLS once
    for u in urls: c.get(u)
print("reused  ", round(time.perf_counter() - t, 2), "s")
` },
    recall: [["Four TCP/IP layers?", "Application, transport, network (internet), link."], ["Steps before an HTTPS request is sent?", "DNS lookup, TCP (or QUIC) connect, TLS handshake."], ["Why reuse an HTTP client?", "Connection pooling avoids repeated DNS/TCP/TLS setup."]],
  },
  {
    id: "ip", title: "IP addresses, ports, subnets and NAT",
    lead: "Addresses find machines; ports find programs on them.",
    body: `<p><b>IPv4</b> addresses are 32 bits (<code>203.0.113.10</code>); <b>IPv6</b> 128 bits (<code>2001:db8::1</code>). <b>CIDR</b> notation <code>10.0.0.0/16</code> means the first 16 bits are the network, leaving 65,536 addresses. Cloud VPCs and Kubernetes clusters are planned with CIDR blocks.</p>
<p><b>Private ranges</b> (10.0.0.0/8, 172.16.0.0/12, 192.168.0.0/16) are not reachable from the internet; <b>NAT</b> lets many private machines share one public IP for outgoing traffic. <code>127.0.0.1</code> / <code>localhost</code> is your own machine; binding a server to <code>0.0.0.0</code> means 'listen on all interfaces' (reachable from outside if the firewall allows).</p>
<p><b>Ports</b> (0–65535) identify services: 22 SSH, 53 DNS, 80 HTTP, 443 HTTPS, 5432 Postgres, 6379 Redis, 8000/8080 dev servers, 6333 Qdrant, 11434 Ollama. A socket is (IP, port, protocol).</p>
<p><b>Routing:</b> packets hop between routers using routing tables; <code>traceroute</code> shows the path. <b>Firewalls / security groups</b> allow or block traffic by address, port and protocol.</p>`,
    code: { title: "Subnet arithmetic and a quick port check", py: R`
import ipaddress, socket
net = ipaddress.ip_network("10.20.0.0/22")
print(net.num_addresses, "addresses,", net[1], "...", net[-2])
print(ipaddress.ip_address("10.20.3.7") in net, ipaddress.ip_address("192.168.1.5").is_private)

def port_open(host, port, timeout=1.0):
    try:
        with socket.create_connection((host, port), timeout=timeout): return True
    except OSError: return False
print("local 8000 open?", port_open("127.0.0.1", 8000))
` },
    recall: [["How many addresses in a /24?", "256."], ["Difference between binding to 127.0.0.1 and 0.0.0.0?", "127.0.0.1 accepts only local connections; 0.0.0.0 listens on all interfaces."], ["Default HTTPS port?", "443."]],
  },
  {
    id: "tcp-udp", title: "TCP, UDP and QUIC",
    lead: "Reliable ordered streams vs fast fire-and-forget datagrams.",
    body: `<p><b>TCP</b> gives a reliable, ordered byte stream: a three-way handshake (SYN, SYN-ACK, ACK) opens the connection; lost packets are retransmitted; flow and congestion control adapt speed. Costs: one round trip to connect, and head-of-line blocking (one lost packet delays everything behind it).</p>
<p><b>UDP</b> sends independent datagrams with no handshake or guarantees: used by DNS, video calls, games, and as the base of QUIC.</p>
<p><b>QUIC</b> (the transport under HTTP/3) runs over UDP, builds in TLS 1.3, sets up in fewer round trips, and avoids head-of-line blocking between streams. Good on mobile and lossy networks.</p>
<p><b>Latency vs bandwidth:</b> latency is delay (ms); bandwidth is capacity (Mb/s). Many small sequential requests are latency-bound; big file downloads are bandwidth-bound. RTT (round-trip time) between continents is ~150 ms no matter how fast your link is; that sets a floor for chatty protocols.</p>`,
    recall: [["TCP handshake?", "SYN, SYN-ACK, ACK."], ["Why does HTTP/3 use QUIC over UDP?", "Faster setup with built-in TLS and no head-of-line blocking across streams."], ["Latency vs bandwidth?", "Delay per trip vs data capacity per second."]],
  },
  {
    id: "dns", title: "DNS: names to addresses",
    lead: "The internet's phone book, and a surprisingly common cause of outages.",
    body: `<p>Resolving <code>api.example.com</code>: your resolver asks a root server → the <code>.com</code> TLD servers → example.com's authoritative servers, then caches the answer for its <b>TTL</b>.</p>
<p><b>Record types:</b> A (IPv4), AAAA (IPv6), CNAME (alias to another name), MX (mail), TXT (verification, SPF), NS (delegation). Custom domains for GitHub Pages use a CNAME to <code>username.github.io</code> or A records to GitHub's IPs.</p>
<p>Low TTLs allow quick failover but more lookups; changes propagate as caches expire. Inside Kubernetes, DNS gives services names like <code>vllm.inference.svc.cluster.local</code>.</p>`,
    code: { title: "Look up records", sh: R`
dig +short huggingface.co A
dig +short www.github.com CNAME
dig huggingface.co +trace | tail -5      # follow the delegation chain
nslookup api.openai.com
` },
    recall: [["A vs CNAME?", "A maps a name to an IPv4 address; CNAME aliases a name to another name."], ["What is a TTL?", "How long resolvers may cache a record."], ["Record for an IPv6 address?", "AAAA."]],
  },
  {
    id: "http", title: "HTTP: methods, status codes, headers, versions",
    lead: "The protocol of every web API, including every LLM API.",
    body: `<p>A request has a <b>method</b> (GET read, POST create/act, PUT replace, PATCH update, DELETE remove), a <b>path</b> and query string, <b>headers</b> (Authorization, Content-Type, Accept, User-Agent, Idempotency-Key) and an optional <b>body</b> (usually JSON). A response has a <b>status code</b>, headers and a body.</p>
<table class="mini-table"><tbody><tr><td>2xx success</td><td>200 OK, 201 Created, 204 No Content</td></tr>
<tr><td>3xx redirect</td><td>301 permanent, 302/307 temporary, 304 not modified (cache)</td></tr>
<tr><td>4xx client error</td><td>400 bad request, 401 unauthenticated, 403 forbidden, 404 not found, 409 conflict, 413 too large, 422 validation error, <b>429 rate limited</b></td></tr>
<tr><td>5xx server error</td><td>500 internal, 502 bad gateway, <b>503 unavailable / overloaded</b>, 504 gateway timeout</td></tr></tbody></table>
<p><b>Retry rules:</b> retry 429, 503 and network errors with exponential back-off and jitter (respect the <code>Retry-After</code> header); do not retry 400/401/403/422, which will fail again. Make non-idempotent retries safe with idempotency keys.</p>
<p><b>Versions:</b> HTTP/1.1 (text, one request at a time per connection), HTTP/2 (binary, many multiplexed streams on one connection; used by gRPC), HTTP/3 (over QUIC). <b>Caching</b> headers (Cache-Control, ETag) let browsers and CDNs reuse responses. <b>CORS</b> headers control which websites' JavaScript may call your API.</p>`,
    code: { title: "Respectful retries for a model API", py: R`
import httpx, random, time
RETRYABLE = {429, 500, 502, 503, 504}
def post_with_retry(client, url, json, max_tries=5):
    for attempt in range(max_tries):
        try:
            r = client.post(url, json=json, timeout=60)
        except (httpx.ConnectError, httpx.ReadTimeout):
            r = None
        if r is not None and r.status_code < 400: return r.json()
        if r is not None and r.status_code not in RETRYABLE: r.raise_for_status()   # e.g. 400/401: fix the request
        wait = float(r.headers.get("retry-after", 0)) if r is not None else 0
        time.sleep(max(wait, 0.5 * 2 ** attempt) + random.random() * 0.3)       # back-off + jitter
    raise RuntimeError("gave up after retries")
` },
    recall: [["Status code for rate limiting?", "429 Too Many Requests."], ["Which errors should you retry?", "429, 5xx (esp. 503) and network timeouts, with back-off; not 4xx validation/auth errors."], ["Main gain of HTTP/2?", "Multiplexing many requests over one connection."]],
  },
  {
    id: "tls", title: "TLS, certificates and HTTPS",
    lead: "Encryption and identity for every connection that matters.",
    body: `<p><b>TLS</b> provides confidentiality (encryption), integrity (tamper detection) and authentication (you are talking to the real server). In the handshake, the server presents a <b>certificate</b>: its public key and domain name signed by a <b>certificate authority (CA)</b> your system trusts. Client and server agree on session keys using asymmetric cryptography (ECDHE), then switch to fast symmetric encryption (AES-GCM, ChaCha20).</p>
<p><b>Certificates in practice:</b> Let's Encrypt issues free 90-day certificates automatically (certbot, Caddy, cloud load balancers do this for you). Common errors: expired certificate, name mismatch, missing intermediate certificate, or a corporate proxy re-signing traffic with its own CA (set <code>SSL_CERT_FILE</code> / <code>REQUESTS_CA_BUNDLE</code> to trust it; never disable verification).</p>
<p><b>mTLS</b> (mutual TLS) makes clients present certificates too, used between internal services (service meshes).</p>`,
    code: { title: "Inspect a certificate", sh: R`
openssl s_client -connect huggingface.co:443 -servername huggingface.co </dev/null 2>/dev/null \
  | openssl x509 -noout -subject -issuer -dates
python -c "import ssl, certifi; print(ssl.get_default_verify_paths()); print(certifi.where())"
` },
    recall: [["Three guarantees of TLS?", "Confidentiality, integrity, authentication."], ["Who signs a website certificate?", "A certificate authority trusted by clients."], ["Right fix for a corporate proxy TLS error?", "Trust the proxy's CA bundle; never disable verification."]],
  },
  {
    id: "streaming", title: "Streaming, real-time and RPC",
    lead: "Chat apps stream tokens; voice agents need real-time; services talk over RPC.",
    body: `<p><b>Server-Sent Events (SSE):</b> one long HTTP response with <code>data: ...</code> lines; server → client only; simple, works through most proxies. Used by OpenAI, Anthropic and most LLM APIs for token streaming.</p>
<p><b>WebSockets:</b> full-duplex messages over one upgraded HTTP connection; used for realtime voice/agent sessions and collaborative apps. <b>WebRTC</b>: peer-to-peer audio/video with low latency (voice agents in browsers).</p>
<p><b>gRPC:</b> typed RPC over HTTP/2 with Protocol Buffers; efficient for internal service-to-service calls (Triton inference server, many ML platforms).</p>
<p><b>Proxies and timeouts:</b> load balancers and reverse proxies may buffer or cut long responses; disable buffering for SSE (e.g. <code>X-Accel-Buffering: no</code> on nginx) and raise idle timeouts for long generations.</p>`,
    code: { title: "Consume an SSE token stream", py: R`
import httpx, json, os
payload = {"model": os.getenv("MODEL", "deepseek-chat"), "stream": True,
           "messages": [{"role": "user", "content": "Count to five."}]}
with httpx.stream("POST", os.getenv("BASE_URL", "https://api.deepseek.com") + "/chat/completions",
                  headers={"Authorization": "Bearer " + os.getenv("API_KEY", "")}, json=payload, timeout=60) as r:
    for line in r.iter_lines():
        if not line.startswith("data: "): continue
        data = line[6:]
        if data == "[DONE]": break
        delta = json.loads(data)["choices"][0]["delta"].get("content")
        if delta: print(delta, end="", flush=True)
` },
    recall: [["SSE vs WebSocket?", "SSE: one-way server→client over HTTP; WebSocket: two-way full-duplex."], ["What does gRPC use?", "HTTP/2 + Protocol Buffers."], ["Why can a proxy break streaming?", "Buffering responses or idle timeouts cutting long connections."]],
  },
  {
    id: "scale", title: "Load balancers, CDNs, proxies and debugging",
    lead: "The pieces between users and your servers, and the tools to see what is happening.",
    body: `<p><b>Reverse proxy</b> (nginx, Caddy, Envoy, Traefik): terminates TLS, routes paths to services, compresses, rate-limits. <b>Load balancer</b>: spreads traffic across servers (round robin, least connections, consistent hashing for cache affinity; LLM-aware routers send requests with the same prefix to the same replica to reuse its KV cache). Layer 4 (TCP) vs layer 7 (HTTP-aware). Health checks remove dead instances.</p>
<p><b>CDN</b> (Cloudflare, Fastly, CloudFront): caches static content near users (like this site on GitHub Pages' CDN), absorbs attacks, and can run edge functions.</p>
<p><b>API gateway</b>: authentication, quotas, request logging, versioning in front of APIs.</p>
<p><b>Debugging toolkit:</b> <code>ping</code> (reachability, RTT), <code>traceroute</code>/<code>mtr</code> (path), <code>dig</code> (DNS), <code>curl -v</code> (HTTP and TLS details), <code>ss -tlnp</code> (listening ports), <code>tcpdump</code>/Wireshark (packets), browser DevTools Network tab.</p>`,
    code: { title: "Is my server listening, and can I reach it?", sh: R`
ss -tlnp | grep 8000                    # is something listening on 8000, and which process?
curl -v http://localhost:8000/healthz   # local check
curl -v https://my-api.example.com/healthz   # through DNS, TLS, load balancer
mtr -rwc 20 my-api.example.com          # packet loss / latency per hop
` },
    recall: [["L4 vs L7 load balancing?", "L4 routes TCP connections; L7 understands HTTP (paths, headers)."], ["Why prefix-aware routing for LLM servers?", "Requests sharing a prompt prefix reuse the same replica's KV cache."], ["Command to list listening ports with processes?", "ss -tlnp."]],
  },
  ],
  cheats: [
    ["Layers", "app (HTTP/DNS) · transport (TCP/UDP/QUIC) · network (IP) · link"],
    ["Request path", "DNS → TCP/QUIC → TLS → HTTP → LB → server; reuse connections"],
    ["Addresses", "IPv4/IPv6 · CIDR /16 /24 · private ranges · NAT · 0.0.0.0 vs 127.0.0.1"],
    ["Ports", "22 SSH · 53 DNS · 80/443 · 5432 PG · 6379 Redis · 11434 Ollama"],
    ["TCP vs UDP", "reliable ordered + handshake vs datagrams; QUIC = UDP + TLS + streams"],
    ["DNS", "A · AAAA · CNAME · TXT · MX · TTL"],
    ["HTTP", "methods · 2xx/3xx/4xx/5xx · retry 429/503 with back-off · HTTP/2 multiplexing"],
    ["TLS", "certificates · CAs · Let's Encrypt · never disable verification"],
    ["Streaming", "SSE (LLM tokens) · WebSocket · WebRTC · gRPC"],
    ["Tools", "ping · mtr · dig · curl -v · ss -tlnp · tcpdump"],
  ],
  projects: [["Request anatomy", "Use curl -w timings and Wireshark to document every phase of one HTTPS API call."], ["Streaming proxy", "Write a small proxy that forwards SSE from a model API to a browser page and shows tokens as they arrive."]],
  resources: [["High Performance Browser Networking (free)", "https://hpbn.co/"], ["MDN: An overview of HTTP", "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview"], ["Cloudflare Learning Center", "https://www.cloudflare.com/learning/"], ["Beej's Guide to Network Programming", "https://beej.us/guide/bgnet/"]],
});
})();
