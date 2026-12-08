
export function buildContext(relevantChunks) {

    return relevantChunks.map((chunk, index) => {

        const {
            chunk: text,
            file_path,
            paragraph_index
        } = chunk.payload;

        return `
Source: ${file_path}
Paragraph: ${paragraph_index}
Content: ${text}
        `.trim();

    }).join("\n\n");

}
