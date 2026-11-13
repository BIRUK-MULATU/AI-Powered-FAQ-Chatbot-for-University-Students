import type { ExtractedDocument } from "@/lib/documents/extract";

export type TextChunk = {
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  sectionTitle: string | null;
  tokenCount: number;
};

const CHUNK_SIZE = 1000; // characters, ~250 tokens
const CHUNK_OVERLAP = 150;

function estimateTokenCount(text: string) {
  return Math.ceil(text.length / 4);
}

/** Best-effort heading detection: a short, title-cased or all-caps standalone line. */
function detectSectionTitle(text: string): string | null {
  const firstLine = text.split("\n").find((line) => line.trim().length > 0)?.trim();
  if (!firstLine || firstLine.length > 80) return null;
  const looksLikeHeading = firstLine === firstLine.toUpperCase() || /^[0-9.]*\s*[A-Z][a-z]/.test(firstLine);
  return looksLikeHeading ? firstLine : null;
}

export function chunkDocument(document: ExtractedDocument): TextChunk[] {
  const chunks: TextChunk[] = [];
  let chunkIndex = 0;

  for (const page of document.pages) {
    const text = page.text.trim();
    if (!text) continue;

    let start = 0;
    while (start < text.length) {
      const end = Math.min(start + CHUNK_SIZE, text.length);
      const content = text.slice(start, end).trim();

      if (content.length > 0) {
        chunks.push({
          chunkIndex: chunkIndex++,
          content,
          pageNumber: page.pageNumber,
          sectionTitle: detectSectionTitle(content),
          tokenCount: estimateTokenCount(content),
        });
      }

      if (end === text.length) break;
      start = end - CHUNK_OVERLAP;
    }
  }

  return chunks;
}
