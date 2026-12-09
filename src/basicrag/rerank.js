
export async function rerankChunks(query, chunks, topK = 3) {
  if (!chunks.length) {
    return [];
  }

  const candidates = chunks.map(result => ({
    chunk: result.payload.chunk,
    source: result.payload.source,
    paragraph_index: result.payload.paragraph_index,
    rrfScore: result.rrfScore
  }));

  const response = await fetch(
    "http://localhost:8000/rerank",
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        query,
        chunks: candidates,
        top_k: topK
      }),
      signal: AbortSignal.timeout(30000)
    }
  );

  if (!response.ok) {
    const error = await response.text();

    throw new Error(
      `Reranker API failed: ${response.status} ${error}`
    );
  }

  const data = await response.json();

  return data.results.map(result => ({
    payload: {
      chunk: result.chunk,
      source: result.source,
      paragraph_index: result.paragraph_index
    },
    rrfScore: result.rrfScore,
    rerankScore: result.rerank_score
  }));
}
