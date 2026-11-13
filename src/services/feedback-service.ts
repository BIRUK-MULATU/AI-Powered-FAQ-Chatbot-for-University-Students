import "server-only";

import { prisma } from "@/lib/database/client";

export function createFeedback(userId: string, messageId: string, rating: "UP" | "DOWN", comment?: string) {
  return prisma.feedback.upsert({
    where: { userId_messageId: { userId, messageId } },
    update: { rating, comment },
    create: { userId, messageId, rating, comment },
  });
}

export function listFeedback(params: { page: number; pageSize: number; rating?: "UP" | "DOWN" }) {
  const where = params.rating ? { rating: params.rating } : {};
  return Promise.all([
    prisma.feedback.findMany({
      where,
      include: {
        user: { select: { name: true, email: true } },
        message: { select: { content: true, conversationId: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.feedback.count({ where }),
  ]).then(([items, total]) => ({ items, total, page: params.page, pageSize: params.pageSize }));
}

export async function feedbackSummary() {
  const [up, down] = await Promise.all([
    prisma.feedback.count({ where: { rating: "UP" } }),
    prisma.feedback.count({ where: { rating: "DOWN" } }),
  ]);
  return { up, down, total: up + down };
}
