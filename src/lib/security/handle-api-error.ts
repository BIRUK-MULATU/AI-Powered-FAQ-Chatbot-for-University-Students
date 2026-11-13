import { NextResponse } from "next/server";
import { ZodError } from "zod";

import { UnauthorizedError, ForbiddenError } from "@/lib/security/authz";
import { RateLimitError } from "@/lib/security/rate-limit";

/** Maps known error types to the right HTTP status without leaking internals for anything else. */
export function handleApiError(error: unknown) {
  if (error instanceof UnauthorizedError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ForbiddenError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof RateLimitError) {
    return NextResponse.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof ZodError) {
    return NextResponse.json({ error: "Invalid request", issues: error.issues }, { status: 400 });
  }

  console.error(error);
  return NextResponse.json({ error: "Something went wrong. Please try again." }, { status: 500 });
}
