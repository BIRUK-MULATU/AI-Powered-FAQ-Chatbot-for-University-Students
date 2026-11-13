import { NextResponse } from "next/server";

import { requireRole, ForbiddenError } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { studentUpdateSchema } from "@/lib/validation/schemas";
import { setStudentActive, setUserRole } from "@/services/student-service";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const admin = await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const body = await request.json();
    const { isActive, role } = studentUpdateSchema.parse(body);

    if (role !== undefined) {
      // Only super admins can grant or revoke admin privileges.
      if (admin.role !== "SUPER_ADMIN") throw new ForbiddenError("Only a super admin can change roles");
      await setUserRole(id, role);
    }

    if (isActive !== undefined) {
      await setStudentActive(id, isActive);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
