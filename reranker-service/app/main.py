

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from sentence_transformers import CrossEncoder

app = FastAPI(title="RAG Reranker Service")

MODEL_NAME = "cross-encoder/ms-marco-MiniLM-L-6-v2"

print("Loading reranker model...")

model = CrossEncoder(MODEL_NAME)

print("Reranker model loaded!")


class Candidate(BaseModel):
    chunk: str
    source: str | None = None
    paragraph_index: int | None = None
    rrfScore: float | None = None


class RerankRequest(BaseModel):
    query: str
    chunks: list[Candidate]
    top_k: int = Field(default=3, ge=1, le=100)


@app.get("/health")
def health():
    return {"status": "healthy"}


@app.post("/rerank")
def rerank(request: RerankRequest):

    if not request.query.strip():
        raise HTTPException(
            status_code=400,
            detail="Query cannot be empty"
        )

    if not request.chunks:
        return {"results": []}

    # Create query-document pairs
    pairs = [
        [request.query, candidate.chunk]
        for candidate in request.chunks
    ]

    # Calculate relevance scores
    scores = model.predict(pairs)

    results = []

    for candidate, score in zip(request.chunks, scores):
        results.append({
            "chunk": candidate.chunk,
            "source": candidate.source,
            "paragraph_index": candidate.paragraph_index,
            "rrfScore": candidate.rrfScore,
            "rerank_score": float(score)
        })

    # Sort by cross-encoder relevance score
    results.sort(
        key=lambda item: item["rerank_score"],
        reverse=True
    )

    return {
        "results": results[:request.top_k]
    }
