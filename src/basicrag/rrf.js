
export function rrf(resultLists, topN = 3, k = 60) {

    const scores = new Map();

    for (const results of resultLists) {

        for (const [index, result] of results.entries()) {

            const text =
                result.payload?.chunk ||
                result.payload?.text ||
                result.text;

            if (!text) continue;

            const key = text
                .toLowerCase()
                .replace(/\s+/g, " ")
                .trim();

            const source =
                result.payload?.source ||
                result.payload?.file_path ||
                result.filepath ||
                result.filePath ||
                result.source ||
                "Unknown";

            const paragraphIndex =
                result.payload?.paragraph_index ??
                result.paragraphIndex ??
                result.paragraph_index ??
                null;

            const rank = index + 1;
            const rrfScore = 1 / (k + rank);

            if (!scores.has(key)) {
                scores.set(key, {
                    chunk: text,
                    source,
                    paragraph_index: paragraphIndex,
                    rrfScore: 0,
                    retrievalSources: []
                });
            }

            const existing = scores.get(key);

            existing.rrfScore += rrfScore;

            // Preserve metadata if another retriever has it
            if (existing.source === "Unknown" && source !== "Unknown") {
                existing.source = source;
            }

            if (existing.paragraph_index === null &&
                paragraphIndex !== null) {
                existing.paragraph_index = paragraphIndex;
            }

            existing.retrievalSources.push({
                rank,
                score: rrfScore
            });
        }
    }

    const finalResults = [...scores.values()]
        .sort((a, b) => b.rrfScore - a.rrfScore)
        .slice(0, topN)
        .map(result => ({
            payload: {
                chunk: result.chunk,
                source: result.source,
                paragraph_index: result.paragraph_index
            },
            rrfScore: result.rrfScore,
            retrievalSources: result.retrievalSources
        }));

    console.log("RRF Final Results:", finalResults);

    return finalResults;
}
