import { test, expect, listTasks, seedTask } from "./fixtures";
test.use({ timezoneId: "America/Los_Angeles" });
test("creates, completes and moves a task at 320px while UTC is already tomorrow", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2027-01-01T07:55:00Z"));
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Menu").click();
  await button("Today 0").click();
  await button("Add task for today").click();
  await expect(page.getByLabel("Title", { exact: true })).toBeFocused();
  await expect(page.getByLabel("Due date", { exact: true })).toHaveValue(
    "2026-12-31",
  );
  await page.getByLabel("Title", { exact: true }).fill("Final review");
  await button("Save task").click();
  await expect(page.getByText("0 of 1 completed")).toBeVisible();
  await page.getByRole("checkbox", { name: "Complete Final review" }).click();
  await expect(page.getByText("1 of 1 completed")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await button("To do 0").click();
  await button("Clear filters").click();
  await button("Edit Final review").click();
  await page.getByLabel("Due date", { exact: true }).fill("2027-01-01");
  await button("Save task").click();
  await expect(page.getByText("Nothing scheduled for today")).toBeVisible();
  expect(await listTasks(request)).toMatchObject([
    { title: "Final review", due_date: "2027-01-01", status: "done" },
  ]);
  await page.reload();
  await button("Menu").click();
  await expect(button("Today 0")).toBeVisible();
  await button("Completed 1").click();
  await expect(
    page.getByRole("checkbox", { name: "Complete Final review" }),
  ).toBeChecked();
});
test("changes rows automatically at local midnight without a reload", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Before", due_date: "2026-12-31" });
  await seedTask(request, {
    title: "After",
    due_date: "2027-01-01",
    status: "done",
  });
  await page.clock.install({ time: new Date("2027-01-01T07:58:00Z") });
  await page.clock.pauseAt(new Date("2027-01-01T07:59:55Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "Today 1" }).click();
  await expect(page.getByRole("heading", { name: "Before" })).toBeVisible();
  await page.clock.fastForward(5100);
  await expect(page.getByRole("heading", { name: "After" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Before" })).toHaveCount(0);
  await expect(page.getByText("1 of 1 completed")).toBeVisible();
  await expect(page.getByRole("button", { name: "Overdue 1" })).toBeVisible();
});

test.describe("Warsaw daylight saving time", () => {
  test.use({ timezoneId: "Europe/Warsaw" });
  for (const [start, day, next, hours] of [
    ["2027-03-27T23:00:00Z", "2027-03-28", "2027-03-29", 23],
    ["2027-10-30T22:00:00Z", "2027-10-31", "2027-11-01", 25],
  ] as const) {
    test(`rolls over after a ${hours}-hour day`, async ({ page, request }) => {
      const midnight = new Date(start);
      await seedTask(request, { title: "Shift", due_date: day });
      await page.clock.install({ time: new Date(midnight.getTime() - 60_000) });
      await page.clock.pauseAt(midnight);
      await page.goto("/");
      await page.getByRole("button", { name: "Today 1" }).click();
      const date = page
        .getByRole("region", { name: "Daily progress" })
        .locator("time");
      await expect(date).toHaveAttribute("datetime", day);
      await page.clock.fastForward(hours * 3_600_000 - 1000);
      await expect(date).toHaveAttribute("datetime", day);
      await page.clock.fastForward(1000);
      await expect(date).toHaveAttribute("datetime", next);
      await expect(page.getByText("Nothing scheduled for today")).toBeVisible();
    });
  }
});
