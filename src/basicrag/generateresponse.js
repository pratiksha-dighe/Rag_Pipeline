
import { GoogleGenAI } from "@google/genai";
import "dotenv/config";

const ai = new GoogleGenAI({
  apiKey:process.env.GEMINI_API_KEY,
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
You are a helpful RAG assistant.

Answer the question using ONLY the provided context.
If the answer is unavailable, say:
"I don't have enough information to answer this question."

Context:
${context}

Question:
${query}

Answer:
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
