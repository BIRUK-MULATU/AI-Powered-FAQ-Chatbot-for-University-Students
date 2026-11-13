import "server-only";

import { Prisma } from "@prisma/client";

import { prisma } from "@/lib/database/client";

export async function getAnalyticsOverview() {
  const [
    totalStudents,
    totalConversations,
    totalQuestions,
    totalDocuments,
    totalIndexedDocuments,
    feedbackUp,
    feedbackDown,
    activeStudents7d,
  ] = await Promise.all([
    prisma.user.count({ where: { role: "STUDENT" } }),
    prisma.conversation.count(),
    prisma.message.count({ where: { role: "USER" } }),
    prisma.document.count(),
    prisma.document.count({ where: { status: "INDEXED" } }),
    prisma.feedback.count({ where: { rating: "UP" } }),
    prisma.feedback.count({ where: { rating: "DOWN" } }),
    prisma.conversation.findMany({
      where: { updatedAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) } },
      distinct: ["userId"],
      select: { userId: true },
    }),
  ]);

  // Ungrounded assistant replies (no retrieved sources) are a proxy for
  // knowledge-base gaps — we don't have a separate "unanswered" flag.
  const ungroundedReplies = await prisma.message.count({
    where: { role: "ASSISTANT", citations: { equals: Prisma.DbNull } },
  });

  const mostCommonQuestionsRaw = await prisma.$queryRaw<{ content: string; count: bigint }[]>`
    SELECT lower(trim(content)) AS content, count(*) AS count
    FROM "Message"
    WHERE role = 'USER'
    GROUP BY lower(trim(content))
    ORDER BY count(*) DESC
    LIMIT 10
  `;

  const popularCategories = await prisma.faqCategory.findMany({
    select: { id: true, name: true, _count: { select: { faqs: true } } },
    orderBy: { faqs: { _count: "desc" } },
    take: 5,
  });

  return {
    totalStudents,
    totalConversations,
    totalQuestions,
    totalDocuments,
    totalIndexedDocuments,
    feedback: { up: feedbackUp, down: feedbackDown },
    activeStudents7d: activeStudents7d.length,
    ungroundedReplies,
    mostCommonQuestions: mostCommonQuestionsRaw.map((row) => ({
      content: row.content,
      count: Number(row.count),
    })),
    popularCategories: popularCategories.map((c) => ({ id: c.id, name: c.name, faqCount: c._count.faqs })),
  };
}
