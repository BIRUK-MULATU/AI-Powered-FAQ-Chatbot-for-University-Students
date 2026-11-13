import "server-only";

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
