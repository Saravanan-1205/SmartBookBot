Server README

This server provides simple endpoints to support RAG-based chat with Azure Foundry.

Setup

1. cd server
2. npm install
3. copy `.env.example` to `.env` and set `AZURE_FOUNDRY_ENDPOINT` and `AZURE_FOUNDRY_KEY` if you have them.
4. npm run dev

Endpoints

- POST /ingest { documents: [{ id?, text, metadata? }] } -> inserts docs and creates embeddings
- POST /embed { texts: [ ... ] } -> returns embeddings
- POST /search { query, k } -> returns top-k matches with scores
- POST /chat { message, k } -> runs a RAG flow and returns `reply` and `sources`

Notes

- If Azure credentials are missing the server uses a deterministic pseudo-embedding and a simple chat fallback, which makes it easy to try out the full flow locally without cloud costs.
- This is intentionally minimal and written to be easy to extend for the assessment (e.g., add real vector index, batching, or add an ANN index).
