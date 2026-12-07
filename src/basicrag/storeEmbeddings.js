
import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";

const client = new QdrantClient({
    url: process.env.QADRANT_HOST ,
    apiKey: process.env.QADRANT_API_KEY,
});

const collectionName = "people_embeddings";
const VECTOR_SIZE = 384;

export async function storeEmbeddings(embeddings, chunks, filePath) {

    // Validate input
    if (embeddings.length !== chunks.length) {
        throw new Error("Embeddings and chunks count mismatch");
    }

    // Prepare Qdrant points
    const points = embeddings.map((embedding, index) => ({
        id: index + 1,
        vector: embedding,
        payload: {
            chunk: chunks[index],
            source: filePath,
            paragraph_index: index,
            file_path: filePath,
        },
    }));

    // Correct Qdrant upsert syntax
    await client.upsert(collectionName, {
        points: points,
        wait: true,
    });

    console.log(
        `Stored ${points.length} embeddings in Qdrant collection "${collectionName}".`
    );
}
