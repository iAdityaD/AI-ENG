/* Subject: Cloud, containers, Kubernetes and serverless */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "cloud", title: "Cloud, containers & serverless", icon: "☁", group: "Computing & infrastructure",
  blurb: "Where AI systems run: cloud service models, compute, storage and networking in AWS/GCP/Azure, Docker containers, Kubernetes, serverless functions and serverless GPUs, infrastructure as code, and cost control.",
  whyLearn: "Almost every AI product is deployed to a cloud. Knowing the building blocks lets you ship a demo in an afternoon, scale it when it works, and avoid a surprise bill.",
  outcomes: ["Explain IaaS, PaaS, SaaS and serverless, and regions/zones", "Map core services across AWS, Google Cloud and Azure", "Build and run Docker images properly", "Deploy and scale workloads on Kubernetes, including GPUs", "Use serverless functions and serverless GPU platforms", "Define infrastructure as code and control cloud costs"],
  chapters: [
  {
    id: "models", title: "Cloud computing models",
    lead: "Renting computers by the second instead of buying them, at different levels of abstraction.",
    sections: [
      { t: "Service models", body: `<p>The more the provider manages, the less you control and the faster you ship:</p>`,
        diagram: D.stack([{ t: "On-premises: you manage everything" }, { t: "IaaS: VMs, disks, networks (EC2, Compute Engine)", c: "acc" }, { t: "Containers / Kubernetes (EKS, GKE, AKS)", c: "vio" }, { t: "PaaS: push code (App Engine, Cloud Run, Render)", c: "alt" }, { t: "Serverless functions (Lambda, Cloud Functions)", c: "hi" }, { t: "SaaS / model APIs: just call it" }], { label: "abstraction ladder" }), caption: "Moving up the ladder trades control for less operational work." },
      { t: "Regions, zones and the shared responsibility model", body: `<p>Providers run <b>regions</b> (e.g. ap-south-1 Mumbai, asia-south1) made of isolated <b>availability zones</b>. Run across zones for resilience; pick regions near users and compliant with data-residency rules (India's DPDP Act, EU GDPR). GPU availability varies by region. Security is shared: the provider secures the hardware and platform; you secure your configuration, identities, data and code.</p>` },
      { t: "Pricing models", body: `<p>On-demand (per second/hour), reserved or committed-use discounts (1–3 years), <b>spot/preemptible</b> (up to ~60–90% cheaper, can be reclaimed with short notice: good for checkpointed training and batch jobs), and serverless pay-per-request. Data <b>egress</b> (data leaving the cloud) is billed and often forgotten.</p>` },
    ],
    recall: [["IaaS vs PaaS?", "IaaS rents VMs/networks you manage; PaaS runs your code with the platform managed."], ["Region vs availability zone?", "A region is a geographic area; zones are isolated data centres within it."], ["What are spot instances good for?", "Interruptible work like checkpointed training and batch jobs."]],
  },
  {
    id: "services", title: "Core services across AWS, Google Cloud and Azure",
    lead: "Different names, same building blocks.",
    body: `<table class="mini-table"><thead><tr><th>Need</th><th>AWS</th><th>Google Cloud</th><th>Azure</th></tr></thead><tbody>
<tr><td>Virtual machines (incl. GPUs)</td><td>EC2 (P5/P6, G6 instances)</td><td>Compute Engine (A3/A4, G2)</td><td>Virtual Machines (ND/NC series)</td></tr>
<tr><td>Object storage</td><td>S3</td><td>Cloud Storage</td><td>Blob Storage</td></tr>
<tr><td>Managed Kubernetes</td><td>EKS</td><td>GKE</td><td>AKS</td></tr>
<tr><td>Containers without servers</td><td>App Runner, ECS Fargate</td><td>Cloud Run (also with GPUs)</td><td>Container Apps</td></tr>
<tr><td>Functions</td><td>Lambda</td><td>Cloud Run functions</td><td>Azure Functions</td></tr>
<tr><td>Managed Postgres</td><td>RDS / Aurora</td><td>Cloud SQL / AlloyDB</td><td>Azure Database for PostgreSQL</td></tr>
<tr><td>Queues / events</td><td>SQS, SNS, EventBridge</td><td>Pub/Sub, Eventarc</td><td>Service Bus, Event Grid</td></tr>
<tr><td>Data warehouse</td><td>Redshift</td><td>BigQuery</td><td>Fabric / Synapse</td></tr>
<tr><td>ML platform</td><td>SageMaker</td><td>Vertex AI</td><td>Azure Machine Learning / AI Foundry</td></tr>
<tr><td>Foundation model APIs</td><td>Bedrock (Claude, Llama, Mistral, DeepSeek, Qwen...)</td><td>Vertex AI (Gemini, Claude, open models)</td><td>Azure AI Foundry (OpenAI, others)</td></tr>
<tr><td>Accelerators</td><td>NVIDIA, Trainium, Inferentia</td><td>NVIDIA, TPU</td><td>NVIDIA, AMD, Maia</td></tr>
<tr><td>Identity</td><td>IAM</td><td>IAM</td><td>Entra ID + RBAC</td></tr></tbody></table>
<p>Chinese clouds (Alibaba Cloud with Model Studio for Qwen, Huawei Cloud with Ascend, Tencent Cloud, Volcano Engine for Doubao) and GPU clouds (CoreWeave, Lambda, Nebius, RunPod) complete the picture.</p>`,
    code: { title: "Object storage from Python (S3 API, also works with R2, MinIO, GCS interop)", py: R`
import boto3
s3 = boto3.client("s3")                                     # credentials from env / IAM role, never hard-coded
s3.upload_file("out/adapter/adapter_model.safetensors", "my-models", "support-lora/v3/adapter.safetensors")
url = s3.generate_presigned_url("get_object", Params={"Bucket": "my-models", "Key": "support-lora/v3/adapter.safetensors"}, ExpiresIn=3600)
print(url[:80], "...")                                      # time-limited download link
for obj in s3.list_objects_v2(Bucket="my-models", Prefix="support-lora/").get("Contents", []):
    print(obj["Key"], obj["Size"])
` },
    recall: [["AWS, GCP and Azure object storage names?", "S3, Cloud Storage, Blob Storage."], ["Where can you call Claude or Llama on AWS?", "Amazon Bedrock."], ["What is a presigned URL?", "A time-limited URL granting access to one object without credentials."]],
  },
  {
    id: "docker", title: "Containers with Docker",
    lead: "Package an app with everything it needs so it runs the same everywhere.",
    sections: [
      { t: "Images, containers, layers and registries", body: `<p>An <b>image</b> is a read-only template built in <b>layers</b> from a <b>Dockerfile</b>; a <b>container</b> is a running instance with its own filesystem view, process space and network. Images live in <b>registries</b> (Docker Hub, GitHub Container Registry, ECR, Artifact Registry). Layers are cached: order Dockerfile steps from least to most frequently changing so rebuilds are fast.</p>`,
        diagram: D.flow([{ t: "Dockerfile" }, { t: "docker build", c: "acc" }, { t: "Image (layers)", c: "vio" }, { t: "docker push → registry" }, { t: "docker run → container", c: "alt" }]) },
      { t: "A good Dockerfile for an AI API", code: { title: "Dockerfile", sh: R`
FROM python:3.12-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
RUN pip install --no-cache-dir uv
WORKDIR /app
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev            # dependencies layer: cached unless the lock changes
COPY src ./src                           # code changes only rebuild from here
RUN useradd -m app && chown -R app /app
USER app
EXPOSE 8000
HEALTHCHECK CMD python -c "import urllib.request; urllib.request.urlopen('http://localhost:8000/healthz')"
CMD ["/app/.venv/bin/uvicorn", "src.app:app", "--host", "0.0.0.0", "--port", "8000"]` } },
      { t: "Everyday commands", syntax: R`
docker build -t ghcr.io/me/docs-api:1.4 .
docker run --rm -p 8000:8000 --env-file .env ghcr.io/me/docs-api:1.4
docker run --gpus all --rm nvidia/cuda:12.6.0-base-ubuntu24.04 nvidia-smi   # GPU access (NVIDIA Container Toolkit)
docker ps; docker logs -f <id>; docker exec -it <id> bash
docker push ghcr.io/me/docs-api:1.4`, lang: "sh" },
      { t: "Docker Compose for local stacks", body: `<p>Run the API, Postgres with pgvector, Redis and a local model server together with one command.</p>`, code: { title: "compose.yaml", sh: R`
services:
  api:
    build: .
    ports: ["8000:8000"]
    env_file: .env
    depends_on: [db, redis]
  db:
    image: pgvector/pgvector:pg17
    environment: { POSTGRES_PASSWORD: dev }
    volumes: ["pgdata:/var/lib/postgresql/data"]
  redis:
    image: redis:7
  ollama:
    image: ollama/ollama
    ports: ["11434:11434"]
volumes: { pgdata: {} }
# docker compose up -d` } },
    ],
    pitfalls: ["Baking secrets or multi-GB model weights into images.", "Running as root inside the container.", "Using the 'latest' tag in production instead of a version or digest.", "Building amd64 images on an Apple-silicon laptop without --platform and wondering why they fail on servers."],
    recall: [["Image vs container?", "Image: immutable template; container: a running instance."], ["Why copy the lock file before the code?", "Dependency layers stay cached when only code changes."], ["How do containers access NVIDIA GPUs?", "NVIDIA Container Toolkit + docker run --gpus."]],
  },
  {
    id: "kubernetes", title: "Kubernetes",
    lead: "An operating system for a cluster: you declare what should run, it keeps reality matching.",
    sections: [
      { t: "Core objects", body: `<ul><li><b>Pod</b>: one or more containers scheduled together (the unit of deployment).</li><li><b>Deployment</b>: keeps N identical pods running, rolls out new versions gradually.</li><li><b>Service</b>: a stable name and load-balanced address for a set of pods.</li><li><b>Ingress / Gateway</b>: routes external HTTP traffic to services.</li><li><b>ConfigMap / Secret</b>: configuration and credentials.</li><li><b>Job / CronJob</b>: run-to-completion and scheduled tasks.</li><li><b>HorizontalPodAutoscaler</b>: scales pods on metrics.</li><li><b>Namespace</b>: isolation of teams or environments.</li></ul>`,
        diagram: D.flow([{ t: "Ingress", s: "api.example.com" }, { t: "Service", s: "stable virtual IP", c: "vio" }, [{ t: "Pod (v2)", c: "acc" }, { t: "Pod (v2)", c: "acc" }, { t: "Pod (v2)", c: "acc" }], { t: "Deployment keeps 3 running", c: "alt" }]) },
      { t: "Deploying a GPU model server", code: { title: "vllm-deployment.yaml", sh: R`
apiVersion: apps/v1
kind: Deployment
metadata: { name: vllm, namespace: inference }
spec:
  replicas: 2
  selector: { matchLabels: { app: vllm } }
  template:
    metadata: { labels: { app: vllm } }
    spec:
      containers:
        - name: vllm
          image: vllm/vllm-openai:latest      # pin a version in production
          args: ["--model", "Qwen/Qwen3-8B", "--max-model-len", "32768"]
          ports: [{ containerPort: 8000 }]
          resources: { limits: { nvidia.com/gpu: 1 } }      # schedule onto a GPU node
          readinessProbe: { httpGet: { path: /health, port: 8000 }, initialDelaySeconds: 60 }
---
apiVersion: v1
kind: Service
metadata: { name: vllm, namespace: inference }
spec: { selector: { app: vllm }, ports: [{ port: 80, targetPort: 8000 }] }
# kubectl apply -f vllm-deployment.yaml ; kubectl -n inference get pods ; kubectl -n inference logs -f deploy/vllm` } },
      { t: "AI on Kubernetes", body: `<p>GPU operator and device plugins expose GPUs; node pools separate CPU and GPU machines; <b>KServe</b>, <b>KubeRay</b>, <b>llm-d</b> and the Gateway API inference extension handle model serving and LLM-aware routing; Kueue and Volcano schedule batch training; Karpenter or cluster autoscaler add nodes on demand.</p>`, tip: "Kubernetes is powerful but heavy. For one or two services, a container platform (Cloud Run, App Runner, Fly.io, Railway, Modal) is usually faster to run." },
    ],
    recall: [["Pod vs Deployment?", "Pod: running containers; Deployment: keeps N pods of a version and manages rollouts."], ["How does a pod request a GPU?", "resources.limits nvidia.com/gpu: 1 (with the NVIDIA device plugin)."], ["What gives pods a stable address?", "A Service."]],
  },
  {
    id: "serverless", title: "Serverless functions and serverless GPUs",
    lead: "Write a function, upload it, pay only when it runs.",
    sections: [
      { t: "How serverless works", body: `<p>The platform runs your code in response to events (HTTP request, queue message, file upload, schedule), scales from zero to thousands of instances automatically, and bills per request and execution time. Trade-offs: <b>cold starts</b> (first request after idle loads the runtime: 100 ms to seconds, much more for big models), execution time limits, statelessness, limited memory/GPU, and vendor-specific APIs.</p>`,
        diagram: D.flow([{ t: "Event", s: "HTTP · queue · upload · cron" }, { t: "Platform starts instance", s: "cold start if idle", c: "vio" }, { t: "Your function", c: "acc" }, { t: "Scale to N, then back to 0", c: "alt" }]) },
      { t: "A Lambda-style function", code: R`
# AWS Lambda handler (Python); the same shape works on most function platforms
import json, os, urllib.request
def handler(event, context):
    body = json.loads(event.get("body") or "{}")
    text = body.get("text", "")[:4000]
    req = urllib.request.Request(os.environ["LLM_URL"], method="POST",
        headers={"Authorization": "Bearer " + os.environ["LLM_KEY"], "Content-Type": "application/json"},
        data=json.dumps({"model": os.environ["LLM_MODEL"], "messages": [{"role": "user", "content": "Summarise: " + text}]}).encode())
    with urllib.request.urlopen(req, timeout=25) as r:
        summary = json.load(r)["choices"][0]["message"]["content"]
    return {"statusCode": 200, "body": json.dumps({"summary": summary})}` },
      { t: "Serverless GPUs", body: `<p>Platforms such as <b>Modal</b>, <b>Replicate</b>, <b>Baseten</b>, RunPod Serverless, Hugging Face Inference Endpoints, Cloud Run with GPUs and Cloudflare Workers AI run models on GPUs that scale to zero. Great for spiky or low traffic and demos; at high steady traffic, dedicated GPUs are cheaper. Reduce cold starts with smaller models, weight caching on fast storage, snapshotting and a minimum of one warm instance.</p>`, code: R`
# Modal: a GPU function in Python (pip install modal; modal deploy app.py)
import modal
app = modal.App("embedder")
image = modal.Image.debian_slim().pip_install("sentence-transformers")

@app.cls(gpu="L4", image=image, scaledown_window=300)
class Embedder:
    @modal.enter()
    def load(self):
        from sentence_transformers import SentenceTransformer
        self.model = SentenceTransformer("BAAI/bge-small-en-v1.5")   # loaded once per container

    @modal.method()
    def embed(self, texts: list[str]) -> list[list[float]]:
        return self.model.encode(texts, normalize_embeddings=True).tolist()` },
      { t: "Edge functions", body: `<p>Cloudflare Workers, Vercel/Netlify functions and Deno Deploy run small JavaScript/WASM functions in data centres near users with almost no cold start: ideal for auth checks, routing, and proxying model APIs to keep keys off the client.</p>` },
    ],
    recall: [["What is a cold start?", "Latency to start a new instance after idle (runtime + code/model loading)."], ["When are serverless GPUs cheaper than dedicated?", "Spiky or low-volume traffic; dedicated wins at high steady load."], ["Name two serverless GPU platforms.", "Modal, Replicate (also Baseten, RunPod Serverless, HF Endpoints, Cloud Run GPUs)."]],
  },
  {
    id: "iac", title: "Infrastructure as code, environments and cost",
    lead: "Click-ops does not scale or reproduce. Describe infrastructure in code and review it like code.",
    sections: [
      { t: "Infrastructure as code", body: `<p><b>Terraform / OpenTofu</b> (declarative, multi-cloud), <b>Pulumi</b> (real languages such as Python/TypeScript), AWS CDK, and cloud-specific templates. Workflow: write → <code>plan</code> (preview changes) → review in a PR → <code>apply</code>. State files record what exists; store them remotely with locking.</p>`, code: { title: "Terraform: a bucket and a Cloud Run service", sh: R`
resource "google_storage_bucket" "models" {
  name     = "my-team-models"
  location = "ASIA-SOUTH1"
  uniform_bucket_level_access = true
}
resource "google_cloud_run_v2_service" "api" {
  name     = "docs-api"
  location = "asia-south1"
  template {
    containers { image = "asia-south1-docker.pkg.dev/my-proj/apps/docs-api:1.4" }
    scaling { min_instance_count = 0
              max_instance_count = 10 }
  }
}
# terraform init && terraform plan && terraform apply` } },
      { t: "Environments", body: `<p>Separate dev, staging and production (ideally separate accounts/projects), with the same code and different variables. Promote the same built artefact (image digest) through environments.</p>` },
      { t: "Cost control (FinOps)", body: `<ul><li>Set <b>budgets and alerts</b> on day one; tag resources by team and project.</li><li>Turn off idle GPUs (the most common surprise bill); auto-shutdown notebooks.</li><li>Right-size instances; use spot for training; scale to zero where possible.</li><li>Watch egress, NAT gateway, logging and managed-service minimums.</li><li>For LLM APIs: per-key spend limits, routing to cheaper models, caching.</li></ul>`, warn: "A forgotten 8×H100 instance costs several hundred dollars per day. Always set budget alerts." },
    ],
    recall: [["Terraform workflow?", "write → plan → review → apply."], ["Why separate cloud accounts per environment?", "Isolation of permissions, blast radius and costs."], ["First cost control to set up?", "Budgets with alerts."]],
  },
  ],
  cheats: [
    ["Models", "on-prem → IaaS → containers/K8s → PaaS → functions → SaaS/APIs"],
    ["Pricing", "on-demand · reserved · spot (checkpoint!) · per-request · egress"],
    ["Mapping", "EC2/GCE/VM · S3/GCS/Blob · EKS/GKE/AKS · Lambda/Cloud Run fn/Functions · Bedrock/Vertex/Foundry"],
    ["Docker", "Dockerfile → image (layers) → registry → container; slim, non-root, no secrets, pinned tags"],
    ["Compose", "api + db + redis + model server locally"],
    ["Kubernetes", "Pod · Deployment · Service · Ingress · ConfigMap/Secret · Job · HPA · nvidia.com/gpu"],
    ["Serverless", "events · scale to zero · cold starts · limits; Modal/Replicate for GPUs"],
    ["IaC", "Terraform/OpenTofu · Pulumi · plan → review → apply · remote state"],
    ["FinOps", "budgets + alerts · tags · kill idle GPUs · right-size · spot"],
  ],
  projects: [["Ship a demo", "Containerise a FastAPI + RAG app, deploy to Cloud Run or App Runner with a managed Postgres, and set a budget alert."], ["GPU on Kubernetes", "Use a managed cluster (or kind locally for the CPU parts) to deploy vLLM with a Service and autoscaling."], ["Serverless embedder", "Deploy an embedding model on Modal and measure cold-start and warm latency."]],
  resources: [["Docker getting started", "https://docs.docker.com/get-started/"], ["Kubernetes basics tutorial", "https://kubernetes.io/docs/tutorials/kubernetes-basics/"], ["Terraform tutorials", "https://developer.hashicorp.com/terraform/tutorials"], ["AWS Skill Builder", "https://skillbuilder.aws/"], ["Google Cloud Skills Boost", "https://www.cloudskillsboost.google/"], ["Modal docs", "https://modal.com/docs"]],
});
})();
