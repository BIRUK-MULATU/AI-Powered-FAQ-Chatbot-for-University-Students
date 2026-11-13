import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { faqCategoryInputSchema } from "@/lib/validation/schemas";
import { updateFaqCategory, deleteFaqCategory } from "@/services/faq-service";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const body = await request.json();
    const input = faqCategoryInputSchema.partial().parse(body);
    const category = await updateFaqCategory(id, input);
    return NextResponse.json({ category });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    await deleteFaqCategory(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
