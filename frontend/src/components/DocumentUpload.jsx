// frontend/src/components/DocumentUpload.jsx
import { useState, useCallback } from "react";

const API_BASE = import.meta.env.VITE_API_BASE ?? "http://localhost:3001";

export default function DocumentUpload({ onIngested }) {
  const [uploading, setUploading] = useState(false);
  const [status, setStatus] = useState(null);
  const [dragOver, setDragOver] = useState(false);

  const handleFile = useCallback(async (file) => {
    setUploading(true);
    setStatus(`Ingesting ${file.name}...`);

    const formData = new FormData();
    formData.append("document", file);

    try {
      const res = await fetch(`${API_BASE}/api/ingest`, {
        method: "POST",
        body: formData,
      });
      const data = await res.json();

      if (data.success) {
        setStatus(`${data.filename}: ${data.chunksCreated} chunks indexed`);
        onIngested?.(data);
      } else {
        setStatus(`Error: ${data.error}`);
      }
    } catch (err) {
      setStatus(`Upload failed: ${err.message}`);
    } finally {
      setUploading(false);
    }
  }, [onIngested]);

  const onDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
      style={{
        border: `2px dashed ${dragOver ? "#4f46e5" : "#ccc"}`,
        padding: "2rem",
        textAlign: "center",
        borderRadius: "8px",
        background: dragOver ? "#eef2ff" : "#fafafa",
      }}
    >
      <p>Drag and drop a PDF, MD, or TXT file here</p>
      <input
        type="file"
        accept=".pdf,.md,.txt"
        onChange={(e) => e.target.files[0] && handleFile(e.target.files[0])}
        disabled={uploading}
      />
      {status && <p style={{ marginTop: "1rem" }}>{status}</p>}
    </div>
  );
}
