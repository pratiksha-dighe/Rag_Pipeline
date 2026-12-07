// 1. Imports
import { QdrantClient } from "@qdrant/js-client-rest";
import { pipeline } from "@huggingface/transformers";
import "dotenv/config";

// 2. Qdrant configuration
const client = new QdrantClient({
    url: process.env.QDRANT_HOST || "http://localhost:6333",
    apiKey: process.env.QDRANT_API_KEY,
});

// 3. Collection configuration
const collectionName = "items";
const VECTOR_SIZE = 384;

// 4. Your menu data goes here
const menuItems = [
    [
        "Pad Thai with Tofu",
        "Stir-fried rice noodles with tofu bean sprouts scallions and crushed peanuts in traditional tamarind sauce",
        "$13.95",
        "Noodles"
    ],
    [
        "Grilled Salmon Fillet",
        "Wild-caught Atlantic salmon grilled with lemon butter and fresh herbs served with seasonal vegetables",
        "$24.50",
        "Seafood Entrees"
    ]
];

// 5. Initialize embedding model
console.log("Loading embedding model...");

const extractor = await pipeline(
    "feature-extraction",
    "Xenova/all-MiniLM-L6-v2"
);

console.log("Embedding model loaded!");

// 6. Create collection if it doesn't exist
const collections = await client.getCollections();

const collectionExists = collections.collections.some(
    (collection) => collection.name === collectionName
);

if (!collectionExists) {
    await client.createCollection(collectionName, {
        vectors: {
            size: VECTOR_SIZE,
            distance: "Cosine",
        },
    });

    console.log("Collection created!");
} else {
    console.log("Collection already exists!");
}

// 7. Generate embeddings
const points = [];

for (let idx = 0; idx < menuItems.length; idx++) {
    const menuItem = menuItems[idx];

    const text = `${menuItem[0]} ${menuItem[1]}`;

    const output = await extractor(text, {
        pooling: "mean",
        normalize: true,
    });

    const embedding = Array.from(output.data);

    points.push({
        id: idx + 1,
        vector: embedding,
        payload: {
            item_name: menuItem[0],
            description: menuItem[1],
            price: menuItem[2],
            category: menuItem[3],
        },
    });

    console.log(`Generated embedding: ${menuItem[0]}`);
}

// 8. Insert into Qdrant
await client.upsert(collectionName, {
    points,
});

console.log(`Successfully indexed ${points.length} menu items!`);