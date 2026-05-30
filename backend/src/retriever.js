// backend/src/retriever.js
import embeddings from "./embeddings.js";
import { getChromaCollection } from "./vectorstore.js";

export async function retrieveRelevantChunks(query, topK = 3) {
  const collection = await getChromaCollection();
  const queryEmbedding = await embeddings.embedQuery(query);

  const results = await collection.query({
    queryEmbeddings: [queryEmbedding],
    nResults: topK,
  });

  // Guard against empty collection or malformed response
  if (!results.documents?.[0]?.length) return [];

  return results.documents[0].map((doc, i) => ({
    content: doc,
    metadata:results.metadatas[0][i],
    distance: results.distances?.[0]?.[i] ?? null,
  }));
}
