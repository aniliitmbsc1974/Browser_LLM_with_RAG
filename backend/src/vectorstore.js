// backend/src/vectorstore.js
import { ChromaClient } from "chromadb";

const client = new ChromaClient({ path: "http://localhost:8000" });

export async function getChromaCollection() {
  const collection = await client.getOrCreateCollection({
    name: "local_rag_docs",
    metadata: { "hnsw:space": "cosine"},
  });
  console.log("Collection from DB:",collection);
  return collection;
}
