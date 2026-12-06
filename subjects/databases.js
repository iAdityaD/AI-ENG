/* Subject: Databases and data storage */
(function () {
const R = String.raw;
const D = window.D;
ATLAS.subject({
  id: "databases", title: "Databases & SQL", icon: "DB", group: "Computing & infrastructure",
  blurb: "Storing and querying data: relational modelling, SQL from SELECT to window functions, indexes and query plans, transactions, NoSQL stores, vector databases for AI, and data warehouses and lakes.",
  whyLearn: "Every AI product stores users, documents, conversations, embeddings, feedback and eval results. SQL is the most-used data skill in industry, and vector search is the backbone of RAG.",
  outcomes: ["Model data in tables with keys and relationships", "Write SQL: filtering, joins, aggregation, subqueries, CTEs and window functions", "Use indexes and read query plans", "Explain transactions, ACID and isolation", "Choose between relational, document, key-value, graph and vector stores", "Run vector search with pgvector or a vector database, with filters and hybrid search"],
  chapters: [
  {
    id: "relational", title: "The relational model",
    lead: "Data as tables of rows and columns, linked by keys. Fifty years old and still the default.",
    sections: [
      { t: "Tables, rows, columns and types", body: `<p>A <b>table</b> holds one kind of thing (users, documents). Each <b>row</b> is one item; each <b>column</b> has a type (INTEGER, TEXT, BOOLEAN, TIMESTAMP, JSONB, VECTOR). A <b>primary key</b> uniquely identifies a row. A <b>foreign key</b> points to a row in another table and the database enforces that it exists.</p>`,
        diagram: D.flow([{ t: "users", s: "id PK · email · plan" }, { t: "documents", s: "id PK · owner_id FK → users · title", c: "acc" }, { t: "chunks", s: "id PK · document_id FK · text · embedding", c: "vio" }]), caption: "One user owns many documents; one document has many chunks (one-to-many relationships)." },
      { t: "Creating the schema", syntax: R`
CREATE TABLE users (
  id         BIGSERIAL PRIMARY KEY,
  email      TEXT UNIQUE NOT NULL,
  plan       TEXT NOT NULL DEFAULT 'free' CHECK (plan IN ('free', 'pro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE documents (
  id         BIGSERIAL PRIMARY KEY,
  owner_id   BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title      TEXT NOT NULL,
  meta       JSONB NOT NULL DEFAULT '{}'
);`, lang: "sh", body: `<p>Constraints (NOT NULL, UNIQUE, CHECK, REFERENCES) push data quality into the database so bad data cannot get in, whichever program writes it.</p>` },
      { t: "Normalisation", body: `<p>Store each fact once. If a document's owner email were copied into every chunk row, changing the email would require updating millions of rows and could leave them inconsistent. Instead store <code>owner_id</code> and join. <b>Denormalise</b> deliberately for read speed (e.g. analytics tables), knowing the cost.</p>` },
      { t: "Relationships", body: `<p><b>One-to-many</b>: foreign key on the 'many' side. <b>Many-to-many</b> (documents ↔ tags): a join table <code>document_tags(document_id, tag_id)</code>. <b>One-to-one</b>: a foreign key with UNIQUE.</p>` },
    ],
    recall: [["Primary key vs foreign key?", "PK uniquely identifies a row; FK references a row in another table."], ["How to model many-to-many?", "A join table with two foreign keys."], ["Why normalise?", "Store each fact once to avoid inconsistency and update anomalies."]],
  },
  {
    id: "sql", title: "SQL from basics to window functions",
    lead: "A declarative language: describe the result you want; the database decides how.",
    sections: [
      { t: "SELECT, WHERE, ORDER BY, LIMIT", syntax: R`
SELECT id, title FROM documents
WHERE owner_id = 42 AND meta->>'lang' = 'en'
ORDER BY id DESC
LIMIT 20;`, lang: "sh", body: `<p>Logical order of evaluation: FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT. That is why you cannot use a SELECT alias in WHERE.</p>` },
      { t: "Aggregation: GROUP BY and HAVING", syntax: R`
SELECT model, COUNT(*) AS n, AVG(score) AS avg_score,
       PERCENTILE_CONT(0.95) WITHIN GROUP (ORDER BY latency_ms) AS p95
FROM eval_results
GROUP BY model
HAVING COUNT(*) >= 100
ORDER BY avg_score DESC;`, lang: "sh", body: `<p>WHERE filters rows before grouping; HAVING filters groups after.</p>` },
      { t: "Joins", body: `<p><b>INNER JOIN</b> keeps matching pairs; <b>LEFT JOIN</b> keeps all left rows (NULLs where no match); <b>FULL</b> keeps both sides; <b>CROSS</b> is every combination. Join on keys; check row counts to catch accidental duplication.</p>`, syntax: R`
-- documents with their chunk counts, including documents with zero chunks
SELECT d.id, d.title, COUNT(c.id) AS chunks
FROM documents d
LEFT JOIN chunks c ON c.document_id = d.id
GROUP BY d.id, d.title;`, lang: "sh" },
      { t: "Subqueries and CTEs", syntax: R`
WITH recent AS (
  SELECT user_id, COUNT(*) AS msgs
  FROM messages
  WHERE created_at > now() - interval '7 days'
  GROUP BY user_id
)
SELECT u.email, r.msgs
FROM recent r JOIN users u ON u.id = r.user_id
WHERE r.msgs > (SELECT AVG(msgs) FROM recent);`, lang: "sh", body: `<p>A <b>CTE</b> (WITH ...) names an intermediate result, making long queries readable.</p>` },
      { t: "Window functions", body: `<p>Compute across related rows without collapsing them: rankings, running totals, moving averages, previous values. <code>OVER (PARTITION BY ... ORDER BY ...)</code> defines the window.</p>`, syntax: R`
SELECT user_id, created_at, cost_usd,
       SUM(cost_usd)  OVER (PARTITION BY user_id ORDER BY created_at) AS running_cost,
       ROW_NUMBER()   OVER (PARTITION BY user_id ORDER BY created_at DESC) AS recency_rank,
       LAG(created_at) OVER (PARTITION BY user_id ORDER BY created_at) AS previous_request
FROM requests;`, lang: "sh", tip: "Need 'latest row per user'? Filter recency_rank = 1 in an outer query." },
      { t: "Writing data", syntax: R`
INSERT INTO users (email) VALUES ('a@example.com') RETURNING id;
UPDATE users SET plan = 'pro' WHERE id = 7;
DELETE FROM documents WHERE owner_id = 7 AND created_at < '2025-01-01';
INSERT INTO kv (k, v) VALUES ('model', 'v2')
  ON CONFLICT (k) DO UPDATE SET v = EXCLUDED.v;      -- upsert`, lang: "sh", warn: "Run UPDATE/DELETE with a WHERE clause inside a transaction, check the affected row count, then commit." },
      { t: "SQL from Python safely", body: `<p>Always use parameters, never string formatting, to prevent <b>SQL injection</b>.</p>`, code: R`
import sqlite3
con = sqlite3.connect(":memory:")
con.execute("CREATE TABLE users(id INTEGER PRIMARY KEY, email TEXT UNIQUE, plan TEXT)")
con.executemany("INSERT INTO users(email, plan) VALUES (?, ?)", [("a@x.com", "free"), ("b@x.com", "pro")])
email = "a@x.com' OR '1'='1"                     # malicious input
print(con.execute("SELECT * FROM users WHERE email = ?", (email,)).fetchall())   # [] : safe
# DANGEROUS: con.execute(f"SELECT * FROM users WHERE email = '{email}'") would return every user
print(con.execute("SELECT plan, COUNT(*) FROM users GROUP BY plan").fetchall())`, output: "[]\n[('free', 1), ('pro', 1)]" },
    ],
    recall: [["WHERE vs HAVING?", "WHERE filters rows before grouping; HAVING filters groups after."], ["LEFT JOIN keeps what?", "All rows from the left table, with NULLs where the right has no match."], ["How to prevent SQL injection?", "Parameterised queries."], ["Running total per user in SQL?", "SUM(x) OVER (PARTITION BY user ORDER BY time)."]],
  },
  {
    id: "indexes", title: "Indexes and query performance",
    lead: "An index is a sorted lookup structure that turns a full scan into a quick search.",
    sections: [
      { t: "B-tree indexes", body: `<p>The default index is a <b>B-tree</b>: a balanced tree of sorted keys, so finding a value takes O(log n) page reads instead of scanning every row. It supports equality, ranges and ORDER BY on the indexed columns. Composite indexes <code>(owner_id, created_at)</code> serve queries that filter by owner and sort by time; column order matters (leftmost prefix rule).</p>`,
        diagram: D.stack([{ t: "Leaves: a b c · d e f · h i k · m n p · r s t · w x z", c: "acc" }, { t: "Internal: [d, h] · [r, w]", c: "vio" }, { t: "Root: [m]" }], { label: "B-tree" }), caption: "A B-tree keeps keys sorted across a shallow tree; each lookup goes from the root (top) down to a leaf, touching only a few pages." },
      { t: "Other index types", body: `<p>Hash (equality only), GIN (JSONB keys, arrays, full-text search), BRIN (huge append-only tables ordered by time), and vector indexes (HNSW, IVFFlat) for embeddings. Partial indexes cover a subset (<code>WHERE deleted_at IS NULL</code>).</p>` },
      { t: "Reading a query plan", syntax: R`
EXPLAIN ANALYZE
SELECT * FROM documents WHERE owner_id = 42 ORDER BY created_at DESC LIMIT 20;
-- before: Seq Scan on documents (rows=5,000,000)  ...  Execution Time: 812 ms
CREATE INDEX CONCURRENTLY idx_docs_owner_time ON documents (owner_id, created_at DESC);
-- after:  Index Scan using idx_docs_owner_time  ...  Execution Time: 0.4 ms`, lang: "sh", body: `<p>Look for sequential scans on big tables, row-estimate mismatches and sorts spilling to disk.</p>` },
      { t: "Costs of indexes", body: `<p>Indexes speed reads but slow writes (every insert updates each index) and use space. Index what your real queries filter, join and sort on; drop unused ones. Also avoid the <b>N+1 query</b> problem (one query per item in a loop) by joining or batching.</p>` },
    ],
    recall: [["Lookup cost with a B-tree?", "O(log n)."], ["Leftmost prefix rule?", "A composite index (a, b) helps queries on a, or a and b, not b alone."], ["Command to see how Postgres runs a query?", "EXPLAIN ANALYZE."]],
  },
  {
    id: "transactions", title: "Transactions, ACID and concurrency",
    lead: "Several changes that must all happen or none, even with many users at once.",
    sections: [
      { t: "ACID", body: `<p><b>Atomicity</b> (all or nothing), <b>Consistency</b> (constraints hold), <b>Isolation</b> (concurrent transactions do not see each other's half-done work), <b>Durability</b> (committed data survives crashes, via a write-ahead log).</p>`, syntax: R`
BEGIN;
UPDATE accounts SET credits = credits - 100 WHERE id = 1 AND credits >= 100;
INSERT INTO usage(account_id, credits, reason) VALUES (1, 100, 'fine-tune job');
COMMIT;   -- or ROLLBACK; if anything failed`, lang: "sh" },
      { t: "Isolation levels and anomalies", body: `<p>Read committed (Postgres default), repeatable read, serializable. Weaker levels allow anomalies such as lost updates (two requests read credits=100 and both spend them). Fix with atomic updates (<code>SET credits = credits - 100 WHERE credits &gt;= 100</code>), row locks (<code>SELECT ... FOR UPDATE</code>), or serializable isolation with retries.</p>` },
      { t: "Migrations", body: `<p>Schema changes are versioned scripts (Alembic for SQLAlchemy, Django migrations, Prisma, sqlx). Deploy backwards-compatible changes in steps: add a nullable column → backfill → switch code → add constraint → remove old column later.</p>` },
    ],
    recall: [["ACID?", "Atomicity, Consistency, Isolation, Durability."], ["How to avoid a lost update when spending credits?", "Atomic conditional UPDATE or SELECT ... FOR UPDATE inside a transaction."], ["Tool for SQLAlchemy migrations?", "Alembic."]],
  },
  {
    id: "nosql", title: "NoSQL: key-value, document, column and graph stores",
    lead: "Different data shapes and access patterns call for different stores.",
    body: `<table class="mini-table"><thead><tr><th>Type</th><th>Examples</th><th>Good for</th></tr></thead><tbody>
<tr><td>Key-value / in-memory</td><td>Redis, Valkey, DynamoDB</td><td>caches, sessions, rate limits, queues, leaderboards</td></tr>
<tr><td>Document</td><td>MongoDB, Firestore, Postgres JSONB</td><td>flexible nested records, fast iteration</td></tr>
<tr><td>Wide-column</td><td>Cassandra, ScyllaDB, Bigtable</td><td>huge write-heavy time-series and event data</td></tr>
<tr><td>Graph</td><td>Neo4j, Memgraph</td><td>relationships: knowledge graphs, GraphRAG, fraud rings</td></tr>
<tr><td>Search</td><td>Elasticsearch, OpenSearch</td><td>full-text and log search, BM25, hybrid search</td></tr>
<tr><td>Time-series</td><td>TimescaleDB, InfluxDB, ClickHouse</td><td>metrics, monitoring</td></tr></tbody></table>
<p><b>CAP theorem:</b> during a network partition a distributed store must choose consistency or availability. Many NoSQL systems choose availability with <b>eventual consistency</b>. Start with Postgres (which also does JSON, full-text search and vectors) and add specialised stores when a measured need appears.</p>`,
    code: { title: "Redis basics from Python", py: R`
import redis
r = redis.Redis(decode_responses=True)
r.set("session:abc", "user_42", ex=3600)          # expires in an hour
r.incr("rate:user_42:2026-12-06T15:20")           # per-minute counter
r.hset("user:42", mapping={"plan": "pro", "tokens_today": 1200})
r.lpush("jobs", "doc_1"); print(r.rpop("jobs"))   # simple queue
print(r.hgetall("user:42"))
` },
    recall: [["CAP theorem?", "Under a partition, a distributed system must choose consistency or availability."], ["Best store for sessions and rate-limit counters?", "An in-memory key-value store like Redis."], ["Which store suits knowledge graphs?", "A graph database (Neo4j etc.)."]],
  },
  {
    id: "vector", title: "Vector databases and similarity search",
    lead: "Store embeddings and find the nearest ones fast: the retrieval engine of RAG.",
    sections: [
      { t: "Exact vs approximate nearest neighbour", body: `<p>Exact search compares the query with every vector: O(N·d), fine up to ~100k vectors. <b>Approximate nearest neighbour (ANN)</b> indexes trade a little recall for huge speed-ups:</p><ul><li><b>HNSW</b>: a multi-layer graph; search greedily hops from coarse to fine layers. Fast and accurate; memory-hungry.</li><li><b>IVF</b>: cluster vectors with k-means; search only the nearest clusters (nprobe).</li><li><b>Product quantisation (PQ)</b> and binary/scalar quantisation compress vectors to fit billions in memory.</li></ul>`,
        diagram: D.stack([{ t: "Layer 0: all vectors, short-range links", c: "alt" }, { t: "Layer 1: more nodes", c: "acc" }, { t: "Layer 2 (entry): few long-range links", c: "vio" }], { label: "HNSW" }), caption: "HNSW search enters at the sparse top layer and descends, refining the neighbourhood at each level." },
      { t: "Options", body: `<p><b>pgvector</b> (vectors inside Postgres, with SQL filters and joins), <b>Qdrant</b> (Rust), <b>Milvus</b>, <b>Weaviate</b>, <b>Pinecone</b> (managed), <b>LanceDB</b> (embedded, columnar), <b>Chroma</b> (simple local), <b>FAISS</b> (library), Elasticsearch/OpenSearch and Redis with vector fields, and Turbopuffer/S3-backed stores for cheap scale.</p>`, tip: "If you already run Postgres and have under ~10–50 million vectors, pgvector is usually enough." },
      { t: "Vector search in Postgres", syntax: R`
CREATE EXTENSION IF NOT EXISTS vector;
CREATE TABLE chunks (
  id BIGSERIAL PRIMARY KEY,
  document_id BIGINT REFERENCES documents(id) ON DELETE CASCADE,
  tenant_id BIGINT NOT NULL,
  text TEXT NOT NULL,
  embedding vector(1024) NOT NULL
);
CREATE INDEX ON chunks USING hnsw (embedding vector_cosine_ops);
-- top 5 chunks for a query embedding, only from this tenant's documents
SELECT id, text, 1 - (embedding <=> $1) AS cosine_similarity
FROM chunks
WHERE tenant_id = $2
ORDER BY embedding <=> $1
LIMIT 5;`, lang: "sh", body: `<p><code>&lt;=&gt;</code> is cosine distance, <code>&lt;-&gt;</code> L2, <code>&lt;#&gt;</code> negative inner product. Metadata filters (tenant, language, date) are essential for permissions and relevance.</p>` },
      { t: "The same with Qdrant from Python", code: R`
from qdrant_client import QdrantClient, models
import numpy as np
qc = QdrantClient(":memory:")                       # or url="http://localhost:6333"
qc.create_collection("chunks", vectors_config=models.VectorParams(size=384, distance=models.Distance.COSINE))
rng = np.random.default_rng(0)
qc.upsert("chunks", points=[models.PointStruct(id=i, vector=rng.normal(size=384).tolist(),
          payload={"tenant": i % 3, "text": f"chunk {i}"}) for i in range(1000)])
hits = qc.query_points("chunks", query=rng.normal(size=384).tolist(), limit=3,
          query_filter=models.Filter(must=[models.FieldCondition(key="tenant", match=models.MatchValue(value=1))])).points
print([(h.id, round(h.score, 3), h.payload["tenant"]) for h in hits])` },
    ],
    recall: [["HNSW vs IVF?", "HNSW: layered proximity graph; IVF: cluster then search nearest clusters."], ["pgvector cosine distance operator?", "<=>."], ["Why are metadata filters essential in RAG?", "Permissions (tenant isolation) and relevance (language, date, source)."]],
    next: ["rag"],
  },
  {
    id: "analytics", title: "Warehouses, lakes and analytics",
    lead: "Operational databases serve the app; analytical systems answer questions over everything.",
    body: `<p><b>OLTP</b> (Postgres, MySQL): many small reads/writes, row-oriented. <b>OLAP</b> (BigQuery, Snowflake, Redshift, ClickHouse, Databricks SQL, DuckDB): big scans and aggregations, column-oriented and compressed.</p>
<p><b>Data lake / lakehouse:</b> files (Parquet) in object storage with a table format (<b>Apache Iceberg</b>, Delta Lake, Hudi) adding transactions, schema evolution and time travel. Query with Spark, Trino, DuckDB or Polars.</p>
<p><b>Pipelines:</b> ETL/ELT moves data from apps into the warehouse (Airbyte, Fivetran, dbt for SQL transformations, Airflow/Dagster/Prefect for orchestration). For AI, the warehouse holds conversation logs, feedback, eval results and cost data that drive product decisions.</p>
<p><b>DuckDB</b> is the fastest way to start: an in-process analytical database that queries Parquet, CSV and pandas DataFrames with SQL on your laptop.</p>`,
    code: { title: "SQL over Parquet files with DuckDB", py: R`
import duckdb
con = duckdb.connect()
con.sql("""
  SELECT lang, COUNT(*) AS n, ROUND(AVG(score), 3) AS avg_score
  FROM 'shards/*.parquet'
  WHERE text_len BETWEEN 100 AND 3000
  GROUP BY lang ORDER BY n DESC
""").show()
` },
    recall: [["OLTP vs OLAP?", "Transactional row-oriented workloads vs analytical column-oriented scans."], ["What does Iceberg/Delta add to Parquet files?", "Table semantics: ACID transactions, schema evolution, time travel."], ["In-process analytical SQL engine?", "DuckDB."]],
  },
  ],
  cheats: [
    ["Model", "tables · PK · FK · constraints · normalise · join tables"],
    ["SQL order", "FROM → WHERE → GROUP BY → HAVING → SELECT → ORDER BY → LIMIT"],
    ["Joins", "INNER · LEFT · FULL · CROSS; watch duplicates"],
    ["Advanced", "CTE (WITH) · window OVER (PARTITION BY … ORDER BY …) · ROW_NUMBER · LAG · upsert"],
    ["Safety", "parameterised queries · transactions · WHERE on UPDATE/DELETE"],
    ["Indexes", "B-tree O(log n) · composite leftmost prefix · GIN · HNSW · EXPLAIN ANALYZE · N+1"],
    ["ACID", "atomic · consistent · isolated · durable; FOR UPDATE; migrations"],
    ["NoSQL", "Redis · Mongo · Cassandra · Neo4j · Elasticsearch; CAP"],
    ["Vectors", "pgvector <=> · Qdrant · Milvus · HNSW/IVF/PQ · filters"],
    ["Analytics", "OLAP · BigQuery/Snowflake/ClickHouse · Iceberg/Delta · dbt · DuckDB"],
  ],
  projects: [["Chat app schema", "Design tables for users, conversations, messages, tool calls, feedback and costs; write 10 analytics queries including window functions."], ["pgvector RAG", "Store chunk embeddings in Postgres with tenant filters; compare HNSW recall and latency with exact search."]],
  resources: [["SQLBolt (interactive)", "https://sqlbolt.com/"], ["PostgreSQL tutorial", "https://www.postgresql.org/docs/current/tutorial.html"], ["Use The Index, Luke", "https://use-the-index-luke.com/"], ["pgvector", "https://github.com/pgvector/pgvector"], ["Designing Data-Intensive Applications (Kleppmann)", "https://dataintensive.net/"]],
});
})();
