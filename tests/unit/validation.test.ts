import { describe, expect, it } from "vitest";

import { registerSchema, loginSchema, chatRequestSchema, faqInputSchema } from "@/lib/validation/schemas";

describe("registerSchema", () => {
  it("accepts a valid registration", () => {
    const result = registerSchema.safeParse({
      name: "Hana Student",
      email: "Hana@Example.com",
      password: "Password123",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.email).toBe("hana@example.com"); // normalized to lowercase
    }
  });

  it("rejects a password without a number", () => {
    const result = registerSchema.safeParse({
      name: "Hana Student",
      email: "hana@example.com",
      password: "Passwordabc",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a password without an uppercase letter", () => {
    const result = registerSchema.safeParse({
      name: "Hana Student",
      email: "hana@example.com",
      password: "password123",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an invalid email", () => {
    const result = registerSchema.safeParse({
      name: "Hana Student",
      email: "not-an-email",
      password: "Password123",
    });
    expect(result.success).toBe(false);
  });
});

describe("loginSchema", () => {
  it("requires a non-empty password", () => {
    const result = loginSchema.safeParse({ email: "hana@example.com", password: "" });
    expect(result.success).toBe(false);
  });
});

describe("chatRequestSchema", () => {
  it("rejects an empty message", () => {
    const result = chatRequestSchema.safeParse({ message: "" });
    expect(result.success).toBe(false);
  });

  it("rejects a message over the length limit", () => {
    const result = chatRequestSchema.safeParse({ message: "a".repeat(5000) });
    expect(result.success).toBe(false);
  });

  it("accepts a valid chat message without a conversationId", () => {
    const result = chatRequestSchema.safeParse({ message: "When is the tuition deadline?" });
    expect(result.success).toBe(true);
  });
});

describe("faqInputSchema", () => {
  it("defaults status to DRAFT and language to EN", () => {
    const result = faqInputSchema.safeParse({
      question: "What is the deadline?",
      answer: "The deadline is the 15th.",
      categoryId: "clabc0000000000000000000",
    });
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.status).toBe("DRAFT");
      expect(result.data.language).toBe("EN");
    }
  });
});
