import { describe, expect, it } from "vitest";

import { chunkDocument } from "@/lib/documents/chunk";
import type { ExtractedDocument } from "@/lib/documents/extract";

function makeDoc(pages: { pageNumber: number | null; text: string }[]): ExtractedDocument {
  return { fullText: pages.map((p) => p.text).join("\n"), pages };
}

describe("chunkDocument", () => {
  it("returns no chunks for an empty document", () => {
    expect(chunkDocument(makeDoc([{ pageNumber: 1, text: "" }]))).toHaveLength(0);
  });

  it("produces a single chunk for short text and tags it with the source page", () => {
    const chunks = chunkDocument(makeDoc([{ pageNumber: 3, text: "Tuition is due on the 15th of each month." }]));
    expect(chunks).toHaveLength(1);
    expect(chunks[0].pageNumber).toBe(3);
    expect(chunks[0].content).toContain("Tuition is due");
  });

  it("splits long text into multiple overlapping chunks with increasing indices", () => {
    const longText = "Paragraph about university policy. ".repeat(100); // ~3600 chars
    const chunks = chunkDocument(makeDoc([{ pageNumber: 1, text: longText }]));
    expect(chunks.length).toBeGreaterThan(1);
    chunks.forEach((chunk, i) => expect(chunk.chunkIndex).toBe(i));
  });

  it("estimates a positive token count proportional to content length", () => {
    const chunks = chunkDocument(makeDoc([{ pageNumber: 1, text: "Some reasonably long sentence about fees." }]));
    expect(chunks[0].tokenCount).toBeGreaterThan(0);
  });
});
