
import { loadDocument } from "./loadDocument.js";
import { chunkDocument } from "./chunkDoc.js";

// Step 1: Tokenization
function tokenize(text) {
    return text
        .toLowerCase()
        .replace(/[^\p{L}\p{N}\s]/gu, "")
        .split(/\s+/)
        .filter(Boolean);
}

// Step 2: Calculate Term Frequency
function calculateTermFrequency(tokens) {
    const tf = {};

    for (const token of tokens) {
        tf[token] = (tf[token] || 0) + 1;
    }

    return tf;
}

// Step 3: Calculate Inverse Document Frequency
function calculateIDF(tokenizedChunks) {
    const N = tokenizedChunks.length;
    const documentFrequency = {};

    for (const tokens of tokenizedChunks) {
        const uniqueTerms = new Set(tokens);

        for (const term of uniqueTerms) {
            documentFrequency[term] =
                (documentFrequency[term] || 0) + 1;
        }
    }

    const idf = {};

    for (const [term, df] of Object.entries(documentFrequency)) {
        idf[term] = Math.log(
            1 + (N - df + 0.5) / (df + 0.5)
        );
    }

    return idf;
}

// Step 4: Calculate BM25 Score
function calculateBM25Score(
    queryTokens,
    termFrequency,
    idf,
    documentLength,
    avgDocumentLength,
    k1 = 1.5,
    b = 0.75
) {
    let score = 0;

    for (const term of queryTokens) {
        const tf = termFrequency[term] || 0;
        const termIdf = idf[term] || 0;

        if (tf === 0) continue;

        const numerator = tf * (k1 + 1);

        const denominator =
            tf + k1 * (
                1 - b + b * documentLength / avgDocumentLength
            );

        score += termIdf * (numerator / denominator);
    }

    return score;
}

// Step 5: Retrieve relevant chunks
export async function retrieveBM25(query) {

    const filepath = "./src/docs/MSDhoni.txt";

    // Load document
    const document = await loadDocument(filepath);

    // Chunk document
    const paragraphs = await chunkDocument(document);

    // Tokenize query
    const queryTokens = tokenize(query);

    // Tokenize chunks
    const tokenizedChunks = paragraphs.map(tokenize);

    // Calculate average document length
    const totalLength = tokenizedChunks.reduce(
        (sum, tokens) => sum + tokens.length,
        0
    );

    const avgDocumentLength =
        totalLength / tokenizedChunks.length;

    // Calculate TF for every chunk
    const termFrequencies = tokenizedChunks.map(
        calculateTermFrequency
    );

    // Calculate IDF across all chunks
    const idf = calculateIDF(tokenizedChunks);

    // Calculate BM25 score for every chunk
    const results = paragraphs.map((text, index) => {

        const score = calculateBM25Score(
            queryTokens,
            termFrequencies[index],
            idf,
            tokenizedChunks[index].length,
            avgDocumentLength
        );

        return {
            text,
            filepath,
            paragraphIndex: index + 1,
            score
        };
    });

    // Sort by highest BM25 score
    results.sort((a, b) => b.score - a.score);

    // Return top N relevant chunks
    return results
        .filter(result => result.score > 0)
        .slice(0, 7);
}


