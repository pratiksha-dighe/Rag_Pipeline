
import { generateEmbedding } from "./embedding.js";
import { retrieveRelevantChunks } from "./retrivechunk.js";
import {buildContext} from "./buildcontext.js";
import { generateResponse } from "./generateresponse.js";

const query = "Who won the 2011 Cricket World Cup?"; // Replace with your query

// Generate query embedding
const queryEmbedding = await generateEmbedding([query]);

console.log("Query Embedding Length:", queryEmbedding.length);
console.log("Query Embedding Sample:", queryEmbedding.slice(0, 5));

// Retrieve relevant chunks
const relevantChunks = await retrieveRelevantChunks(queryEmbedding);

console.log("Relevant Chunks:", relevantChunks);


const context = await buildContext(relevantChunks);

console.log("Context:", context);


const response = await generateResponse(context, query);

console.log("Response:", response); 