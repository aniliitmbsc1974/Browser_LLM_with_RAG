# 📚 RAG Document Assistant

A full‑stack Retrieval‑Augmented Generation (RAG) application that lets you upload documents (PDF, Markdown, Text), embeds them into a ChromaDB vector store, and query them interactively using an Ollama‑powered LLM. The assistant streams answers back to the frontend with supporting sources.

---

## 🚀 Features
- **Document ingestion**: Upload `.pdf`, `.md`, or `.txt` files.
- **Chunking & embeddings**: Split documents into chunks, embed with Ollama embeddings (`nomic-embed-text` by default).
- **Vector storage**: Store embeddings in ChromaDB with cosine similarity.
- **Retrieval**: Query relevant chunks using semantic search.
- **LLM integration**: Stream answers from Ollama models (default: `mistral`).
- **Frontend chat UI**: React interface with live streaming responses and source citations.

---

## 🛠️ Tech Stack
- **Backend**: Node.js, Express, LangChain, Ollama, ChromaDB
- **Frontend**: React + Vite
- **Database**: ChromaDB (vector store)

---

## 📂 Project Structure
