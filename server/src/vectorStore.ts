import path from 'path';
import fs from 'fs';

const STORE_FILE = path.join(__dirname, '..', 'data', 'store.json');
if (!fs.existsSync(path.dirname(STORE_FILE))) fs.mkdirSync(path.dirname(STORE_FILE), { recursive: true });

interface Persisted {
  documents: { [id: string]: { text: string; metadata: any } };
  embeddings: { [id: string]: number[] };
}

function readStore(): Persisted {
  if (!fs.existsSync(STORE_FILE)) return { documents: {}, embeddings: {} };
  try {
    return JSON.parse(fs.readFileSync(STORE_FILE, 'utf-8')) as Persisted;
  } catch (e) {
    return { documents: {}, embeddings: {} };
  }
}

function writeStore(s: Persisted) {
  fs.writeFileSync(STORE_FILE, JSON.stringify(s, null, 2), 'utf-8');
}

export interface DocRecord {
  id: string;
  text: string;
  metadata?: Record<string, any> | string;
}

export function upsertDocuments(docs: DocRecord[]) {
  const s = readStore();
  for (const d of docs) s.documents[d.id] = { text: d.text, metadata: d.metadata || {} };
  writeStore(s);
}

export function setEmbedding(docId: string, vector: number[]) {
  const s = readStore();
  s.embeddings[docId] = vector;
  writeStore(s);
}

export function getAllEmbeddings(): {doc_id: string, embedding: number[]}[] {
  const s = readStore();
  return Object.entries(s.embeddings).map(([doc_id, embedding]) => ({ doc_id, embedding }));
}

export function getDocById(id: string): DocRecord | null {
  const s = readStore();
  const d = s.documents[id];
  if (!d) return null;
  return { id, text: d.text, metadata: d.metadata };
}

export function getDocsByIds(ids: string[]) {
  const s = readStore();
  return ids.map(id => ({ id, text: s.documents[id]?.text || '', metadata: s.documents[id]?.metadata || {} }));
}

export function resetStore() {
  writeStore({ documents: {}, embeddings: {} });
}

