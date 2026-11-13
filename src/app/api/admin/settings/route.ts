import { NextResponse } from "next/server";

import { requireRole } from "@/lib/security/authz";
import { handleApiError } from "@/lib/security/handle-api-error";
import { chatbotConfigurationSchema } from "@/lib/validation/schemas";
import { getChatbotConfig, updateChatbotConfig } from "@/services/settings-service";

export async function GET() {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const config = await getChatbotConfig();
    return NextResponse.json({ config });
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    await requireRole("ADMIN", "SUPER_ADMIN");
    const body = await request.json();
    const input = chatbotConfigurationSchema.parse(body);
    const config = await updateChatbotConfig(input);
    return NextResponse.json({ config });
  } catch (error) {
    return handleApiError(error);
  }
}
