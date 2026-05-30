// backend/src/server.js
import express from "express";
import multer from "multer";
import cors from "cors";
import path from "path";
import fs from "fs";
import { loadDocument } from "./ingest.js";
import { chunkDocuments } from "./chunker.js";
import { embedAndStore } from "./embedder.js";
import { queryRAG } from "./ragchain.js";

const app = express();

// Restrict CORS to the known frontend origin only
app.use(cors({ origin: process.env.CORS_ORIGIN ?? "http://localhost:5173" }));
app.use(express.json());

// Ensure uploads directory exists
fs.mkdirSync("uploads/", { recursive: true });

const upload = multer({
  dest: "uploads/",
  limits: { fileSize: 50 * 1024 * 1024 }, // 50 MB hard cap
  fileFilter: (req, file, cb) => {
    const allowed = [".pdf", ".md", ".txt"];
    const ext = path.extname(file.originalname).toLowerCase();
    if (allowed.includes(ext)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${ext} not allowed. Accepted: ${allowed.join(", ")}`));
    }
  },
});

app.post("/api/ingest", upload.single("document"), async (req, res) => {
  // Guard: Multer may have rejected the file
  if (!req.file) {
    return res.status(400).json({ error: "No valid file received." });
  }

  const filePath = req.file.path;
  const originalName = req.file.originalname;

  try {
    const docs = await loadDocument(filePath, originalName);
    const chunks = await chunkDocuments(docs, originalName);
    await embedAndStore(chunks);

    res.json({
      success: true,
      filename: originalName,
      chunksCreated: chunks.length,
    });
  } catch (err) {
    // Do not expose internal error details to the client
    console.error({ event: "ingest_error", filename: originalName, error: err.message, ts: Date.now() });
    res.status(500).json({ error: "Ingestion failed. Check server logs." });
  } finally {
    // Always attempt cleanup regardless of success or failure
    fs.unlink(filePath, (unlinkErr) => {
      if (unlinkErr) console.warn("Temp file cleanup failed:", unlinkErr.message);
    });
  }
});

app.post("/api/query", async (req, res) => {
  const { question } = req.body;
  console.log("Incoming JSON:", req.body);
  if (!question || typeof question !== "string" || !question.trim()) {
    return res.status(400).json({ error: "Question required" });
  }
  // Truncate to prevent prompt manipulation via very long questions
  const safeQuestion = question.trim().slice(0, 1000);
  await queryRAG(safeQuestion, res);
});

const PORT = process.env.PORT ?? 3001;
app.listen(PORT, () => console.log(`RAG backend running on port ${PORT}`));
