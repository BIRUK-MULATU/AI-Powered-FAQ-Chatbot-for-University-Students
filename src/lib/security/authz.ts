import "server-only";

import { auth } from "@/auth";

type AppRole = "STUDENT" | "ADMIN" | "SUPER_ADMIN";

export class UnauthorizedError extends Error {
  status = 401;
  constructor(message = "Authentication required") {
    super(message);
  }
}

export class ForbiddenError extends Error {
  status = 403;
  constructor(message = "You do not have permission to perform this action") {
    super(message);
  }
}

/**
 * Server-side session + role check. Never trust the client for authorization —
 * every mutating API route and server action calls this directly, independent
 * of the `proxy.ts` route-level redirect.
 */
export async function requireUser() {
  const session = await auth();
  if (!session?.user) throw new UnauthorizedError();
  return session.user;
}

export async function requireRole(...roles: AppRole[]) {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new ForbiddenError();
  return user;
}

export function isAdmin(role: AppRole) {
  return role === "ADMIN" || role === "SUPER_ADMIN";
}
