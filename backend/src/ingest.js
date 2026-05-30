// backend/src/ingest.js
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { TextLoader } from "langchain/document_loaders/fs/text";
import fs from "fs";
import path from "path";

export async function loadDocument(filePath, originalName) {
  const ext = path.extname(originalName).toLowerCase();
  let loader;

  switch (ext) {
    case ".pdf":
      loader = new PDFLoader(filePath);
      break;
    case ".md":
    case ".txt":
      loader = new TextLoader(filePath);
      break;
    default:
      throw new Error(`Unsupported file type: ${ext}`);
  }

  const docs = await loader.load();
  return docs.map((doc, i) => ({
    ...doc,
    metadata: {
      ...doc.metadata,
      source: originalName,
      chunkIndex: i,
      _type: "text" //ensure required field
    },
  }));
}
