import "server-only";

import path from "node:path";

export type ExtractedPage = {
  pageNumber: number | null;
  text: string;
};

export type ExtractedDocument = {
  fullText: string;
  pages: ExtractedPage[];
};

export async function extractDocumentText(
  data: Buffer,
  fileType: "PDF" | "DOCX" | "TXT",
): Promise<ExtractedDocument> {
  if (fileType === "PDF") {
    const { PDFParse } = await import("pdf-parse");
    // pdfjs-dist defaults to the relative specifier "./pdf.worker.mjs" for its
    // Node fallback ("fake worker"), which Turbopack bundles into
    // .next/dev/server/chunks/ and then fails to resolve at runtime since the
    // real file isn't there. Pointing it at an absolute path sidesteps that
    // bundler-relative resolution entirely.
    PDFParse.setWorker(path.join(process.cwd(), "node_modules/pdfjs-dist/legacy/build/pdf.worker.mjs"));
    const parser = new PDFParse({ data });
    try {
      const result = await parser.getText();
      return {
        fullText: result.text,
        pages: result.pages.map((page) => ({ pageNumber: page.num, text: page.text })),
      };
    } finally {
      await parser.destroy();
    }
  }

  if (fileType === "DOCX") {
    const mammoth = await import("mammoth");
    const { value } = await mammoth.extractRawText({ buffer: data });
    return { fullText: value, pages: [{ pageNumber: null, text: value }] };
  }

  // TXT
  const text = data.toString("utf-8");
  return { fullText: text, pages: [{ pageNumber: null, text }] };
}
