import { NextResponse } from "next/server";

import { prisma } from "@/lib/database/client";
import { registerSchema } from "@/lib/validation/schemas";
import { hashPassword } from "@/lib/security/password";
import { checkRateLimit } from "@/lib/security/rate-limit";
import { handleApiError } from "@/lib/security/handle-api-error";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "unknown";
    checkRateLimit(`register:${ip}`, 10, 15 * 60 * 1000);

    const body = await request.json();
    const { name, email, password } = registerSchema.parse(body);

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json({ error: "An account with this email already exists." }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await prisma.user.create({
      data: { name, email, passwordHash, role: "STUDENT" },
      select: { id: true, name: true, email: true },
    });

    await prisma.activityLog.create({
      data: { userId: user.id, action: "user.register", metadata: { email } },
    });

    return NextResponse.json({ user }, { status: 201 });
  } catch (error) {
    return handleApiError(error);
  }
}
