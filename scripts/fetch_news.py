#!/usr/bin/env python3
"""Build data/news.json: recent news for AI engineers from public RSS, Atom and RDF feeds.

Usage:
    python3 scripts/fetch_news.py [output.json]        (default: data/news.json)

Standard library only. Each feed is fetched with a 20 second timeout; a feed that fails is
recorded in "sources" and skipped. Items are cleaned (HTML stripped, summaries shortened),
filtered (general feeds keep only AI-engineering items, nothing older than 30 days),
tagged, scored for relevance to the AI engineer role, de-duplicated and sorted newest first.
If every feed fails, the existing output file is left untouched and the script still exits 0,
so a news problem never blocks a deploy.
"""
from __future__ import annotations

import concurrent.futures
import datetime as dt
import email.utils
import html
import json
import os
import re
import sys
import tempfile
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

USER_AGENT = "AI-Engineer-Atlas-news-bot/1.0"
TIMEOUT = 20
MAX_BYTES = 5 * 1024 * 1024
MAX_PER_SOURCE = 12
MAX_TOTAL = 120
MAX_AGE_DAYS = 30
SUMMARY_CHARS = 280

FEEDS = [
    {"name": "Hugging Face blog", "url": "https://huggingface.co/blog/feed.xml", "site": "https://huggingface.co/blog", "kind": "ai"},
    {"name": "OpenAI", "url": "https://openai.com/news/rss.xml", "site": "https://openai.com/news/", "kind": "ai"},
    {"name": "Google DeepMind", "url": "https://deepmind.google/blog/rss.xml", "site": "https://deepmind.google/discover/blog/", "kind": "ai"},
    {"name": "Google Research", "url": "https://research.google/blog/rss/", "site": "https://research.google/blog/", "kind": "ai"},
    {"name": "Simon Willison", "url": "https://simonwillison.net/atom/everything/", "site": "https://simonwillison.net/", "kind": "ai"},
    {"name": "Latent Space", "url": "https://www.latent.space/feed", "site": "https://www.latent.space/", "kind": "ai"},
    {"name": "GitHub blog: AI and ML", "url": "https://github.blog/ai-and-ml/feed/", "site": "https://github.blog/ai-and-ml/", "kind": "ai"},
    {"name": "AWS Machine Learning blog", "url": "https://aws.amazon.com/blogs/machine-learning/feed/", "site": "https://aws.amazon.com/blogs/machine-learning/", "kind": "ai"},
    {"name": "NVIDIA developer blog", "url": "https://developer.nvidia.com/blog/feed", "site": "https://developer.nvidia.com/blog/", "kind": "ai"},
    {"name": "Spring blog", "url": "https://spring.io/blog.atom", "site": "https://spring.io/blog", "kind": "ai"},
    {"name": "InfoQ AI, ML and data engineering", "url": "https://feed.infoq.com/ai-ml-data-eng/", "site": "https://www.infoq.com/ai-ml-data-eng/", "kind": "ai"},
    {"name": "TechCrunch AI", "url": "https://techcrunch.com/category/artificial-intelligence/feed/", "site": "https://techcrunch.com/category/artificial-intelligence/", "kind": "ai"},
    {"name": "The Verge AI", "url": "https://www.theverge.com/rss/ai-artificial-intelligence/index.xml", "site": "https://www.theverge.com/ai-artificial-intelligence", "kind": "ai"},
    {"name": "MIT Technology Review AI", "url": "https://www.technologyreview.com/topic/artificial-intelligence/feed", "site": "https://www.technologyreview.com/topic/artificial-intelligence/", "kind": "ai"},
    {"name": "arXiv cs.CL", "url": "https://rss.arxiv.org/rss/cs.CL", "site": "https://arxiv.org/list/cs.CL/recent", "kind": "ai", "limit": 6},
    {"name": "Hacker News front page", "url": "https://hnrss.org/frontpage", "site": "https://news.ycombinator.com/", "kind": "general"},
]

# Tag -> keywords (matched case-insensitively on word boundaries in the title and summary).
TAGS = {
    "Models": ["llm", "llms", "language model", "foundation model", "gpt", "gpt-5", "claude", "gemini", "llama", "qwen", "deepseek", "mistral", "gemma", "kimi", "open weights", "open-weight", "multimodal", "reasoning model", "model release", "checkpoint", "benchmark", "frontier model"],
    "Agents": ["agent", "agents", "agentic", "tool use", "tool calling", "function calling", "mcp", "model context protocol", "computer use", "coding agent", "copilot", "autonomous", "multi-agent"],
    "RAG and search": ["rag", "retrieval", "retrieval-augmented", "vector database", "vector search", "embedding", "embeddings", "semantic search", "reranker", "reranking", "knowledge graph", "search"],
    "Inference and GPUs": ["inference", "gpu", "gpus", "cuda", "tpu", "nvidia", "h100", "b200", "blackwell", "quantization", "quantisation", "vllm", "sglang", "tensorrt", "latency", "throughput", "kv cache", "serving", "kernel", "triton", "accelerator", "flops"],
    "Tools and frameworks": ["pytorch", "tensorflow", "jax", "hugging face", "transformers", "langchain", "llamaindex", "langgraph", "dspy", "sdk", "api", "open source", "library", "framework", "python", "rust", "kubernetes", "docker"],
    "Research": ["paper", "arxiv", "research", "study", "we propose", "state-of-the-art", "dataset", "training", "fine-tuning", "fine-tune", "reinforcement learning", "rlhf", "distillation", "scaling law", "pretraining", "pre-training"],
    "Industry and jobs": ["funding", "raises", "acquires", "acquisition", "startup", "layoffs", "hiring", "jobs", "engineer", "engineers", "enterprise", "pricing", "revenue", "valuation", "partnership", "launch", "launches"],
    "Safety and policy": ["safety", "alignment", "regulation", "policy", "eu ai act", "copyright", "lawsuit", "privacy", "security", "jailbreak", "prompt injection", "red team", "red-teaming", "governance", "deepfake", "misinformation"],
    "Java and Spring": ["java", "jvm", "spring", "spring boot", "spring ai", "langchain4j", "kotlin", "jdk", "graalvm", "quarkus", "micronaut"],
}

# A "general" feed item must match one of these to count as AI engineering news.
AI_KEYWORDS = [
    "ai", "a.i.", "artificial intelligence", "machine learning", "deep learning", "neural", "neural network", "llm", "llms",
    "language model", "gpt", "chatgpt", "openai", "anthropic", "claude", "gemini", "deepmind", "mistral", "llama",
    "hugging face", "huggingface", "transformer", "transformers", "diffusion", "agent", "agents", "agentic", "rag",
    "embedding", "embeddings", "inference", "fine-tuning", "fine-tune", "prompt", "prompting", "copilot", "mcp",
    "pytorch", "tensorflow", "gpu", "gpus", "nvidia", "cuda", "vector database", "chatbot", "deepseek", "qwen",
]

# Words that make an item more relevant to the AI engineer role (title hits count double).
ROLE_KEYWORDS = [
    "llm", "agent", "agents", "agentic", "rag", "retrieval", "embedding", "embeddings", "inference", "fine-tuning",
    "evaluation", "evals", "prompt", "tool calling", "function calling", "mcp", "vllm", "serving", "latency",
    "open source", "open weights", "api", "sdk", "pytorch", "deployment", "production", "benchmark", "context window",
    "structured output", "guardrails", "observability", "cost", "gpu", "quantization", "spring ai", "langchain4j",
]

_PATTERN_CACHE: dict[str, re.Pattern] = {}


def _kw_pattern(words: list[str]) -> re.Pattern:
    key = "\u0000".join(words)
    if key not in _PATTERN_CACHE:
        alts = sorted((re.escape(w) for w in words), key=len, reverse=True)
        _PATTERN_CACHE[key] = re.compile(r"(?<![\w-])(?:" + "|".join(alts) + r")(?![\w-])", re.IGNORECASE)
    return _PATTERN_CACHE[key]


def count_hits(text: str, words: list[str]) -> int:
    return len(_kw_pattern(words).findall(text or ""))


class _TextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self.parts: list[str] = []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        if tag in ("script", "style", "noscript", "iframe", "svg"):
            self._skip += 1
        elif tag in ("p", "br", "div", "li", "h1", "h2", "h3", "h4", "tr"):
            self.parts.append(" ")

    def handle_endtag(self, tag):
        if tag in ("script", "style", "noscript", "iframe", "svg") and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if not self._skip:
            self.parts.append(data)


def strip_html(text: str | None) -> str:
    """Plain text from an HTML fragment: tags removed, entities decoded, whitespace collapsed."""
    if not text:
        return ""
    parser = _TextExtractor()
    try:
        parser.feed(text)
        parser.close()
        out = "".join(parser.parts)
    except Exception:  # malformed markup: fall back to a crude strip
        out = re.sub(r"<[^>]*>", " ", text)
    out = html.unescape(out)
    out = re.sub(r"[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]", "", out)
    return re.sub(r"\s+", " ", out).strip()


def truncate(text: str, limit: int = SUMMARY_CHARS) -> str:
    """Shorten to at most `limit` characters, cutting at a word boundary and adding an ellipsis."""
    text = (text or "").strip()
    if len(text) <= limit:
        return text
    cut = text[: limit - 1]
    space = cut.rfind(" ")
    if space > limit * 0.6:
        cut = cut[:space]
    return cut.rstrip(" ,.;:-") + "…"


def parse_date(value: str | None) -> dt.datetime | None:
    """Parse RFC 822 (RSS), ISO 8601 (Atom, Dublin Core) and a few loose formats into aware UTC."""
    if not value:
        return None
    s = value.strip()
    if not s:
        return None
    d = None
    try:
        d = email.utils.parsedate_to_datetime(s)
    except (TypeError, ValueError, IndexError):
        d = None
    if d is None:
        iso = s.replace("Z", "+00:00").replace("z", "+00:00")
        iso = re.sub(r"(\.\d{6})\d+", r"\1", iso)               # too many fractional digits
        iso = re.sub(r"([+-]\d{2})(\d{2})$", r"\1:\2", iso)       # +0000 -> +00:00
        try:
            d = dt.datetime.fromisoformat(iso)
        except ValueError:
            d = None
    if d is None:
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d", "%d %b %Y", "%B %d, %Y", "%b %d, %Y"):
            try:
                d = dt.datetime.strptime(s, fmt)
                break
            except ValueError:
                continue
    if d is None:
        return None
    if d.tzinfo is None:
        d = d.replace(tzinfo=dt.timezone.utc)
    return d.astimezone(dt.timezone.utc)


def _local(tag: str) -> str:
    return tag.rsplit("}", 1)[-1].lower() if isinstance(tag, str) else ""


def _child(el: ET.Element, *names: str) -> ET.Element | None:
    for name in names:
        for c in el:
            if _local(c.tag) == name:
                return c
    return None


def _text(el: ET.Element | None) -> str:
    if el is None:
        return ""
    # Atom text constructs may contain XHTML children: take all text.
    return "".join(el.itertext()).strip()


def _link(item: ET.Element) -> str:
    best = ""
    for c in item:
        if _local(c.tag) != "link":
            continue
        href = c.get("href")
        if href:  # Atom
            rel = (c.get("rel") or "alternate").lower()
            if rel == "alternate":
                return href.strip()
            best = best or href.strip()
        elif (c.text or "").strip():  # RSS / RDF
            return c.text.strip()
    if not best:
        guid = _child(item, "guid", "id")
        g = _text(guid)
        if g.startswith(("http://", "https://")):
            best = g
    return best


def safe_url(url: str, base: str = "") -> str | None:
    """Absolute http(s) URL or None. Relative links are resolved against the feed URL."""
    url = (url or "").strip()
    if not url:
        return None
    if base:
        url = urllib.parse.urljoin(base, url)
    try:
        p = urllib.parse.urlsplit(url)
    except ValueError:
        return None
    if p.scheme.lower() not in ("http", "https") or not p.netloc:
        return None
    return urllib.parse.urlunsplit((p.scheme.lower(), p.netloc, p.path, p.query, p.fragment))


def parse_feed(data: bytes | str, feed_url: str = "") -> list[dict]:
    """Parse RSS 2.0, Atom 1.0 or RDF (RSS 1.0) into raw items: title, url, summary, published (datetime or None)."""
    if isinstance(data, str):
        data = data.encode("utf-8")
    root = ET.fromstring(data)
    items = []
    for el in root.iter():
        if _local(el.tag) not in ("item", "entry"):
            continue
        title = strip_html(_text(_child(el, "title")))
        url = safe_url(_link(el), feed_url)
        if not title or not url:
            continue
        summary_el = _child(el, "description", "summary", "encoded", "content")
        published = None
        for name in ("pubdate", "published", "date", "updated", "issued", "modified"):
            published = parse_date(_text(_child(el, name)))
            if published:
                break
        items.append({"title": title, "url": url, "summary": strip_html(_text(summary_el)), "published": published})
    return items


def tag_item(title: str, summary: str) -> list[str]:
    text = f"{title} {summary}"
    scored = [(count_hits(title, words) * 2 + count_hits(summary, words), name) for name, words in TAGS.items()]
    return [name for hits, name in sorted(scored, key=lambda x: -x[0]) if hits > 0][:4]


def relevance(title: str, summary: str, kind: str) -> int:
    score = count_hits(title, ROLE_KEYWORDS) * 3 + count_hits(summary, ROLE_KEYWORDS)
    score += count_hits(title, AI_KEYWORDS) * 2 + min(3, count_hits(summary, AI_KEYWORDS))
    return score + (2 if kind == "ai" else 0)


def is_ai_related(title: str, summary: str) -> bool:
    return count_hits(f"{title} {summary}", AI_KEYWORDS) > 0


def norm_url(url: str) -> str:
    p = urllib.parse.urlsplit(url)
    host = p.netloc.lower()
    if host.startswith("www."):
        host = host[4:]
    query = urllib.parse.urlencode(sorted((k, v) for k, v in urllib.parse.parse_qsl(p.query) if not k.lower().startswith("utm_") and k.lower() not in ("ref", "source", "fbclid", "gclid")))
    return f"{host}{p.path.rstrip('/')}?{query}"


def norm_title(title: str) -> str:
    return re.sub(r"[^a-z0-9]+", " ", title.lower()).strip()


def fetch_url(url: str, timeout: int = TIMEOUT) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/rss+xml, application/atom+xml, application/xml;q=0.9, text/xml;q=0.8, */*;q=0.5"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        data = resp.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise ValueError("feed is larger than 5 MB")
    return data


def collect(feeds=FEEDS, fetch=fetch_url, now: dt.datetime | None = None) -> dict:
    """Fetch and process every feed. Returns {"updated", "sources", "items", "ok_count"}."""
    now = now or dt.datetime.now(dt.timezone.utc)
    cutoff = now - dt.timedelta(days=MAX_AGE_DAYS)

    def one(feed):
        try:
            return feed, parse_feed(fetch(feed["url"]), feed["url"]), None
        except Exception as e:  # network, HTTP, XML: record and skip
            return feed, [], f"{type(e).__name__}: {str(e)[:160]}"

    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        results = list(pool.map(one, feeds))

    sources, candidates = [], []
    for feed, raw, error in results:
        kept = []
        for it in raw:
            pub = it["published"]
            if pub is not None and (pub < cutoff or pub > now + dt.timedelta(days=2)):
                continue
            if feed.get("kind") == "general" and not is_ai_related(it["title"], it["summary"]):
                continue
            kept.append({
                "title": truncate(it["title"], 200),
                "url": it["url"],
                "source": feed["name"],
                "published": pub.strftime("%Y-%m-%dT%H:%M:%SZ") if pub else None,
                "summary": truncate(it["summary"]),
                "tags": tag_item(it["title"], it["summary"]),
                "score": relevance(it["title"], it["summary"], feed.get("kind", "ai")),
                "_ts": pub.timestamp() if pub else 0.0,
            })
        kept.sort(key=lambda x: x["_ts"], reverse=True)
        kept = kept[: min(MAX_PER_SOURCE, feed.get("limit", MAX_PER_SOURCE))]
        candidates.extend(kept)
        sources.append({"name": feed["name"], "url": feed.get("site") or feed["url"], "ok": error is None, "count": len(kept), "error": error})

    # De-duplicate by normalised URL and title, keeping the most relevant copy.
    candidates.sort(key=lambda x: (x["score"], x["_ts"]), reverse=True)
    seen_urls, seen_titles, items = set(), set(), []
    for it in candidates:
        u, t = norm_url(it["url"]), norm_title(it["title"])
        if u in seen_urls or (t and t in seen_titles):
            continue
        seen_urls.add(u)
        seen_titles.add(t)
        items.append(it)
    items = items[:MAX_TOTAL]
    items.sort(key=lambda x: x["_ts"], reverse=True)
    for it in items:
        del it["_ts"], it["score"]
    counts = {}
    for it in items:
        counts[it["source"]] = counts.get(it["source"], 0) + 1
    for s in sources:
        s["count"] = counts.get(s["name"], 0)
    return {"updated": now.strftime("%Y-%m-%dT%H:%M:%SZ"), "sources": sources, "items": items, "ok_count": sum(1 for s in sources if s["ok"])}


def write_json_atomic(path: str, data: dict) -> None:
    folder = os.path.dirname(os.path.abspath(path))
    os.makedirs(folder, exist_ok=True)
    fd, tmp = tempfile.mkstemp(prefix=".news-", suffix=".json", dir=folder)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
            f.write("\n")
        os.replace(tmp, path)
    except BaseException:
        try:
            os.unlink(tmp)
        except OSError:
            pass
        raise


def run(out_path: str, feeds=FEEDS, fetch=fetch_url, now: dt.datetime | None = None, log=print) -> int:
    result = collect(feeds, fetch, now)
    for s in result["sources"]:
        log(f"  {'ok  ' if s['ok'] else 'FAIL'} {s['name']}: {s['count']} items" + (f" ({s['error']})" if s["error"] else ""))
    if result["ok_count"] == 0:
        log(f"Every feed failed; leaving {out_path} unchanged.")
        return 0
    ok_count = result.pop("ok_count")
    write_json_atomic(out_path, result)
    log(f"Wrote {len(result['items'])} items from {ok_count} of {len(result['sources'])} feeds to {out_path}")
    return 0


def main(argv: list[str]) -> int:
    out = argv[1] if len(argv) > 1 else os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "data", "news.json")
    try:
        return run(out)
    except Exception as e:  # never fail the deploy because of news
        print(f"News update failed: {type(e).__name__}: {e}", file=sys.stderr)
        return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
