import "server-only";

import type { z } from "zod";

import { prisma } from "@/lib/database/client";
import { getChatbotConfig } from "@/services/chat-service";
import type { chatbotConfigurationSchema } from "@/lib/validation/schemas";

type ConfigInput = z.infer<typeof chatbotConfigurationSchema>;

export { getChatbotConfig };

export async function updateChatbotConfig(input: ConfigInput) {
  const existing = await getChatbotConfig();
  return prisma.chatbotConfiguration.update({ where: { id: existing.id }, data: input });
}
