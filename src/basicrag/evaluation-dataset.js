
import { chunkId } from "./evaluation.js";

const source = "./src/docs/MSDhoni.txt";

export const evaluationDataset = [
  {
    query: "Who won the 2011 Cricket World Cup?",
    relevantChunkIds: [chunkId(source, 18)],
  },
  {
    query: "When did Dhoni make his ODI debut?",
    relevantChunkIds: [chunkId(source, 2)],
  },
  {
    query: "How many runs did Dhoni score in ODI cricket?",
    relevantChunkIds: [chunkId(source, 2)],
  },
  {
    query: "Which team did Dhoni play for in IPL?",
    relevantChunkIds: [chunkId(source, 2)],
  },
  {
    query: "Which ICC tournaments did Dhoni win as captain?",
    relevantChunkIds: [chunkId(source, 18)],
  },
];
