import { expect, listTasks, seedTask, test } from "./fixtures";

test.use({ timezoneId: "Europe/Warsaw" });

test("a local deadline survives midnight, completion, reopening and reload", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Year end", due_date: "2026-12-31" });
  const initial = await listTasks(request);
  await page.setViewportSize({ width: 320, height: 760 });
  // Both instants fall on Dec 31 UTC, on opposite sides of midnight in Warsaw.
  await page.clock.setFixedTime(new Date("2026-12-31T22:59:00Z"));
  await page.goto("/");
  const row = page.getByRole("listitem").filter({ hasText: "Year end" });
  await expect(row.getByText("Today", { exact: true })).toBeVisible();
  await page.clock.setFixedTime(new Date("2026-12-31T23:01:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  const late = row.getByText("1 day late");
  await expect(late).toBeVisible();
  await expect(row.locator("time")).toHaveAttribute("datetime", "2026-12-31");
  expect(await listTasks(request)).toEqual(initial);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  const checkbox = row.getByRole("checkbox");
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(late).toHaveCount(0);
  await expect(row.getByText("Due 2026-12-31")).toBeVisible();
  await checkbox.click();
  await expect(late).toBeVisible();
  await page.reload();
  await expect(late).toBeVisible();
  await row.getByRole("button", { name: "Edit Year end" }).click();
  const form = page.getByRole("region", { name: "Edit task" });
  await form.getByLabel("Due date").fill("2027-01-02");
  await form.getByRole("button", { name: "Save task" }).click();
  await expect(row.getByText("Tomorrow")).toBeVisible();
  await expect(late).toHaveCount(0);
});
