import { test, expect } from "@playwright/test";

const seedData = {
  students: [
    {
      id: "stu_e2e_1",
      firstName: "Γιάννης",
      lastName: "Παπαδόπουλος",
      parentFirstName: "Αννα",
      parentLastName: "Παπαδόπουλος",
      parentPhone: "6911111111",
      grade: "Α Λυκείου",
      availability: [{ day: "Δευτέρα", start: "14", end: "22" }],
      enrollments: [{ id: "enr_1", lessonName: "Μαθηματικά", className: "Α1", sectionId: "sec_1" }],
    },
  ],
  teachers: [
    {
      id: "tch_e2e_1",
      firstName: "Ελένη",
      lastName: "Δημητρίου",
      phone: "2109999999",
      email: "eleni@test.gr",
      subjects: ["Μαθηματικά"],
      availability: [{ day: "Δευτέρα", start: "14", end: "22" }],
    },
  ],
  classes: [
    { id: "sec_1", name: "Α1", grade: "Α Λυκείου", subject: "Μαθηματικά", maxStudents: 6 },
  ],
  lessons: [
    { id: "les_1", name: "Μαθηματικά", grade: "Α Λυκείου", weeklyHours: 2, minGapDays: 1 },
  ],
  rooms: [{ id: "room_1", name: "Αίθουσα 1" }],
};

function seedLocalStorage(page: import("@playwright/test").Page) {
  return page.evaluate((data) => {
    localStorage.setItem("eduflow_students", JSON.stringify(data.students));
    localStorage.setItem("eduflow_teachers", JSON.stringify(data.teachers));
    localStorage.setItem("eduflow_classes", JSON.stringify(data.classes));
    localStorage.setItem("eduflow_lessons", JSON.stringify(data.lessons));
    localStorage.setItem("eduflow_courses", JSON.stringify(data.lessons));
    localStorage.setItem("eduflow_rooms", JSON.stringify(data.rooms));
    localStorage.setItem("eduflow_schedule", "[]");
  }, seedData);
}

test.describe("AI Scheduler", () => {
  test("auto-generate creates a schedule", async ({ page }) => {
    page.on("dialog", (dialog) => dialog.accept());

    await page.goto("/schedule");
    await seedLocalStorage(page);
    await page.reload();

    await expect(page.getByRole("button", { name: /Αυτόματη Δημιουργία/ })).toBeVisible();
    await page.getByRole("button", { name: /Αυτόματη Δημιουργία/ }).click();

    await page.waitForFunction(() => {
      const schedule = JSON.parse(localStorage.getItem("eduflow_schedule") || "[]");
      return Array.isArray(schedule) && schedule.length > 0;
    }, { timeout: 20000 });

    const schedule = await page.evaluate(() =>
      JSON.parse(localStorage.getItem("eduflow_schedule") || "[]")
    );
    expect(schedule.length).toBeGreaterThan(0);
  });
});
