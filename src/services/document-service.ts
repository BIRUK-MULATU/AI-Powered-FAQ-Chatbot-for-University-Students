import "server-only";

import { randomUUID } from "node:crypto";
import path from "node:path";

import { prisma } from "@/lib/database/client";
import { deleteFile, storeFile, readStoredFile } from "@/lib/storage";
import { extractDocumentText } from "@/lib/documents/extract";
import { chunkDocument } from "@/lib/documents/chunk";
import { generateDocumentEmbeddings, toVectorLiteral } from "@/lib/ai/embeddings";
import type { DocumentFileType } from "@prisma/client";

const EXTENSION_TO_TYPE: Record<string, DocumentFileType> = {
  ".pdf": "PDF",
  ".docx": "DOCX",
  ".txt": "TXT",
};

export function resolveFileType(fileName: string): DocumentFileType | null {
  return EXTENSION_TO_TYPE[path.extname(fileName).toLowerCase()] ?? null;
}

type CreateDocumentInput = {
  title: string;
  fileName: string;
  data: Buffer;
  contentType: string;
  universityId?: string | null;
  departmentId?: string | null;
  uploadedById: string;
};

export async function createDocument(input: CreateDocumentInput) {
  const fileType = resolveFileType(input.fileName);
  if (!fileType) {
    throw new Error("Unsupported file type. Only PDF, DOCX and TXT are allowed.");
  }

  const stored = await storeFile(input.fileName, input.data, input.contentType);

  const document = await prisma.document.create({
    data: {
      title: input.title,
      fileName: input.fileName,
      fileType,
      fileUrl: stored.url,
      fileSize: input.data.length,
      universityId: input.universityId ?? null,
      departmentId: input.departmentId ?? null,
      uploadedById: input.uploadedById,
      status: "UPLOADED",
    },
  });

  // Process inline: extract -> chunk -> embed -> index. For very large
  // documents this should move to a background queue; acceptable for the
  // document sizes a university knowledge base typically uploads.
  await indexDocumentContent(document.id, input.data, fileType);

  return prisma.document.findUniqueOrThrow({ where: { id: document.id } });
}

async function indexDocumentContent(documentId: string, data: Buffer, fileType: DocumentFileType) {
  await prisma.document.update({ where: { id: documentId }, data: { status: "PROCESSING", processingError: null } });

  try {
    const extracted = await extractDocumentText(data, fileType);
    const chunks = chunkDocument(extracted);

    if (chunks.length === 0) {
      throw new Error("No extractable text found in this document.");
    }

    const embeddings = await generateDocumentEmbeddings(chunks.map((chunk) => chunk.content));

    await prisma.documentChunk.deleteMany({ where: { documentId } });

    for (let i = 0; i < chunks.length; i++) {
      const chunk = chunks[i];
      const embeddingLiteral = toVectorLiteral(embeddings[i]);
      await prisma.$executeRawUnsafe(
        `INSERT INTO "DocumentChunk" (id, "documentId", "chunkIndex", content, "pageNumber", "sectionTitle", "tokenCount", embedding, "createdAt")
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8::vector, now())`,
        randomUUID(),
        documentId,
        chunk.chunkIndex,
        chunk.content,
        chunk.pageNumber,
        chunk.sectionTitle,
        chunk.tokenCount,
        embeddingLiteral,
      );
    }

    await prisma.document.update({ where: { id: documentId }, data: { status: "INDEXED" } });
  } catch (error) {
    await prisma.document.update({
      where: { id: documentId },
      data: { status: "FAILED", processingError: error instanceof Error ? error.message : "Unknown processing error" },
    });
    throw error;
  }
}

export async function reprocessDocument(documentId: string) {
  const document = await prisma.document.findUniqueOrThrow({ where: { id: documentId } });
  const data = await readStoredFile(document.fileUrl);
  await indexDocumentContent(documentId, data, document.fileType);
  return prisma.document.findUniqueOrThrow({ where: { id: documentId } });
}

export async function deleteDocument(documentId: string) {
  const document = await prisma.document.findUniqueOrThrow({ where: { id: documentId } });
  await deleteFile(document.fileUrl);
  await prisma.document.delete({ where: { id: documentId } });
}

export async function listDocuments(params: { page: number; pageSize: number; search?: string }) {
  const where = params.search
    ? { title: { contains: params.search, mode: "insensitive" as const } }
    : {};

  const [items, total] = await Promise.all([
    prisma.document.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
      include: { uploadedBy: { select: { name: true, email: true } }, university: true, department: true },
    }),
    prisma.document.count({ where }),
  ]);

  return { items, total, page: params.page, pageSize: params.pageSize };
}

export async function getDocument(documentId: string) {
  return prisma.document.findUnique({
    where: { id: documentId },
    include: { chunks: { orderBy: { chunkIndex: "asc" } }, uploadedBy: { select: { name: true, email: true } } },
  });
}
