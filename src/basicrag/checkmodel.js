import "dotenv/config";

const apiKey = process.env.GEMINI_API_KEY;

const response = await fetch(
  `https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`
);

const data = await response.json();

if (!response.ok) {
  console.error("Unable to fetch models:", data);
  process.exit(1);
}

const availableModels = data.models
  .filter(model =>
    model.supportedGenerationMethods?.includes("generateContent")
  )
  .map(model => model.name);

console.log("Models supporting generateContent:");

console.log(availableModels);