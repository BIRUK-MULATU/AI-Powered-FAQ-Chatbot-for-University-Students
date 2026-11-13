import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { faqInputSchema, paginationSchema } from "@/lib/validation/schemas";
import { listPublishedFaqs, listAllFaqs, createFaq } from "@/services/faq-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const isAdminView = searchParams.get("all") === "true";

    if (isAdminView) {
      await requireRole("ADMIN", "SUPER_ADMIN");
      const { page, pageSize, search } = paginationSchema.parse(Object.fromEntries(searchParams));
      const result = await listAllFaqs({ page, pageSize, search });
      return NextResponse.json(result);
    }

    const categoryId = searchParams.get("categoryId") ?? undefined;
    const search = searchParams.get("search") ?? undefined;
    const faqs = await listPublishedFaqs({ categoryId, search });
    return NextResponse.json({ faqs });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const body = await request.json();
    const input = faqInputSchema.parse(body);
    const faq = await createFaq(input, user.id);
    return NextResponse.json({ faq }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
