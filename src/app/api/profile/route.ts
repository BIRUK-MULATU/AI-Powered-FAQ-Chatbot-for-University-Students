import { NextResponse } from "next/server";

import { requireUser } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { profileUpdateSchema } from "@/lib/validation/schemas";
import { prisma } from "@/lib/database/client";

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    const body = await request.json();
    const { name, ...profileFields } = profileUpdateSchema.parse(body);

    await prisma.$transaction([
      ...(name ? [prisma.user.update({ where: { id: user.id }, data: { name } })] : []),
      prisma.studentProfile.upsert({
        where: { userId: user.id },
        update: profileFields,
        create: { userId: user.id, ...profileFields },
      }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    return handleApiError(error);
  }
}
