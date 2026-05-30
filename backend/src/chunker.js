// backend/src/chunker.js
// Primary import for langchain ^0.3.x:
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
// Fallback if the above package is absent (older installs):
// import { RecursiveCharacterTextSplitter } from "langchain/text_splitter";

export async function chunkDocuments(docs, sourceFilename) {
  const splitter = new RecursiveCharacterTextSplitter({
    chunkSize: 500,
    chunkOverlap: 50,
    separators: ["\n\n", "\n", " ", ""],
  });

  const chunks = await splitter.splitDocuments(docs);

  // Attach metadata for source tracking
  return chunks.map((chunk, index) => ({
    ...chunk,
    metadata: {
      ...chunk.metadata,
      source: sourceFilename,
      chunkIndex: index
    },
  }));
}
