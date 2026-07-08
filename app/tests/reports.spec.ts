import { test, expect } from "@playwright/test";

test("reports dashboard shows seeded student count", async ({ page }) => {
  await page.goto("/reports");
  await page.evaluate(() => {
    localStorage.setItem(
      "eduflow_students",
      JSON.stringify([
        {
          id: "s1",
          firstName: "Γιάννης",
          lastName: "Παπαδόπουλος",
          grade: "Α' Λυκείου",
        },
      ])
    );
    localStorage.setItem(
      "eduflow_teachers",
      JSON.stringify([
        {
          id: "t1",
          firstName: "Ελένη",
          lastName: "Δημητρίου",
          subjects: ["Μαθηματικά"],
        },
      ])
    );
  });
  await page.reload();

  await expect(page.getByRole("heading", { name: "Αναφορές" })).toBeVisible();
  await expect(page.getByText("Μαθητές").first()).toBeVisible();
  await page.getByRole("button", { name: /Μαθητές/ }).click();
  await expect(page.getByText("Παπαδόπουλος")).toBeVisible({ timeout: 10000 });
});
