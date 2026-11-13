import { NextResponse } from "next/server";

import { prisma } from "@/lib/database/client";
import { resetPasswordSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/security/password";
import { handleApiError } from "@/lib/security/handle-api-error";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { token, password } = resetPasswordSchema.parse(body);

    const resetToken = await prisma.passwordResetToken.findUnique({ where: { token } });
    if (!resetToken || resetToken.expiresAt < new Date()) {
      return NextResponse.json({ error: "This reset link is invalid or has expired." }, { status: 400 });
    }

    const passwordHash = await hashPassword(password);
    await prisma.$transaction([
      prisma.user.update({ where: { id: resetToken.userId }, data: { passwordHash } }),
      prisma.passwordResetToken.delete({ where: { token } }),
    ]);

    return NextResponse.json({ message: "Your password has been reset. You can now log in." });
  } catch (error) {
    return handleApiError(error);
  }
}
