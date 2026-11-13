import "server-only";

import { prisma } from "@/lib/database/client";
import type { RetrievedChunk } from "@/lib/vector-search";

export async function getChatbotConfig() {
  const existing = await prisma.chatbotConfiguration.findFirst();
  if (existing) return existing;
  return prisma.chatbotConfiguration.create({ data: {} });
}

export async function getOrCreateConversation(userId: string, conversationId: string | undefined, firstMessage: string) {
  if (conversationId) {
    const conversation = await prisma.conversation.findFirst({ where: { id: conversationId, userId } });
    if (conversation) return conversation;
  }

  const title = firstMessage.length > 60 ? `${firstMessage.slice(0, 57)}...` : firstMessage;
  return prisma.conversation.create({ data: { userId, title } });
}

export function saveUserMessage(conversationId: string, content: string) {
  return prisma.message.create({ data: { conversationId, role: "USER", content } });
}

export function saveAssistantMessage(conversationId: string, content: string, citations: RetrievedChunk[]) {
  return prisma.message.create({
    data: {
      conversationId,
      role: "ASSISTANT",
      content,
      citations: citations.length > 0 ? citations : undefined,
    },
  });
}

export function touchConversation(conversationId: string) {
  return prisma.conversation.update({ where: { id: conversationId }, data: { updatedAt: new Date() } });
}

export function logAiUsage(params: {
  userId: string;
  conversationId: string;
  promptTokens: number;
  completionTokens: number;
  model: string;
}) {
  return prisma.aiUsageLog.create({
    data: {
      userId: params.userId,
      conversationId: params.conversationId,
      promptTokens: params.promptTokens,
      completionTokens: params.completionTokens,
      totalTokens: params.promptTokens + params.completionTokens,
      model: params.model,
    },
  });
}

export async function countTodayAiUsage(userId: string) {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);
  return prisma.aiUsageLog.count({ where: { userId, createdAt: { gte: startOfDay } } });
}

export function listConversations(userId: string) {
  return prisma.conversation.findMany({
    where: { userId },
    orderBy: { updatedAt: "desc" },
    select: { id: true, title: true, createdAt: true, updatedAt: true },
  });
}

export function getConversation(userId: string, conversationId: string) {
  return prisma.conversation.findFirst({
    where: { id: conversationId, userId },
    include: { messages: { orderBy: { createdAt: "asc" } } },
  });
}

export async function deleteConversation(userId: string, conversationId: string) {
  const conversation = await prisma.conversation.findFirst({ where: { id: conversationId, userId } });
  if (!conversation) return false;
  await prisma.conversation.delete({ where: { id: conversationId } });
  return true;
}
