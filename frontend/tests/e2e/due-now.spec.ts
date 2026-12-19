import { expect, listTasks, seedTask, test } from "./fixtures";
test.use({ timezoneId: "America/Los_Angeles" });

test("Due Now follows the local date, respects edits and restores the previous view", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Late", due_date: "2026-12-30" });
  await seedTask(request, { title: "Tomorrow", due_date: "2027-01-01" });
  await seedTask(request, {
    title: "Closed",
    status: "done",
    due_date: "2026-12-31",
  });
  await seedTask(request, { title: "Undated" });
  const initial = await listTasks(request);
  await page.setViewportSize({ width: 320, height: 760 });
  await page.clock.setFixedTime(new Date("2027-01-01T07:59:00Z"));
  await page.goto("/");
  const toggle = page.getByRole("button", { name: "Due Now", exact: true });
  await expect(toggle).toBeEnabled();
  await page.getByRole("button", { name: "Menu", exact: true }).click();
  await page.getByRole("button", { name: "Upcoming 1" }).click();
  await page.keyboard.press("f");
  await expect(toggle).toBeFocused();
  const titles = page.getByRole("listitem").getByRole("heading");
  await expect(titles).toHaveText(["Late"]);
  await page.clock.setFixedTime(new Date("2027-01-01T08:01:00Z"));
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await page
    .getByRole("combobox", { name: "Sort tasks" })
    .selectOption("earliest");
  await expect(titles).toHaveText(["Late", "Tomorrow"]);
  expect(await listTasks(request)).toEqual(initial);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await page.getByRole("button", { name: "Edit Tomorrow" }).click();
  const form = page.getByRole("region", { name: "Edit task" });
  await form.getByLabel("Due date").fill("2027-01-02");
  await form.getByRole("button", { name: "Save task" }).click();
  await expect(titles).toHaveText(["Late"]);
  await page.getByRole("checkbox", { name: "Complete Late" }).click();
  await expect(page.getByText("Nothing due right now")).toBeVisible();
  await page.getByRole("button", { name: "Back to Upcoming" }).click();
  await expect(titles).toHaveText(["Tomorrow"]);
  await expect(toggle).toHaveAttribute("aria-pressed", "false");
});
