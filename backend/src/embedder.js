// backend/src/embedder.js
import crypto from "crypto";
import embeddings from "./embeddings.js";
import { getChromaCollection } from "./vectorstore.js";

const BATCH_SIZE = 32;

export async function embedAndStore(chunks) {
  if (!chunks || chunks.length === 0) {
    console.warn("embedAndStore called with empty chunks array — skipping.");
    return 0;
  }

  const collection = await getChromaCollection();

  const texts = chunks.map((c) => c.pageContent);
  const metadatas = chunks.map((c) => c.metadata);
  
  // Use content-based IDs so re-ingesting the same document upserts rather than duplicates
  const ids = chunks.map((c) => {
    const hash = crypto
      .createHash("sha256")
      // Include content so re-upload of different file with same name produces distinct IDs
      .update(`${c.metadata.source}_${c.metadata.chunkIndex}_${c.pageContent}`)
      .digest("hex")
      .slice(0, 16);
    return `chunk_${hash}`;
  });

  // Batch embedding to avoid single oversized request to Ollama
  const vectors = [];
  for (let i = 0; i < texts.length; i += BATCH_SIZE) {
    const batch = texts.slice(i, i + BATCH_SIZE);
    const batchVectors = await embeddings.embedDocuments(batch);
    vectors.push(...batchVectors);
  }

  console.log(
    `Generated ${vectors.length} embeddings, dimension: ${vectors[0].length}`
  );
  // Expected dimension for nomic-embed-text: 768

  await collection.add({
    ids,
    embeddings: vectors,
    documents: texts,
    metadatas,
  });

  return vectors.length;
}
