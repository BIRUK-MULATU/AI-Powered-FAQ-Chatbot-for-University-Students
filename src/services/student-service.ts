import "server-only";

import { prisma } from "@/lib/database/client";

export function listStudents(params: { page: number; pageSize: number; search?: string }) {
  const where = {
    role: "STUDENT" as const,
    ...(params.search
      ? {
          OR: [
            { name: { contains: params.search, mode: "insensitive" as const } },
            { email: { contains: params.search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  return Promise.all([
    prisma.user.findMany({
      where,
      select: {
        id: true,
        name: true,
        email: true,
        isActive: true,
        createdAt: true,
        studentProfile: { select: { studentId: true, program: true, yearLevel: true } },
      },
      orderBy: { createdAt: "desc" },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.user.count({ where }),
  ]).then(([items, total]) => ({ items, total, page: params.page, pageSize: params.pageSize }));
}

export function setStudentActive(userId: string, isActive: boolean) {
  return prisma.user.update({ where: { id: userId }, data: { isActive } });
}

export function setUserRole(userId: string, role: "STUDENT" | "ADMIN" | "SUPER_ADMIN") {
  return prisma.user.update({ where: { id: userId }, data: { role } });
}
