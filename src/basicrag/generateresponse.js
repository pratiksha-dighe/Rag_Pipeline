
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

export async function generateResponse(context, query) {
  const maxRetries = 3;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(`Calling Gemini API (Attempt ${attempt})...`);

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash-lite",
        contents: `
You are a helpful AI assistant using a Retrieval-Augmented Generation system.

Answer the user's question using ONLY the provided context.

Rules:
1. Do not make up facts.
2. If the answer is not available in the context, say:
   "I could not find sufficient information in the provided documents."
3. Every factual statement must include a source citation.
4. Use the source IDs provided in the context.
5. Cite sources using this format: [S1], [S2].
6. Do not invent source IDs.

Context:
${context}

Question:
${query}

Provide a clear and concise answer with citations.
        `,
        config: {
          temperature: 0.2,
          maxOutputTokens: 300,
        },
      });

      return response.text;

    } catch (error) {
      const status = error.status;

      // Retry temporary server and rate-limit errors
      const shouldRetry =
        status === 503 ||
        status === 429 ||
        status >= 500;

      if (!shouldRetry || attempt === maxRetries) {
        console.error("Gemini API Error:", error.message);
        throw error;
      }

      const delay = 1000 * Math.pow(2, attempt - 1);

      console.log(
        `Gemini temporarily unavailable. Retrying in ${delay / 1000} seconds...`
      );

      await sleep(delay);
    }
  }
}
