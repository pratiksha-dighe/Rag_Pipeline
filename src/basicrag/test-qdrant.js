
import { QdrantClient } from "@qdrant/js-client-rest";
import "dotenv/config";

const client = new QdrantClient({
    url: process.env.QADRANT_HOST,
    apiKey: process.env.QADRANT_API_KEY,
});


try {
    console.log("Testing Qdrant Cloud connection...");

    const collections = await client.getCollections();

    console.log("Connection successful!");
    console.log("Collections:", collections.collections);

    const info = await client.getCollection("people_embeddings");

    console.log("Collection details:");
    console.log(info.config.params.vectors);

} catch (error) {
    console.error("Connection failed:", error.status);
    console.error(error.data || error.message);
}
