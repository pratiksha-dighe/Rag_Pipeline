
/**
 * Generate a unique ID for each document chunk.
 */
export function chunkId(source, paragraphIndex) {
  return `${source}::${paragraphIndex}`;
}

/**
 * Extract chunk ID from RRF or reranker result.
 */
function getChunkId(result) {
  const payload = result.payload ?? result;

  const source = payload.source ?? payload.filepath;

  const paragraphIndex =
    payload.paragraph_index ?? payload.paragraphIndex;

  if (source == null || paragraphIndex == null) {
    throw new Error("Chunk is missing source or paragraph index");
  }

  return chunkId(source, paragraphIndex);
}

/**
 * Precision@K
 * Relevant chunks in top K / K
 */
export function precisionAtK(results, relevantChunkIds, k) {
  const relevantSet = new Set(relevantChunkIds.map(String));

  const topResults = results.slice(0, k);

  const relevantCount = topResults.filter(result =>
    relevantSet.has(getChunkId(result))
  ).length;

  return relevantCount / k;
}

/**
 * Recall@K
 * Relevant chunks retrieved in top K / Total relevant chunks
 */
export function recallAtK(results, relevantChunkIds, k) {
  if (relevantChunkIds.length === 0) return 0;

  const relevantSet = new Set(relevantChunkIds.map(String));

  const topResults = results.slice(0, k);

  const retrievedRelevant = topResults.filter(result =>
    relevantSet.has(getChunkId(result))
  ).length;

  return retrievedRelevant / relevantSet.size;
}

/**
 * Reciprocal Rank
 * 1 / Rank of first relevant result
 */
export function reciprocalRankAtK(results, relevantChunkIds, k) {
  const relevantSet = new Set(relevantChunkIds.map(String));

  const topResults = results.slice(0, k);

  const relevantIndex = topResults.findIndex(result =>
    relevantSet.has(getChunkId(result))
  );

  if (relevantIndex === -1) return 0;

  return 1 / (relevantIndex + 1);
}

/**
 * Evaluate one query.
 */
export function evaluateRanking(results, relevantChunkIds, k = 3) {
  return {
    precisionAtK: precisionAtK(results, relevantChunkIds, k),
    recallAtK: recallAtK(results, relevantChunkIds, k),
    reciprocalRankAtK: reciprocalRankAtK(
      results,
      relevantChunkIds,
      k
    ),
  };
}

/**
 * Calculate average metrics across multiple queries.
 */
export function calculateAverageMetrics(evaluations) {
  if (!evaluations.length) {
    throw new Error("No evaluation results provided");
  }

  const total = evaluations.reduce(
    (acc, result) => ({
      precisionAtK: acc.precisionAtK + result.precisionAtK,
      recallAtK: acc.recallAtK + result.recallAtK,
      mrr: acc.mrr + result.reciprocalRankAtK,
    }),
    { precisionAtK: 0, recallAtK: 0, mrr: 0 }
  );

  const count = evaluations.length;

  return {
    precisionAtK: total.precisionAtK / count,
    recallAtK: total.recallAtK / count,
    mrr: total.mrr / count,
  };
}
