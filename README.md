<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://github.com/user-attachments/assets/0aa67016-6eaf-458a-adb2-6e31a0763ed6" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/drive/1gAS4kR78RpRADCV_S4Ku1wGd3UW1LL0O

## Problem Statement

We are building a **Railway Ticketing Assistant** — an LLM-powered chatbot that helps users search train schedules, book tickets, check booking status, and cancel bookings through a conversational chat interface. **Target users** are commuters and occasional travelers who prefer a natural-language booking flow or need quick help resolving dates, seat options, or cancellations.

This problem was chosen because booking flows are common, involve multi-step user intent, and benefit from RAG (Retrieval-Augmented Generation) to ground responses with factual data (schedules, booking records, policy text).

### Project goals for the internship assessment

- Implement a clear RAG pipeline using **Azure AI Foundry** (LLM + embedding models).
- Provide an ingestion script and a small vector store (SQLite) to hold documents and embeddings.
- Expose server endpoints for ingest, embed, search, and chat, and connect the frontend to show retrieved citations.
- Include setup instructions, a small sample dataset, and a 5–10 minute demo video demonstrating the RAG flow.

## Architecture & RAG Flow

**High-level components**

- **Frontend (React + Vite):** `components/Chatbot.tsx` sends user messages to the backend and displays replies and citations.
- **Backend (Node/Express):** A small server with endpoints `POST /ingest`, `POST /embed`, `POST /search`, and `POST /chat` to coordinate embeddings, retrieval, and LLM calls.
- **Data store (SQLite):** Stores original documents and corresponding embeddings in simple tables for this assessment (easy to set up and portable).
- **Embeddings & LLM (Azure Foundry):** Use Azure Foundry embedding models to compute vectors and Azure Foundry LLM for chat completions. Fallback to existing Gemini integration if desired.
- **Vector search (Local brute-force):** For small datasets, compute cosine similarity across stored vectors and retrieve top-k documents. This is simple and reproducible for the assessment.

**RAG flow**

1. User sends a message via the frontend.
2. Backend performs a semantic search over stored embeddings to retrieve the top-k relevant documents.
3. Construct a prompt that includes the retrieved context and the user's query.
4. Send the prompt to Azure Foundry LLM and return the response to the frontend, including source citations.

**Why Azure Foundry?**

Azure Foundry integrates well with Microsoft/Azure services, supports a variety of embedding and chat models, and simplifies production-ready deployment for Azure-focused projects. This assessment uses Azure Foundry to demonstrate cloud-native RAG integration while keeping the architecture simple and reproducible.


## Run Locally

**Prerequisites:**  Node.js

1. Install dependencies:
   `npm install`
2. Set the required API keys and configuration in `.env.local`. Example variables we'll use in this assessment:
   - `AZURE_FOUNDRY_ENDPOINT` and `AZURE_FOUNDRY_KEY` (preferred)
   - `GEMINI_API_KEY` (kept for backward compatibility)
3. Run the app:
   `npm run dev`
