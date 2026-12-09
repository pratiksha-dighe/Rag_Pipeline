
export function buildContext(chunks, maxChars = 8000) {
  const seen = new Set();
  const selectedChunks = [];

  let totalChars = 0;

  for (const result of chunks) {
    const text = result.payload?.chunk || "";

    if (!text.trim()) continue;

    const normalizedText = text
      .toLowerCase()
      .replace(/\s+/g, " ")
      .trim();

    if (seen.has(normalizedText)) continue;

    const source = result.payload?.source || "Unknown";
    const paragraphIndex =
      result.payload?.paragraph_index ?? "Unknown";

    const sourceId = `S${selectedChunks.length + 1}`;

    const formattedChunk = `
[${sourceId}]
Source: ${source}
Paragraph: ${paragraphIndex}
Content: ${text}
`.trim();

    if (totalChars + formattedChunk.length > maxChars) {
      break;
    }

    seen.add(normalizedText);
    selectedChunks.push(formattedChunk);
    totalChars += formattedChunk.length;
  }

  console.log("Selected chunks:", selectedChunks.length);
  console.log("Total context characters:", totalChars);

  return selectedChunks.join("\n\n");
}
