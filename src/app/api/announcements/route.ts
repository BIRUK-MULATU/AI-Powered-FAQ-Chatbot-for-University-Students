import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { announcementInputSchema, paginationSchema } from "@/lib/validation/schemas";
import { listPublishedAnnouncements, listAllAnnouncements, createAnnouncement } from "@/services/announcement-service";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    if (searchParams.get("all") === "true") {
      await requireRole("ADMIN", "SUPER_ADMIN");
      const { page, pageSize } = paginationSchema.parse(Object.fromEntries(searchParams));
      const result = await listAllAnnouncements({ page, pageSize });
      return NextResponse.json(result);
    }

    const announcements = await listPublishedAnnouncements();
    return NextResponse.json({ announcements });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireRole("ADMIN", "SUPER_ADMIN");
    const body = await request.json();
    const input = announcementInputSchema.parse(body);
    const announcement = await createAnnouncement(input, user.id);
    return NextResponse.json({ announcement }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
