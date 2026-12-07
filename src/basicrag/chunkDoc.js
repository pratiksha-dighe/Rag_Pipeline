export function chunkDocument(document) {
    console.log("Document length:", document.length);
  const chunks = document
  .trim()
  .split("\n\n")
  .map((chunk) => chunk.trim())
  .filter((chunk) => chunk.length > 0);
  console.log("Number of chunks:", chunks.length);
  return chunks;
}