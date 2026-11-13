import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address"),
});

export const resetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .max(72)
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number"),
});

export const chatRequestSchema = z.object({
  conversationId: z.string().cuid().optional(),
  message: z.string().trim().min(1, "Message cannot be empty").max(4000),
});

export const faqInputSchema = z.object({
  question: z.string().trim().min(3).max(500),
  answer: z.string().trim().min(3).max(10000),
  categoryId: z.string().cuid(),
  keywords: z.array(z.string().trim().min(1).max(50)).max(20).default([]),
  language: z.enum(["EN", "AM"]).default("EN"),
  status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  universityId: z.string().cuid().optional().nullable(),
});

export const faqCategoryInputSchema = z.object({
  name: z.string().trim().min(2).max(100),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9-]+$/, "Slug may only contain lowercase letters, numbers and hyphens"),
  order: z.number().int().min(0).default(0),
});

export const announcementInputSchema = z.object({
  title: z.string().trim().min(3).max(200),
  body: z.string().trim().min(3).max(10000),
  status: z.enum(["DRAFT", "SCHEDULED", "PUBLISHED", "ARCHIVED"]).default("DRAFT"),
  publishAt: z.coerce.date().optional().nullable(),
  universityId: z.string().cuid().optional().nullable(),
});

export const feedbackInputSchema = z.object({
  messageId: z.string().cuid(),
  rating: z.enum(["UP", "DOWN"]),
  comment: z.string().trim().max(1000).optional(),
});

export const documentUploadMetaSchema = z.object({
  title: z.string().trim().min(2).max(200),
  universityId: z.string().cuid().optional().nullable(),
  departmentId: z.string().cuid().optional().nullable(),
});

export const chatbotConfigurationSchema = z.object({
  welcomeMessage: z.string().trim().min(1).max(500),
  supportedLanguages: z.array(z.enum(["EN", "AM"])).min(1),
  aiUsageLimitPerDay: z.number().int().min(1).max(10000),
  retrievalTopK: z.number().int().min(1).max(20),
  retrievalMinScore: z.number().min(0).max(1),
  modelName: z.string().trim().min(1).max(100),
  contactEmail: z.string().trim().toLowerCase().email().optional().nullable(),
});

export const studentUpdateSchema = z.object({
  isActive: z.boolean().optional(),
  role: z.enum(["STUDENT", "ADMIN", "SUPER_ADMIN"]).optional(),
});

export const profileUpdateSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  studentId: z.string().trim().max(50).optional().nullable(),
  program: z.string().trim().max(100).optional().nullable(),
  yearLevel: z.coerce.number().int().min(1).max(10).optional().nullable(),
  phone: z.string().trim().max(30).optional().nullable(),
  bio: z.string().trim().max(500).optional().nullable(),
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(200).optional(),
});
