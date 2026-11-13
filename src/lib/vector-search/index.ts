import "server-only";

import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/database/client";
import { toVectorLiteral } from "@/lib/ai/embeddings";

export type RetrievedChunk = {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  content: string;
  pageNumber: number | null;
  sectionTitle: string | null;
  score: number;
};

type SearchOptions = {
  topK: number;
  minScore: number;
  universityId?: string | null;
};

/**
 * Cosine-similarity search over indexed document chunks via pgvector's `<=>`
 * operator. Only chunks belonging to INDEXED documents are eligible — a
 * document mid-processing or that failed indexing must never ground an
 * answer.
 */
export async function searchSimilarChunks(
  queryEmbedding: number[],
  { topK, minScore, universityId }: SearchOptions,
): Promise<RetrievedChunk[]> {
  const vectorLiteral = toVectorLiteral(queryEmbedding);

  const universityFilter = universityId
    ? Prisma.sql`AND d."universityId" = ${universityId}`
    : Prisma.empty;

  const rows = await prisma.$queryRaw<
    {
      chunkId: string;
      documentId: string;
      documentTitle: string;
      content: string;
      pageNumber: number | null;
      sectionTitle: string | null;
      score: number;
    }[]
  >(Prisma.sql`
    SELECT
      c.id AS "chunkId",
      c."documentId" AS "documentId",
      d.title AS "documentTitle",
      c.content AS "content",
      c."pageNumber" AS "pageNumber",
      c."sectionTitle" AS "sectionTitle",
      1 - (c.embedding <=> ${vectorLiteral}::vector) AS "score"
    FROM "DocumentChunk" c
    JOIN "Document" d ON d.id = c."documentId"
    WHERE d.status = 'INDEXED' AND c.embedding IS NOT NULL
    ${universityFilter}
    ORDER BY c.embedding <=> ${vectorLiteral}::vector
    LIMIT ${topK}
  `);

  return rows.filter((row) => row.score >= minScore);
}
