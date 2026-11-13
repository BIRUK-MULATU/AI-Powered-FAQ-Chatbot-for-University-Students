import { test, expect } from "@playwright/test";

// Requires a connected database (DATABASE_URL/DIRECT_URL) seeded via
// `npm run db:seed`, and OPENAI_API_KEY set for the chat step. See
// DEVELOPMENT_PROGRESS.md.

test("a student can register, log in, and reach the dashboard", async ({ page }) => {
  const email = `student-${Date.now()}@example.com`;

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Test Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("Password123");
  await page.getByRole("button", { name: /create account/i }).click();

  await expect(page).toHaveURL(/\/dashboard/);
  await expect(page.getByRole("heading", { name: /welcome back/i })).toBeVisible();
});

test("a logged-in student can browse FAQs", async ({ page }) => {
  const email = `student-${Date.now()}@example.com`;

  await page.goto("/register");
  await page.getByLabel("Full name").fill("Test Student");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("Password123");
  await page.getByRole("button", { name: /create account/i }).click();
  await expect(page).toHaveURL(/\/dashboard/);

  await page.goto("/faqs");
  await expect(page.getByRole("heading", { name: /frequently asked questions/i })).toBeVisible();
});
