
import { generateEmbedding } from "./embedding.js";
import { retrieveRelevantChunks } from "./retrivechunk.js";
import { buildContext } from "./buildcontext.js";
import { generateResponse } from "./generateresponse.js";
import { retrieveBM25 } from "./retriveBM25.js";
import { rrf } from "./rrf.js";
import { rerankChunks } from "./rerank.js";
import { evaluateRanking } from "./evaluation.js";
import { evaluationDataset } from "./evaluation-dataset.js";

// Configuration
const CONFIG = {
  candidateK: 10, // Candidates passed to reranker
  topK: 3,         // Final chunks passed to LLM
  rrfConstant: 60,
  maxContextChars: 8000,
};

async function runRAG(query) {
  try {
    if (!query || !query.trim()) {
      throw new Error("Query cannot be empty");
    }

    console.log("\n========== RAG PIPELINE STARTED ==========");
    console.log("User Query:", query);

    // STEP 1: Generate embedding and BM25 results in parallel
    console.log("\nSTEP 1: Generating embedding and BM25 results...");

    const [queryEmbedding, bm25Results] = await Promise.all([
      generateEmbedding([query]),
      retrieveBM25(query),
    ]);

    if (!queryEmbedding || queryEmbedding.length === 0) {
      throw new Error("Failed to generate query embedding");
    }

    console.log("Embedding dimensions:", queryEmbedding.length);
    console.log("BM25 results:", bm25Results.length);

    // STEP 2: Vector retrieval
    console.log("\nSTEP 2: Performing vector search...");

    const vectorResults = await retrieveRelevantChunks(queryEmbedding);

    console.log("Vector results:", vectorResults.length);

    // STEP 3: Hybrid retrieval using RRF
    console.log("\nSTEP 3: Combining BM25 and vector results using RRF...");

    const rrfResults = rrf(
      [bm25Results, vectorResults],
      CONFIG.candidateK,
      CONFIG.rrfConstant
    );

    console.log("RRF candidates:", rrfResults.length);

    if (!rrfResults.length) {
      console.log("No relevant chunks found.");
      return null;
    }

    // STEP 4: Cross-encoder reranking
    console.log("\nSTEP 4: Reranking candidates...");

    const rerankedResults = await rerankChunks(
      query,
      rrfResults,
      CONFIG.topK
    );

    if (!rerankedResults.length) {
      console.log("No chunks returned by reranker.");
      return null;
    }

    console.log(
      "Reranked results:",
      JSON.stringify(
        rerankedResults.map((result, index) => ({
          rank: index + 1,
          paragraph: result.payload.paragraph_index,
          rerankScore: result.rerankScore,
          rrfScore: result.rrfScore,
        })),
        null,
        2
      )
    );

// STEP 4.1: Evaluate retrieval quality
console.log("\nSTEP 4.1: Evaluating retrieval quality...");

const testCase = evaluationDataset.find(
  item => item.query === query
);

if (testCase) {
  // Evaluate original RRF results
  const rrfMetrics = evaluateRanking(
    rrfResults,
    testCase.relevantChunkIds,
    CONFIG.topK
  );

  // Evaluate reranked results
  const rerankedMetrics = evaluateRanking(
    rerankedResults,
    testCase.relevantChunkIds,
    CONFIG.topK
  );

  console.log("\n========== RAG EVALUATION ==========");

  console.log("\nRRF Metrics:");
  console.table(rrfMetrics);

  console.log("\nReranked Metrics:");
  console.table(rerankedMetrics);

} else {
  console.log("No ground-truth evaluation data for this query.");
}


    // STEP 5: Build optimized context
    console.log("\nSTEP 5: Building context...");

    const context = buildContext(
      rerankedResults,
      CONFIG.maxContextChars
    );

    if (!context || !context.trim()) {
      console.log("Context is empty.");
      return null;
    }

    console.log("Context length:", context.length);

    // STEP 6: Generate response using Gemini
    console.log("\nSTEP 6: Generating response...");

    const response = await generateResponse(context, query);

    console.log("\n========== FINAL RESPONSE ==========");
    console.log(response);

    return response;

  } catch (error) {
    console.error("\nRAG Pipeline Error:", error.message);
    throw error;
  }
}

// Run RAG pipeline
const query = "Who won the 2011 Cricket World Cup?";

await runRAG(query);
