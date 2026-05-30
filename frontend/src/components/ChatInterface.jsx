// frontend/src/components/ChatInterface.jsx
import { useState } from "react";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:3001";

export default function ChatInterface() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  const sendQuery = async () => {
    if (!input.trim() || loading) return;
    const question = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", text: question }]);
    setLoading(true);

    try {
      const res = await fetch(`${API_BASE}/api/query`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });

      // Guard: ReadableStream may be unavailable
      if (!res.body) throw new Error("Streaming not supported in this environment.");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let assistantText = "";
      let sources = [];
      let buffer = "";

      setMessages((prev) => [...prev, { role: "assistant", text: "", sources: [] }]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop(); // Hold back the last (potentially incomplete) line

        for (const line of lines) {
          if (!line.startsWith("data: ")) continue;
          try {
            const payload = JSON.parse(line.slice(6));

            if (payload.type === "sources") {
              sources = payload.sources;
            } else if (payload.type === "token") {
              assistantText += payload.text;
            } else if (payload.type === "error") {
              assistantText = `Error: ${payload.message}`;
            }
            // "done" type is intentionally a no-op; stream ends via reader done flag
          } catch (parseErr) {
            console.warn("Skipping malformed SSE line:", line);
          }
        }

        setMessages((prev) => {
          const updated = [...prev];
          updated[updated.length - 1] = {
            role: "assistant",
            text: assistantText,
            sources,
          };
          return updated;
        });
      }
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", text: `Error: ${err.message}`, sources: [] },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ maxWidth: "700px", margin: "0 auto" }}>
      <div style={{ minHeight: "400px", padding: "1rem" }}>
        {messages.map((msg, i) => (
          <div key={i} style={{ marginBottom: "1rem" }}>
            <strong>{msg.role === "user" ? "You" : "Assistant"}:</strong>
            <p style={{ whiteSpace: "pre-wrap" }}>{msg.text}</p>
            {msg.sources?.length > 0 && (
              <div style={{ fontSize: "0.85rem", color: "#666", marginTop: "0.5rem" }}>
                <strong>Sources:</strong>
                {msg.sources.map((s, j) => (
                  <div key={j}>
                    📄 {s.source} (chunk {s.chunkIndex}): {s.excerpt}
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && !loading && sendQuery()}
          placeholder="Ask a question about your documents..."
          style={{ flex: 1, padding: "0.5rem" }}
          disabled={loading}
        />
        <button onClick={sendQuery} disabled={loading}>
          {loading ? "..." : "Ask"}
        </button>
      </div>
    </div>
  );
}
