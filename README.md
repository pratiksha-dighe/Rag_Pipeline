# RAG Pipeline

A hybrid **Retrieval-Augmented Generation (RAG)** pipeline in Node.js. It answers questions about cricketers (MS Dhoni, Sachin Tendulkar, Virat Kohli) using only the retrieved document text, and cites its sources.

The pipeline combines keyword search (BM25) and vector search (Qdrant), fuses them with Reciprocal Rank Fusion, reranks the result with a cross-encoder, and generates a cited answer with Gemini. It also computes retrieval-quality metrics.

## Pipeline overview

```
             ┌──────────── BM25 (in-memory, keyword) ────────────┐
 query ──────┤                                                   ├─► RRF fusion ─► Cross-encoder rerank ─► Build context ─► Gemini ─► cited answer
             └── MiniLM embedding ─► Qdrant vector search ───────┘      (top 10)       (FastAPI, top 3)       (dedupe, 8k chars)
```

| Step | What happens | File |
|------|--------------|------|
| 1 | Embed the query (`all-MiniLM-L6-v2`, 384 dims) and run BM25 in parallel | `embedding.js`, `retriveBM25.js` |
| 2 | Vector search in Qdrant (top 3) | `retrivechunk.js` |
| 3 | Fuse BM25 and vector rankings with RRF (k=60, top 10) | `rrf.js` |
| 4 | Rerank candidates with a cross-encoder service (top 3) | `rerank.js`, `reranker-service/` |
| 4.1 | Evaluate Precision@K, Recall@K and MRR (when ground truth exists) | `evaluation.js`, `evaluation-dataset.js` |
| 5 | Deduplicate chunks, label them `[S1]`, `[S2]`…, cap at 8,000 characters | `buildcontext.js` |
| 6 | Gemini answers from the context only, with `[S#]` citations and retry on 429/5xx | `generateresponse.js` |

## Project structure

```
.
├── src/
│   ├── basicrag/            # The RAG pipeline
│   │   ├── index.js         # Indexing: load → chunk → embed → store in Qdrant
│   │   ├── query.js         # Query: retrieve → fuse → rerank → evaluate → generate
│   │   ├── loadDocument.js, chunkDoc.js, embedding.js, storeEmbeddings.js
│   │   ├── retriveBM25.js, retrivechunk.js, rrf.js, rerank.js
│   │   ├── buildcontext.js, generateresponse.js
│   │   ├── evaluation.js, evaluation-dataset.js
│   │   ├── checkmodel.js    # Lists Gemini models that support generateContent
│   │   └── test-qdrant.js   # Checks the Qdrant connection
│   ├── qdrant-demo/         # Standalone semantic-search demo (menu items)
│   │   ├── indexing.ts
│   │   └── search.ts
│   └── docs/                # Source documents (.txt)
├── reranker-service/        # FastAPI cross-encoder reranker
│   ├── app/main.py
│   └── requirements.txt
├── package.json
└── tsconfig.json
```

## Tech stack

- **Node.js** (ES modules), TypeScript for the demo (run with `tsx`)
- **Qdrant Cloud** as the vector database (cosine distance)
- **Embeddings:** `Xenova/all-MiniLM-L6-v2` via `@huggingface/transformers` (runs locally, 384 dims)
- **Keyword search:** hand-written BM25 (k1=1.5, b=0.75)
- **Reranker:** `cross-encoder/ms-marco-MiniLM-L-6-v2` served by FastAPI and `sentence-transformers`
- **LLM:** Google Gemini via `@google/genai`

## Prerequisites

- Node.js 18+
- Python 3.10+ (the reranker uses `str | None` type syntax)
- A [Qdrant Cloud](https://cloud.qdrant.io) cluster and API key
- A [Gemini API key](https://aistudio.google.com/apikey)

## Setup

1. **Install Node dependencies**

   ```bash
   npm install
   ```

2. **Create a `.env` file** in the project root:

   ```env
   QADRANT_HOST=https://your-cluster-url:6333
   QADRANT_API_KEY=your-qdrant-api-key
   GEMINI_API_KEY=your-gemini-api-key
   ```

   > The variable names are spelled `QADRANT_*` (not `QDRANT_*`) because that is what the code reads.

3. **Install the reranker's dependencies**

   ```bash
   cd reranker-service
   python -m venv .venv
   source .venv/bin/activate
   pip install -r requirements.txt
   cd ..
   ```

4. **Create the Qdrant collection** `people_embeddings` (384 dimensions, Cosine distance). The pipeline code only upserts into it and doesn't create it. You can create it in the Qdrant Cloud dashboard, or with the client:

   ```js
   await client.createCollection("people_embeddings", {
     vectors: { size: 384, distance: "Cosine" },
   });
   ```

5. *(Optional)* Check the connection:

   ```bash
   node src/basicrag/test-qdrant.js
   ```

## Usage

**1. Index the document** (embeds each paragraph and stores it in Qdrant):

```bash
node src/basicrag/index.js
```

**2. Start the reranker service** (port 8000):

```bash
cd reranker-service
uvicorn app.main:app --port 8000
```

The first start downloads the cross-encoder model. Check it with `GET http://localhost:8000/health`.

**3. Run a query:**

```bash
node src/basicrag/query.js
```

The question is hard-coded at the bottom of `src/basicrag/query.js`. Edit `query` there to ask something else. If the query matches an entry in `evaluation-dataset.js`, the console also prints RRF-vs-reranked metrics.

### Reranker API

`POST /rerank`

```json
{
  "query": "Who won the 2011 Cricket World Cup?",
  "chunks": [{ "chunk": "…", "source": "…", "paragraph_index": 18, "rrfScore": 0.03 }],
  "top_k": 3
}
```

Returns the chunks sorted by `rerank_score`, highest first.

### Qdrant demo

A small semantic-search example on a two-item menu (collection `items`):

```bash
npx tsx src/qdrant-demo/indexing.ts
npx tsx src/qdrant-demo/search.ts
```

## Configuration

Settings are in `CONFIG` at the top of `src/basicrag/query.js`:

| Option | Default | Meaning |
|--------|---------|---------|
| `candidateK` | 10 | Candidates passed from RRF to the reranker |
| `topK` | 3 | Final chunks sent to the LLM |
| `rrfConstant` | 60 | RRF `k` constant |
| `maxContextChars` | 8000 | Context size cap |

The Gemini model (`gemini-3.5-flash-lite`), temperature (0.2) and output limit (300 tokens) are set in `generateresponse.js`.

## Evaluation

`evaluation.js` computes **Precision@K**, **Recall@K** and **MRR**. `evaluation-dataset.js` holds five labelled MS Dhoni questions, each mapped to the paragraph that answers it. Chunk IDs have the form `source::paragraphIndex`.

## Known limitations

- Only `src/docs/MSDhoni.txt` is indexed and searched by BM25, although two other documents are in `src/docs/`. To use them, change the file path in `index.js` and `retriveBM25.js`.
- Chunking splits on blank lines (`\n\n`), so chunk quality depends on the document's formatting.
- Re-running `index.js` adds duplicate points, because each point gets a random UUID.
- BM25 is rebuilt in memory on every query.
- The `dev` and `index` scripts in `package.json` point to `src/indexing.ts`, which doesn't exist. Use the commands above instead.

## License

Not specified.
