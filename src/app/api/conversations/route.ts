import { NextResponse } from "next/server";

import { requireUser } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { listConversations } from "@/services/chat-service";

export async function GET() {
  try {
    const user = await requireUser();
    const conversations = await listConversations(user.id);
    return NextResponse.json({ conversations });
  } catch (error) {
    return handleApiError(error);
  }
}
