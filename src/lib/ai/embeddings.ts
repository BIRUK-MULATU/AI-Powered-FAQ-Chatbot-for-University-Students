import "server-only";

import { embed, embedMany } from "ai";

import { embeddingModel, EMBEDDING_DIMENSIONS } from "@/lib/ai/client";

/** Embeds a single query string at search time. */
export async function generateQueryEmbedding(text: string): Promise<number[]> {
  const { embedding } = await embed({
    model: embeddingModel(),
    value: text.replaceAll("\n", " ").trim(),
    dimensions: EMBEDDING_DIMENSIONS,
    providerOptions: { google: { taskType: "RETRIEVAL_QUERY" } },
  });
  return embedding;
}

// Gemini's free tier caps embedding calls at 100 requests/minute, and that
// quota counts each text in a batch individually — a single embedMany() call
// for a large document (e.g. 270 chunks from a 100+ page PDF) blows through
// it in one shot. Batch conservatively and pause between batches so indexing
// a big document degrades to "slower" instead of "fails outright".
const EMBED_BATCH_SIZE = 50;
const EMBED_BATCH_COOLDOWN_MS = 65_000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Embeds document chunks at indexing time, throttled to stay under the embedding rate limit. */
export async function generateDocumentEmbeddings(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const cleaned = texts.map((text) => text.replaceAll("\n", " ").trim());

  const embeddings: number[][] = [];
  for (let i = 0; i < cleaned.length; i += EMBED_BATCH_SIZE) {
    if (i > 0) await sleep(EMBED_BATCH_COOLDOWN_MS);
    const batch = cleaned.slice(i, i + EMBED_BATCH_SIZE);
    const { embeddings: batchEmbeddings } = await embedMany({
      model: embeddingModel(),
      values: batch,
      dimensions: EMBEDDING_DIMENSIONS,
      providerOptions: { google: { taskType: "RETRIEVAL_DOCUMENT" } },
    });
    embeddings.push(...batchEmbeddings);
  }
  return embeddings;
}

/** Formats a float vector as a pgvector text literal, e.g. "[0.01,-0.02,...]". */
export function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}
