import { readFile } from "node:fs/promises";
import path from "node:path";

import { NextResponse } from "next/server";

import { localUploadDir } from "@/lib/storage";

const CONTENT_TYPES: Record<string, string> = {
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".txt": "text/plain",
};

// Dev-only fallback for serving locally stored uploads when BLOB_READ_WRITE_TOKEN
// is not configured. See src/lib/storage.
export async function GET(_request: Request, { params }: { params: Promise<{ key: string }> }) {
  const { key } = await params;

  // Reject path traversal — key must be a plain filename, never contain separators.
  if (key.includes("/") || key.includes("..")) {
    return NextResponse.json({ error: "Invalid file key" }, { status: 400 });
  }

  const filePath = path.join(localUploadDir(), key);

  try {
    const data = await readFile(filePath);
    const ext = path.extname(key).toLowerCase();
    const contentType = CONTENT_TYPES[ext] ?? "application/octet-stream";
    return new NextResponse(data, { headers: { "Content-Type": contentType } });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
