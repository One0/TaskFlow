import { test, expect, seedTask, listTasks } from "./fixtures";
test.use({ timezoneId: "Europe/Warsaw" });
const first = "2027-01-01",
  second = "2027-01-02";
test("Week confirms internal drops and supports Escape, keyboard and persistent edits", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.setViewportSize({ width: 1500, height: 1000 });
  await seedTask(request, { title: "Write", due_date: first });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Upcoming 1").click();
  await button("Week").click();
  const move = button("Move Write");
  await move.evaluate((el) => el.scrollIntoView({ block: "center" }));
  await move.dragTo(page.getByRole("region", { name: second }), { steps: 12 });
  const custom = page.getByLabel("Custom date");
  await expect(custom).toHaveValue(second);
  expect((await listTasks(request))[0].due_date).toBe(first);
  await page.keyboard.press("Escape");
  await expect(move).toBeFocused();
  await page.keyboard.press("Enter");
  await custom.fill(second);
  await button("Apply date").click();
  await expect(
    page
      .getByRole("region", { name: second })
      .getByRole("button", { name: "Move Write" }),
  ).toBeVisible();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await button("Timeline").click();
  await expect(button("Add task for " + second)).toBeVisible();
  expect((await listTasks(request))[0].due_date).toBe(second);
});
test("Mobile capacity includes hidden work, previews later dates and restores persisted changes", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.setViewportSize({ width: 320, height: 740 });
  await seedTask(request, { title: "Write", due_date: first, priority: "low" });
  await seedTask(request, { title: "Keep", due_date: first, priority: "high" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await page.goto("/");
  await button("Menu").click();
  await button("Upcoming 2").click();
  await button("Week").click();
  await page.getByLabel("Search tasks").fill("Keep");
  await page.getByLabel("Daily task limit").selectOption("1");
  await expect(page.getByText(/Over limit: 2027-01-01/)).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await button("Review suggestions").click();
  const dialog = page.getByRole("dialog", { name: "Balance your week" });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await expect(page.getByLabel("Destination for Write")).toHaveValue(
    "2027-01-04",
  );
  await page.keyboard.press("Escape");
  await expect(button("Review suggestions")).toBeFocused();
  await button("Review suggestions").click();
  await button("Apply 1 change").click();
  await expect(page.getByText("Plan · 1 of 1 updated")).toBeFocused();
  const dates = async () =>
    Object.fromEntries(
      (await listTasks(request)).map((t) => [t.title, t.due_date]),
    );
  expect(await dates()).toEqual({ Write: "2027-01-04", Keep: first });
  page.once("dialog", (d) => d.accept());
  await button("Undo plan").click();
  await expect(page.getByText("Undo · 1 of 1 restored")).toBeVisible();
  expect(await dates()).toEqual({ Write: first, Keep: first });
});
test("keyboard jumps keep calendar dates across the Warsaw spring clock change", async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date("2027-03-26T12:00:00Z"));
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Upcoming 0").click();
  await button("0 Sun 28 · Open 2027-03-28 · Limit 4").press("Enter");
  await expect(page.getByRole("region", { name: "2027-03-28" })).toBeFocused();
  await button("Next week").press("Enter");
  await expect(button("Add task for 2027-04-03")).toBeVisible();
  await button("Previous week").press("Enter");
  await button("Add task for 2027-03-28").press("Enter");
  await expect(page.getByLabel("Due date", { exact: true })).toHaveValue(
    "2027-03-28",
  );
});

test("Smart balance previews seven days and preserves edits without writing on cancel", async ({ page, request }) => {
  await page.clock.setFixedTime(new Date("2026-12-20T12:00:00Z"));
  await page.setViewportSize({ width: 1440, height: 900 });
  const counts = [3, 6, 2, 4, 1, 0, 3];
  for (const [i, count] of counts.entries()) {
    for (let j = 0; j < count; j++) {
      await seedTask(request, {
        title: i === 1 && j < 2 ? ["Polish empty states", "Test keyboard shortcuts"][j] : "Work " + i + "-" + j,
        priority: j < 2 ? "low" : "high",
        due_date: "2026-12-" + (21 + i),
      });
    }
  }
  const before = await listTasks(request);
  await page.goto("/");
  await page.getByRole("button", { name: "Upcoming 19" }).click();
  await expect(page.getByText("Tuesday is 2 over limit")).toBeVisible();
  const review = page.getByRole("button", { name: "Review suggestions" });
  await review.click();
  const dialog = page.getByRole("dialog", { name: "Balance your week" });
  await expect(dialog.getByRole("button", { name: "Close preview" })).toBeFocused();
  await expect(dialog.locator("strong")).toHaveText(["3 → 4", "6 → 4", "2 → 3", "4 → 4", "1 → 1", "0 → 0", "3 → 3"]);
  await page.setViewportSize({ width: 320, height: 680 });
  await expect.poll(() => dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await dialog.getByLabel("Include Polish empty states").uncheck();
  await expect(dialog.getByText("6 → 5")).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await expect(review).toBeFocused();
  expect(await listTasks(request)).toEqual(before);
});
