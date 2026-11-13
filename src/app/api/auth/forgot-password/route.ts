import { randomUUID } from "node:crypto";

import { NextResponse } from "next/server";

import { prisma } from "@/lib/database/client";
import { forgotPasswordSchema } from "@/lib/validation/schemas";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { handleApiError } from "@/lib/security/handle-api-error";

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000; // 1 hour

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "unknown";
    checkRateLimit(`forgot-password:${ip}`, 5, 15 * 60 * 1000);

    const body = await request.json();
    const { email } = forgotPasswordSchema.parse(body);

    const user = await prisma.user.findUnique({ where: { email } });

    // Always respond the same way regardless of whether the account exists,
    // to avoid leaking which emails are registered.
    const genericResponse = {
      message: "If an account with that email exists, password reset instructions have been sent.",
    };

    if (!user) return NextResponse.json(genericResponse);

    const token = randomUUID();
    await prisma.passwordResetToken.create({
      data: { token, userId: user.id, expiresAt: new Date(Date.now() + RESET_TOKEN_TTL_MS) },
    });

    // No email provider is configured yet (see DEVELOPMENT_PROGRESS.md) — in
    // development only, return the reset link directly so the flow is
    // testable end-to-end without one.
    if (process.env.NODE_ENV !== "production") {
      return NextResponse.json({ ...genericResponse, devResetLink: `/reset-password?token=${token}` });
    }

    return NextResponse.json(genericResponse);
  } catch (error) {
    return handleApiError(error);
  }
}
