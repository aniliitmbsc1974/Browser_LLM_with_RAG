// backend/src/ragchain.js
import { ChatOllama } from "@langchain/ollama";
import { retrieveRelevantChunks } from "./retriever.js";

const llm = new ChatOllama({
  model: process.env.LLM_MODEL ?? "mistral",
  baseUrl: process.env.OLLAMA_BASE_URL ?? "http://localhost:11434",
  streaming: true,
});

function buildPrompt(context, question) {
  return `You are a helpful assistant. Answer ONLY from the context below.
If the context is insufficient, respond: "I don't have enough information in the provided documents to answer that question."

<context>
${context}
</context>

Question: ${question}

Answer:`;
}

export async function queryRAG(question, res) {
  // Set SSE headers before any await that could throw
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  const writeEvent = (payload) => {
    if (!res.writableEnded) {
      //console.log("JSON Data" , payload);
      res.write(`data: ${JSON.stringify(payload)}

`);
    }
  };

  try {
    const chunks = await retrieveRelevantChunks(question, 3);
    const context = chunks.map((c) => c.content).join("\n\n---\n\n");

    const sources = chunks.map((c) => ({
      source: c.metadata.source,
      chunkIndex: c.metadata.chunkIndex,
      excerpt: c.content.substring(0, 120) + "...",
    }));
    console.log("Log the sorces", sources);

    writeEvent({ type: "sources", sources });

    const prompt = buildPrompt(context, question);
    const stream = await llm.stream(prompt);

    for await (const chunk of stream) {
      // Stop writing if client already disconnected
      if (res.writableEnded) break;
      const text = chunk.content;
      if (text) writeEvent({ type: "token", text });
    }

    writeEvent({ type: "done" });
  } catch (err) {
    console.error({ event: "query_error", error: err.message, ts: Date.now() });
    // Send a structured error event if the stream is still open
    writeEvent({ type: "error", message: "Query failed. Check server logs." });
  } finally {
    if (!res.writableEnded) res.end();
  }
}
