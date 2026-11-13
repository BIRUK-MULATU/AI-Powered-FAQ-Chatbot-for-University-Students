import { NextResponse } from "next/server";

import { requireUser, requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { feedbackInputSchema, paginationSchema } from "@/lib/validation/schemas";
import { createFeedback, listFeedback } from "@/services/feedback-service";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const { messageId, rating, comment } = feedbackInputSchema.parse(body);
    const feedback = await createFeedback(user.id, messageId, rating, comment);
    return NextResponse.json({ feedback }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { searchParams } = new URL(request.url);
    const { page, pageSize } = paginationSchema.parse(Object.fromEntries(searchParams));
    const result = await listFeedback({ page, pageSize });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
