import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { announcementInputSchema } from "@/lib/validation/schemas";
import { updateAnnouncement, deleteAnnouncement } from "@/services/announcement-service";

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    const body = await request.json();
    const input = announcementInputSchema.partial().parse(body);
    const announcement = await updateAnnouncement(id, input);
    return NextResponse.json({ announcement });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const { id } = await params;
    await deleteAnnouncement(id);
    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
