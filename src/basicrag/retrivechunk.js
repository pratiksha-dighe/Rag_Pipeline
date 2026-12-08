

import { QdrantClient } from "@qdrant/js-client-rest";
import { pipeline } from "@huggingface/transformers";
import "dotenv/config";

// 1. Qdrant configuration
const client = new QdrantClient({
    url: process.env.QADRANT_HOST,
    apiKey: process.env.QADRANT_API_KEY,
});



// 2. Collection configuration
const collectionName = "people_embeddings";

export async function retrieveRelevantChunks(queryEmbedding) {

    const searchResults = await client.query(collectionName, {
        query: queryEmbedding,
        limit: 3,
        with_payload: true,
    });

    const relevantChunks = searchResults.points.map((result) => ({
        score: result.score,
        payload: result.payload,
    }));

    return relevantChunks;
}


