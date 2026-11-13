import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { faqCategoryInputSchema } from "@/lib/validation/schemas";
import { listFaqCategories, createFaqCategory } from "@/services/faq-service";

export async function GET() {
  try {
    const categories = await listFaqCategories();
    return NextResponse.json({ categories });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const body = await request.json();
    const input = faqCategoryInputSchema.parse(body);
    const category = await createFaqCategory(input);
    return NextResponse.json({ category }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
