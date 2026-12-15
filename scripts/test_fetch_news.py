"""Offline tests for scripts/fetch_news.py. Run from the repository root:

    python3 -m unittest discover -s scripts -p "test_*.py"
    python3 scripts/test_fetch_news.py
"""
import datetime as dt
import json
import os
import sys
import tempfile
import unittest

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import fetch_news as fn  # noqa: E402

NOW = dt.datetime(2026, 12, 15, 12, 0, tzinfo=dt.timezone.utc)

RSS = b"""<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/" xmlns:dc="http://purl.org/dc/elements/1.1/">
<channel><title>Sample</title><link>https://example.com/</link>
<item>
  <title>New open weights LLM with faster inference on GPUs</title>
  <link>https://example.com/posts/llm?utm_source=rss</link>
  <description>&lt;p&gt;We release a &lt;b&gt;model&lt;/b&gt; &amp;amp; serving guide.&lt;/p&gt;&lt;script&gt;alert(1)&lt;/script&gt;</description>
  <pubDate>Mon, 14 Dec 2026 09:30:00 +0000</pubDate>
</item>
<item>
  <title>Old news about agents</title>
  <link>https://example.com/posts/old</link>
  <description>Too old to keep.</description>
  <pubDate>Mon, 02 Nov 2026 09:30:00 GMT</pubDate>
</item>
<item>
  <title>Relative link post about RAG retrieval</title>
  <link>/posts/relative</link>
  <dc:date>2026-12-13T08:00:00Z</dc:date>
</item>
<item>
  <title>Dangerous link</title>
  <link>javascript:alert(1)</link>
  <pubDate>Mon, 14 Dec 2026 09:30:00 +0000</pubDate>
</item>
</channel></rss>"""

ATOM = b"""<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>Atom sample</title>
  <entry>
    <title type="html">Spring AI 2.0 adds MCP &amp;amp; tool calling</title>
    <link rel="replies" href="https://spring.example/blog/1#comments"/>
    <link rel="alternate" href="https://spring.example/blog/1"/>
    <id>tag:spring.example,2026:1</id>
    <published>2026-12-10T10:00:00.123456789+01:00</published>
    <summary type="html">&lt;p&gt;Spring Boot apps can now call tools.&lt;/p&gt;</summary>
  </entry>
  <entry>
    <title>Entry with XHTML content</title>
    <link href="https://spring.example/blog/2"/>
    <updated>2026-12-11T10:00:00Z</updated>
    <content type="xhtml"><div xmlns="http://www.w3.org/1999/xhtml"><p>Java <em>virtual threads</em> explained.</p></div></content>
  </entry>
</feed>"""

RDF = b"""<?xml version="1.0" encoding="UTF-8"?>
<rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#" xmlns="http://purl.org/rss/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel rdf:about="https://arxiv.example/"><title>arXiv sample</title></channel>
  <item rdf:about="https://arxiv.example/abs/1">
    <title>A study of retrieval for long-context language models</title>
    <link>https://arxiv.example/abs/1</link>
    <description>We propose a benchmark.</description>
    <dc:date>2026-12-14</dc:date>
  </item>
</rdf:RDF>"""

HN = b"""<?xml version="1.0"?><rss version="2.0"><channel><title>HN</title>
<item><title>Show HN: A tiny LLM agent in 200 lines</title><link>https://hn.example/agent</link><pubDate>Mon, 14 Dec 2026 11:00:00 +0000</pubDate></item>
<item><title>The history of the bicycle</title><link>https://hn.example/bike</link><pubDate>Mon, 14 Dec 2026 11:00:00 +0000</pubDate></item>
<item><title>Said is not AI: a word that only looks similar</title><link>https://hn.example/said</link><pubDate>Mon, 14 Dec 2026 11:00:00 +0000</pubDate></item>
</channel></rss>"""


class ParseTests(unittest.TestCase):
    def test_rss(self):
        items = fn.parse_feed(RSS, "https://example.com/feed.xml")
        titles = [i["title"] for i in items]
        self.assertIn("New open weights LLM with faster inference on GPUs", titles)
        self.assertNotIn("Dangerous link", titles)  # javascript: link dropped
        first = items[0]
        self.assertEqual(first["summary"], "We release a model & serving guide.")
        self.assertEqual(first["published"], dt.datetime(2026, 12, 14, 9, 30, tzinfo=dt.timezone.utc))
        rel = [i for i in items if i["title"].startswith("Relative")][0]
        self.assertEqual(rel["url"], "https://example.com/posts/relative")
        self.assertEqual(rel["published"], dt.datetime(2026, 12, 13, 8, 0, tzinfo=dt.timezone.utc))

    def test_atom(self):
        items = fn.parse_feed(ATOM)
        self.assertEqual(len(items), 2)
        self.assertEqual(items[0]["title"], "Spring AI 2.0 adds MCP & tool calling")
        self.assertEqual(items[0]["url"], "https://spring.example/blog/1")  # rel=alternate wins
        self.assertEqual(items[0]["published"], dt.datetime(2026, 12, 10, 9, 0, 0, 123456, tzinfo=dt.timezone.utc))
        self.assertEqual(items[0]["summary"], "Spring Boot apps can now call tools.")
        self.assertEqual(items[1]["summary"], "Java virtual threads explained.")

    def test_rdf(self):
        items = fn.parse_feed(RDF)
        self.assertEqual(len(items), 1)
        self.assertEqual(items[0]["url"], "https://arxiv.example/abs/1")
        self.assertEqual(items[0]["published"].date(), dt.date(2026, 12, 14))


class HelperTests(unittest.TestCase):
    def test_strip_html_and_truncate(self):
        self.assertEqual(fn.strip_html("<p>Hello&nbsp;<i>world</i></p><style>p{}</style>"), "Hello world")
        long = "word " * 200
        out = fn.truncate(long)
        self.assertLessEqual(len(out), fn.SUMMARY_CHARS)
        self.assertTrue(out.endswith("…"))
        self.assertEqual(fn.truncate("short"), "short")

    def test_parse_date_variants(self):
        want = dt.datetime(2026, 12, 1, 8, 0, tzinfo=dt.timezone.utc)
        for s in ["Tue, 01 Dec 2026 08:00:00 GMT", "2026-12-01T08:00:00Z", "2026-12-01T09:00:00+01:00", "2026-12-01T08:00:00+0000", "2026-12-01 08:00:00"]:
            self.assertEqual(fn.parse_date(s), want, s)
        self.assertIsNone(fn.parse_date("not a date"))
        self.assertIsNone(fn.parse_date(""))

    def test_tags_and_filter(self):
        tags = fn.tag_item("Spring AI adds tool calling for agents", "Java developers can use MCP.")
        self.assertIn("Java and Spring", tags)
        self.assertIn("Agents", tags)
        self.assertTrue(fn.is_ai_related("Show HN: A tiny LLM agent", ""))
        self.assertFalse(fn.is_ai_related("The history of the bicycle", "Said the rider."))
        self.assertGreater(fn.relevance("LLM inference with vLLM", "", "ai"), fn.relevance("A new phone", "", "ai"))

    def test_safe_url_and_norm(self):
        self.assertIsNone(fn.safe_url("javascript:alert(1)"))
        self.assertIsNone(fn.safe_url("data:text/html,hi"))
        self.assertEqual(fn.safe_url("/x", "https://a.example/feed"), "https://a.example/x")
        self.assertEqual(fn.norm_url("https://www.A.example/p/?utm_source=x"), fn.norm_url("http://a.example/p"))


class CollectTests(unittest.TestCase):
    def feeds(self):
        return [
            {"name": "RSS", "url": "https://example.com/feed.xml", "kind": "ai"},
            {"name": "Atom", "url": "https://spring.example/feed", "kind": "ai"},
            {"name": "RDF", "url": "https://arxiv.example/rss", "kind": "ai", "limit": 6},
            {"name": "HN", "url": "https://hn.example/rss", "kind": "general"},
            {"name": "Dup", "url": "https://dup.example/rss", "kind": "ai"},
            {"name": "Broken", "url": "https://broken.example/rss", "kind": "ai"},
        ]

    def fetch(self, url):
        data = {
            "https://example.com/feed.xml": RSS, "https://spring.example/feed": ATOM, "https://arxiv.example/rss": RDF,
            "https://hn.example/rss": HN, "https://dup.example/rss": RSS,
        }
        if url not in data:
            raise OSError("connection refused")
        return data[url]

    def test_collect(self):
        res = fn.collect(self.feeds(), self.fetch, NOW)
        items = res["items"]
        urls = [i["url"] for i in items]
        self.assertNotIn("https://example.com/posts/old", urls)          # older than 30 days
        self.assertIn("https://hn.example/agent", urls)                   # general feed, AI item kept
        self.assertNotIn("https://hn.example/bike", urls)                 # general feed, unrelated dropped
        self.assertEqual(len(urls), len(set(fn.norm_url(u) for u in urls)))  # deduped (RSS and Dup)
        stamps = [i["published"] for i in items]
        self.assertEqual(stamps, sorted(stamps, reverse=True))           # newest first
        for it in items:
            self.assertEqual(set(it), {"title", "url", "source", "published", "summary", "tags"})
            self.assertTrue(it["url"].startswith(("http://", "https://")))
        broken = [s for s in res["sources"] if s["name"] == "Broken"][0]
        self.assertFalse(broken["ok"])
        self.assertIn("connection refused", broken["error"])
        self.assertEqual(res["ok_count"], 5)
        self.assertEqual(sum(s["count"] for s in res["sources"]), len(items))

    def test_limits(self):
        many = b'<?xml version="1.0"?><rss version="2.0"><channel>' + b"".join(
            b"<item><title>LLM agent post %d</title><link>https://m.example/%d</link><pubDate>Mon, 14 Dec 2026 0%d:00:00 +0000</pubDate></item>" % (i, i, i % 10)
            for i in range(30)) + b"</channel></rss>"
        res = fn.collect([{"name": "Many", "url": "u", "kind": "ai"}, {"name": "Arx", "url": "v", "kind": "ai", "limit": 6}], lambda u: many if u == "u" else many.replace(b"m.example", b"n.example").replace(b"post", b"paper"), NOW)
        counts = {s["name"]: s["count"] for s in res["sources"]}
        self.assertEqual(counts["Many"], fn.MAX_PER_SOURCE)
        self.assertEqual(counts["Arx"], 6)

    def test_run_writes_and_keeps_file_when_all_fail(self):
        with tempfile.TemporaryDirectory() as d:
            path = os.path.join(d, "news.json")
            with open(path, "w") as f:
                f.write('{"keep": true}')
            fail = lambda url: (_ for _ in ()).throw(OSError("offline"))
            self.assertEqual(fn.run(path, self.feeds(), fail, NOW, log=lambda *a: None), 0)
            with open(path) as f:
                self.assertEqual(json.load(f), {"keep": True})
            self.assertEqual(fn.run(path, self.feeds(), self.fetch, NOW, log=lambda *a: None), 0)
            with open(path) as f:
                data = json.load(f)
            self.assertEqual(data["updated"], "2026-12-15T12:00:00Z")
            self.assertTrue(data["items"])
            self.assertEqual(set(data), {"updated", "sources", "items"})


if __name__ == "__main__":
    unittest.main()
