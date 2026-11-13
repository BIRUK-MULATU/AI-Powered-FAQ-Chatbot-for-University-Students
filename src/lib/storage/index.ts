import "server-only";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile, unlink, readFile } from "node:fs/promises";
import path from "node:path";

const LOCAL_UPLOAD_DIR = path.join(process.cwd(), "uploads");
const LOCAL_URL_PREFIX = "/api/documents/local/";

function usingBlob() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN);
}

/**
 * Persists an uploaded document and returns its public(ish) URL. Uses Vercel
 * Blob when configured (`BLOB_READ_WRITE_TOKEN` set — required in
 * production). Falls back to a local `uploads/` directory for development
 * only; do not rely on this in production since it does not survive
 * redeploys on serverless platforms. The returned `url` is stored verbatim
 * as `Document.fileUrl` and is what `deleteFile`/`readStoredFile` take back.
 */
export async function storeFile(fileName: string, data: Buffer, contentType: string): Promise<{ url: string }> {
  const key = `${randomUUID()}-${fileName}`;

  if (usingBlob()) {
    const { put } = await import("@vercel/blob");
    const blob = await put(key, data, { access: "public", contentType });
    return { url: blob.url };
  }

  await mkdir(LOCAL_UPLOAD_DIR, { recursive: true });
  await writeFile(path.join(LOCAL_UPLOAD_DIR, key), data);
  return { url: `${LOCAL_URL_PREFIX}${key}` };
}

export async function readStoredFile(url: string): Promise<Buffer> {
  if (url.startsWith(LOCAL_URL_PREFIX)) {
    const key = url.slice(LOCAL_URL_PREFIX.length);
    return readFile(path.join(LOCAL_UPLOAD_DIR, key));
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not read stored file: ${response.status}`);
  return Buffer.from(await response.arrayBuffer());
}

export async function deleteFile(url: string): Promise<void> {
  if (url.startsWith(LOCAL_URL_PREFIX)) {
    const key = url.slice(LOCAL_URL_PREFIX.length);
    await unlink(path.join(LOCAL_UPLOAD_DIR, key)).catch(() => undefined);
    return;
  }

  const { del } = await import("@vercel/blob");
  await del(url);
}

export function localUploadDir() {
  return LOCAL_UPLOAD_DIR;
}
