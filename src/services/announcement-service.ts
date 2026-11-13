import "server-only";

import type { z } from "zod";

import { prisma } from "@/lib/database/client";
import type { announcementInputSchema } from "@/lib/validation/schemas";

type AnnouncementInput = z.infer<typeof announcementInputSchema>;

export function listPublishedAnnouncements() {
  return prisma.announcement.findMany({
    where: {
      status: "PUBLISHED",
      OR: [{ publishAt: null }, { publishAt: { lte: new Date() } }],
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export function listAllAnnouncements(params: { page: number; pageSize: number }) {
  return Promise.all([
    prisma.announcement.findMany({
      include: { createdBy: { select: { name: true } } },
      orderBy: { updatedAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.announcement.count(),
  ]).then(([items, total]) => ({ items, total, page: params.page, pageSize: params.pageSize }));
}

export function createAnnouncement(input: AnnouncementInput, createdById: string) {
  return prisma.announcement.create({ data: { ...input, createdById } });
}

export function updateAnnouncement(id: string, input: Partial<AnnouncementInput>) {
  return prisma.announcement.update({ where: { id }, data: input });
}

export function deleteAnnouncement(id: string) {
  return prisma.announcement.delete({ where: { id } });
}
