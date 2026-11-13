import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { paginationSchema } from "@/lib/validation/schemas";
import { listStudents } from "@/services/student-service";

export async function GET(request: Request) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { searchParams } = new URL(request.url);
    const { page, pageSize, search } = paginationSchema.parse(Object.fromEntries(searchParams));
    const result = await listStudents({ page, pageSize, search });
    return NextResponse.json(result);
  } catch (error) {
    return handleApiError(error);
  }
}
