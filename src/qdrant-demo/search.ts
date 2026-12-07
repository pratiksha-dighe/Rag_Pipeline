
import { QdrantClient } from "@qdrant/js-client-rest";
import { pipeline } from "@huggingface/transformers";
import "dotenv/config";

// 1. Qdrant configuration
const client = new QdrantClient({
    url: process.env.QDRANT_HOST || "http://localhost:6333",
    apiKey: process.env.QDRANT_API_KEY,
});

// 2. Collection configuration
const collectionName = "items";

// 3. Initialize embedding model
console.log("Loading embedding model...");

const extractor = await pipeline(
    "feature-extraction",
    "Xenova/all-MiniLM-L6-v2"
);

console.log("Embedding model loaded!");

// 4. Search query
const queryText = "tofu dishes";

// 5. Generate query embedding
const output = await extractor(queryText, {
    pooling: "mean",
    normalize: true,
});

const queryVector = Array.from(output.data);

console.log("Query embedding generated!");
console.log("Vector dimensions:", queryVector.length);

// 6. Search in Qdrant
const results = await client.query(collectionName, {
    query: queryVector,
    limit: 3,
    with_payload: true,
    score_threshold: 0.5,
});

// 7. Display results
console.log("\nSearch Results:\n");

if (results.points.length === 0) {
    console.log("No matching menu items found.");
}

for (const result of results.points) {
    console.log(`Item: ${result.payload?.item_name || "N/A"}`);
    console.log(`Score: ${result.score}`);
    console.log(`Description: ${result.payload?.description || "N/A"}`);
    console.log(`Price: ${result.payload?.price || "N/A"}`);
    console.log("-----------------------------");
}
