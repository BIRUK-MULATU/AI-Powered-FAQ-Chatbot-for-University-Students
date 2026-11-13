import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { documentUploadMetaSchema, paginationSchema } from "@/lib/validation/schemas";
import { createDocument, listDocuments, resolveFileType } from "@/services/document-service";

const MAX_FILE_SIZE = 20 * 1024 * 1024; // 20MB

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { searchParams } = new URL(request.url);
    const { page, pageSize, search } = paginationSchema.parse(Object.fromEntries(searchParams));
    const result = await listDocuments({ page, pageSize, search });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");

    const formData = await request.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "A file is required" }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File exceeds the 20MB upload limit" }, { status: 400 });
    }
    if (!resolveFileType(file.name)) {
      return NextResponse.json({ error: "Only PDF, DOCX and TXT files are supported" }, { status: 400 });
    }

    const titleField = formData.get("title");
    const title = typeof titleField === "string" && titleField.trim().length > 0 ? titleField : file.name;

    const meta = documentUploadMetaSchema.parse({
      title,
      universityId: formData.get("universityId") || null,
      departmentId: formData.get("departmentId") || null,
    });

    const buffer = Buffer.from(await file.arrayBuffer());

    const document = await createDocument({
      title: meta.title,
      fileName: file.name,
      data: buffer,
      contentType: file.type || "application/octet-stream",
      universityId: meta.universityId,
      departmentId: meta.departmentId,
      uploadedById: user.id,
    });

    return NextResponse.json({ document }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
