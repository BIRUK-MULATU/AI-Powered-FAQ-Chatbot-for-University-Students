import "server-only";

import { prisma } from "@/lib/database/client";
import type { z } from "zod";
import type { faqInputSchema, faqCategoryInputSchema } from "@/lib/validation/schemas";

type FaqInput = z.infer<typeof faqInputSchema>;
type FaqCategoryInput = z.infer<typeof faqCategoryInputSchema>;

export function listPublishedFaqs(params: { categoryId?: string; search?: string }) {
  return prisma.faq.findMany({
    where: {
      status: "PUBLISHED",
      categoryId: params.categoryId,
      ...(params.search
        ? {
            OR: [
              { question: { contains: params.search, mode: "insensitive" as const } },
              { answer: { contains: params.search, mode: "insensitive" as const } },
              { keywords: { has: params.search.toLowerCase() } },
            ],
          }
        : {}),
    },
    include: { category: true },
    orderBy: { createdAt: "desc" },
  });
}

export function listAllFaqs(params: { page: number; pageSize: number; search?: string }) {
  const where = params.search
    ? { question: { contains: params.search, mode: "insensitive" as const } }
    : {};

  return Promise.all([
    prisma.faq.findMany({
      where,
      include: { category: true, createdBy: { select: { name: true } } },
      orderBy: { updatedAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.faq.count({ where }),
  ]).then(([items, total]) => ({ items, total, page: params.page, pageSize: params.pageSize }));
}

export function createFaq(input: FaqInput, createdById: string) {
  return prisma.faq.create({ data: { ...input, createdById } });
}

export function updateFaq(id: string, input: Partial<FaqInput>) {
  return prisma.faq.update({ where: { id }, data: input });
}

export function deleteFaq(id: string) {
  return prisma.faq.delete({ where: { id } });
}

export function listFaqCategories() {
  return prisma.faqCategory.findMany({ orderBy: { order: "asc" } });
}

export function createFaqCategory(input: FaqCategoryInput) {
  return prisma.faqCategory.create({ data: input });
}

export function updateFaqCategory(id: string, input: Partial<FaqCategoryInput>) {
  return prisma.faqCategory.update({ where: { id }, data: input });
}

export function deleteFaqCategory(id: string) {
  return prisma.faqCategory.delete({ where: { id } });
}
