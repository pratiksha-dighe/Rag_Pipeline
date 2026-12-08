
import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";
import { randomUUID } from "node:crypto";


const client = new QdrantClient({
    url: process.env.QADRANT_HOST,
    apiKey: process.env.QADRANT_API_KEY,
});

const collectionName = "people_embeddings";
const VECTOR_SIZE = 384;

export async function storeEmbeddings(embeddings, chunks, filePath) {

    if (embeddings.length !== chunks.length) {
        throw new Error("Embeddings and chunks count mismatch");
    }

    const points = embeddings.map((embedding, index) => {

        if (embedding.length !== VECTOR_SIZE) {
            throw new Error(`Invalid embedding size at index ${index}`);
        }

        return {
            id: randomUUID(),
            vector: embedding,
            payload: {
                chunk: chunks[index],
                source: filePath,
                paragraph_index: index,
                file_path: filePath,
            },
        };
    });

    await client.upsert(collectionName, {
        points,
        wait: true,
    });

    console.log(
        `Stored ${points.length} embeddings in Qdrant collection "${collectionName}".`
    );
}