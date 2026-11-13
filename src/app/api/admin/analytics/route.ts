import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { getAnalyticsOverview } from "@/services/analytics-service";

export async function GET() {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const overview = await getAnalyticsOverview();
    return NextResponse.json(overview);
  } catch (error) {
    return handleApiError(error);
  }
}
