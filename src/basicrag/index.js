import { loadDocument } from "./loadDocument.js";
import { chunkDocument } from "./chunkDoc.js";
import { generateEmbedding } from "./embedding.js";
import { storeEmbeddings } from "./storeEmbeddings.js";

const filePath = "./src/docs/MSDhoni.txt"; // Replace with the path to your document

const data = await loadDocument(filePath);

const chunks = chunkDocument(data);
console.log("Number of chunks:", chunks.length);    

const embeddingsData = await Promise.all(chunks.map(generateEmbedding));
console.log("Number of embeddings:", embeddingsData);

await storeEmbeddings(embeddingsData, chunks ,filePath);
