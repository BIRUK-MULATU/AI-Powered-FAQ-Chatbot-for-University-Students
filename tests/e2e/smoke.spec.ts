import { test, expect } from "@playwright/test";

test("landing page renders the hero and call-to-action", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /answers your students actually trust/i })).toBeVisible();
  await expect(page.getByRole("link", { name: /get started/i }).first()).toBeVisible();
});

test("login page renders the credentials form", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
});

test("visiting a protected student route while signed out redirects to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});

test("visiting a protected admin route while signed out redirects to login", async ({ page }) => {
  await page.goto("/admin/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
