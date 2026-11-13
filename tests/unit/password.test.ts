import { describe, expect, it } from "vitest";

import { hashPassword, verifyPassword } from "@/lib/security/password";

describe("password hashing", () => {
  it("round-trips a correct password", async () => {
    const hash = await hashPassword("Password123");
    await expect(verifyPassword("Password123", hash)).resolves.toBe(true);
  });

  it("rejects an incorrect password", async () => {
    const hash = await hashPassword("Password123");
    await expect(verifyPassword("WrongPassword1", hash)).resolves.toBe(false);
  });

  it("produces a different hash each time (random salt)", async () => {
    const [hashA, hashB] = await Promise.all([hashPassword("Password123"), hashPassword("Password123")]);
    expect(hashA).not.toBe(hashB);
  });
});
