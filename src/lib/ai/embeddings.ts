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

/** Embeds document chunks at indexing time. */
export async function generateDocumentEmbeddings(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const { embeddings } = await embedMany({
    model: embeddingModel(),
    values: texts.map((text) => text.replaceAll("\n", " ").trim()),
    dimensions: EMBEDDING_DIMENSIONS,
    providerOptions: { google: { taskType: "RETRIEVAL_DOCUMENT" } },
  });
  return embeddings;
}

/** Formats a float vector as a pgvector text literal, e.g. "[0.01,-0.02,...]". */
export function toVectorLiteral(vector: number[]): string {
  return `[${vector.join(",")}]`;
}
