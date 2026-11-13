import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { reprocessDocument } from "@/services/document-service";

export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const document = await reprocessDocument(id);
    return NextResponse.json({ document });
  } catch (error) {
    return handleApiError(error);
  }
}
