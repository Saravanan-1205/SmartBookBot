import express from 'express';
import bodyParser from 'body-parser';
import cors from 'cors';
import dotenv from 'dotenv';
import { v4 as uuidv4 } from 'uuid';
import {
  upsertDocuments,
  setEmbedding,
  getAllEmbeddings,
  getDocsByIds,
  getDocById,
  DocRecord,
  resetStore
} from './vectorStore';

dotenv.config();

const app = express();
app.use(cors());
app.use(bodyParser.json({ limit: '1mb' }));

const PORT = process.env.PORT || 4000;
const AZ_ENDPOINT = process.env.AZURE_FOUNDRY_ENDPOINT;
const AZ_KEY = process.env.AZURE_FOUNDRY_KEY;
const EMBED_MODEL = process.env.AZURE_EMBED_MODEL || 'foundry-embedding-001';
const CHAT_MODEL = process.env.AZURE_CHAT_MODEL || 'foundry-chat-001';

// --- Utilities ---
function cosine(a: number[], b: number[]) {
  let dot = 0, na = 0, nb = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    na += a[i] * a[i];
    nb += b[i] * b[i];
  }
  if (na === 0 || nb === 0) return 0;
  return dot / (Math.sqrt(na) * Math.sqrt(nb));
}

// deterministic pseudo-embedding fallback (if no Azure credentials present)
function pseudoEmbed(text: string, dim = 128): number[] {
  const vec = new Array(dim).fill(0).map(() => 0);
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    vec[i % dim] += (c % 31) / 31;
  }
  // normalize
  const sum = Math.sqrt(vec.reduce((s, v) => s + v * v, 0));
  return vec.map(v => v / (sum || 1));
}

async function azureEmbed(texts: string[]): Promise<number[][]> {
  if (!AZ_ENDPOINT || !AZ_KEY) {
    return texts.map(t => pseudoEmbed(t, 128));
  }
  // NOTE: Adjust this to the exact Foundry embeddings API when available
  const url = `${AZ_ENDPOINT.replace(/\/$/, '')}/embeddings`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': AZ_KEY },
    body: JSON.stringify({ model: EMBED_MODEL, input: texts })
  });
  if (!res.ok) throw new Error(`Embedding request failed: ${res.statusText}`);
  const body = await res.json();
  // Expected: body.data -> [{embedding: [...]}, ...]
  if (Array.isArray(body.data)) return body.data.map((d: any) => d.embedding);
  // Fallback: try body.embeddings
  if (Array.isArray(body.embeddings)) return body.embeddings;
  throw new Error('Unexpected embedding response format');
}

async function azureChat(prompt: string): Promise<string> {
  if (!AZ_ENDPOINT || !AZ_KEY) {
    // simple echo fallback that includes prompt context
    return `Assistant (local fallback): I would answer based on the following context:\n\n${prompt.slice(0, 800)}...`;
  }
  const url = `${AZ_ENDPOINT.replace(/\/$/, '')}/chat`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-key': AZ_KEY },
    body: JSON.stringify({ model: CHAT_MODEL, messages: [{ role: 'user', content: prompt }] })
  });
  if (!res.ok) throw new Error(`Chat request failed: ${res.statusText}`);
  const body = await res.json();
  // Try to find a message in response
  if (body?.choices?.[0]?.message?.content) return body.choices[0].message.content;
  if (body?.output?.[0]?.content?.[0]?.text) return body.output[0].content[0].text;
  return JSON.stringify(body);
}

// --- Endpoints ---
app.post('/ingest', async (req, res) => {
  try {
    const docs: Array<{ id?: string; text: string; metadata?: any }> = req.body.documents || [];
    const prepared = docs.map(d => ({ id: d.id || uuidv4(), text: d.text, metadata: d.metadata || {} }));
    upsertDocuments(prepared as DocRecord[]);
    // compute embeddings and save
    for (const d of prepared) {
      const em = await azureEmbed([d.text]);
      setEmbedding(d.id!, em[0]);
    }
    res.json({ ok: true, inserted: prepared.length });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ ok: false, error: err.message });
  }
});

app.post('/embed', async (req, res) => {
  try {
    const texts: string[] = req.body.texts || [];
    const embeddings = await azureEmbed(texts);
    res.json({ embeddings });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/search', async (req, res) => {
  try {
    const query: string = req.body.query;
    const k: number = req.body.k || 3;
    if (!query) return res.status(400).json({ error: 'query required' });
    const qEmb = (await azureEmbed([query]))[0];
    const all = getAllEmbeddings();
    const scored = all.map(a => ({ id: a.doc_id, score: cosine(qEmb, a.embedding) }));
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, k);
    const docs = getDocsByIds(top.map(t => t.id));
    const results = top.map(t => ({ score: t.score, doc: docs.find(d => d.id === t.id) }));
    res.json({ results });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/chat', async (req, res) => {
  try {
    const message: string = req.body.message;
    const k: number = req.body.k || 3;
    if (!message) return res.status(400).json({ error: 'message required' });
    // 1) retrieve
    const qEmb = (await azureEmbed([message]))[0];
    const all = getAllEmbeddings();
    const scored = all.map(a => ({ id: a.doc_id, score: cosine(qEmb, a.embedding) }));
    scored.sort((a, b) => b.score - a.score);
    const top = scored.slice(0, k);
    const docs = getDocsByIds(top.map(t => t.id));
    const context = docs.map(d => `Source (${d.id}): ${d.text}`).join('\n\n');
    // 2) build prompt
    const prompt = `You are a helpful Railway Ticketing Assistant. Use the following context to answer the user's question. If the answer is not in the context, say you don't know and offer to book or check live info.\n\nCONTEXT:\n${context}\n\nUSER QUESTION:\n${message}`;
    // 3) call chat model
    const reply = await azureChat(prompt);
    res.json({ reply, sources: docs.map(d => ({ id: d.id })) });
  } catch (err: any) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

app.post('/reset', async (req, res) => {
  try {
    resetStore();
    res.json({ ok: true });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => {
  console.log(`Server listening on port ${PORT}`);
});
