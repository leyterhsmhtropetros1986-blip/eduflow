import { test, expect } from "@playwright/test";

test.describe("Auth pages", () => {
  test("login page renders", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: "EduFlow" })).toBeVisible();
    await expect(page.getByPlaceholder("το-email-σου@frontistirio.gr")).toBeVisible();
    await expect(page.getByRole("button", { name: "Σύνδεση" })).toBeVisible();
  });

  test("signup page renders", async ({ page }) => {
    await page.goto("/signup");
    await expect(page.getByRole("heading", { name: "Νέο Φροντιστήριο" })).toBeVisible();
    await expect(page.getByRole("button", { name: /Δημιουργία λογαριασμού|Αναμονή ρύθμισης Supabase/ })).toBeVisible();
  });
});
