import { test, expect, seedTask, listTasks } from "./fixtures";
test.use({ timezoneId: "Europe/Warsaw" });
test("groups future open work at 320px and persists edits and day-specific creation", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.setViewportSize({ width: 320, height: 760 });
  await seedTask(request, { title: "Later", due_date: "2027-01-03" });
  await seedTask(request, { title: "Zulu", due_date: "2027-01-01" });
  await seedTask(request, {
    title: "Alpha",
    due_date: "2027-01-01",
    status: "in_progress",
  });
  await seedTask(request, {
    title: "Done",
    due_date: "2027-01-01",
    status: "done",
  });
  await seedTask(request, { title: "Today only", due_date: "2026-12-31" });
  await seedTask(request, { title: "Past", due_date: "2026-12-28" });
  await seedTask(request, { title: "Someday" });
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  const titles = page.getByRole("listitem").getByRole("heading");
  await page.goto("/");
  await button("Menu").click();
  await button("Upcoming 3").click();
  await page.getByLabel("Sort tasks").selectOption("az");
  await expect(titles).toHaveText(["Alpha", "Zulu", "Later"]);
  await expect(
    page.getByRole("heading", { level: 3, name: /Tomorrow/ }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
  await button("Add task for 2027-01-03").click();
  await expect(page.getByLabel("Due date", { exact: true })).toHaveValue(
    "2027-01-03",
  );
  await page.getByLabel("Title", { exact: true }).fill("Draft");
  await button("Save task").click();
  await expect(titles).toHaveText(["Alpha", "Zulu", "Draft", "Later"]);
  await button("Edit Zulu").click();
  await page.getByLabel("Due date", { exact: true }).fill("2027-01-04");
  await button("Save task").click();
  await expect(titles).toHaveText(["Alpha", "Draft", "Later", "Zulu"]);
  await button("Reschedule Alpha Tomorrow Due 2027-01-01").click();
  await button("Remove date").click();
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await expect(titles).toHaveText(["Draft", "Later", "Zulu"]);
  await page.reload();
  await button("Menu").click();
  await button("Upcoming 3").click();
  await expect(page.locator('section[aria-labelledby^="day-"]').getByRole("heading", { level: 3 })).toHaveCount(2);
  await expect(titles.last()).toHaveText("Zulu");
  expect(
    (await listTasks(request)).find((t) => t.title === "Alpha"),
  ).toMatchObject({ due_date: null, status: "in_progress" });
});
test("changes tomorrow at local midnight without rewriting the open draft", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Leap day", due_date: "2028-02-29" });
  await seedTask(request, { title: "March", due_date: "2028-03-01" });
  await page.clock.install({ time: new Date("2028-02-28T22:58:00Z") });
  await page.clock.pauseAt(new Date("2028-02-28T22:59:55Z"));
  await page.goto("/");
  await page.getByRole("button", { name: "Upcoming 2" }).click();
  await page.getByRole("button", { name: "+ New task" }).click();
  const date = page.getByLabel("Due date", { exact: true });
  await expect(date).toHaveValue("2028-02-29");
  await page.clock.fastForward(5100);
  await expect(page.getByRole("button", { name: "Upcoming 1" })).toBeVisible();
  await expect(page.getByRole("listitem").getByRole("heading")).toHaveText([
    "March",
  ]);
  await expect(page.locator('section[aria-labelledby^="day-"]').getByRole("heading", { level: 3 })).toContainText(
    "Tomorrow",
  );
  await expect(date).toHaveValue("2028-02-29");
  await page.getByRole("button", { name: "Cancel" }).click();
  await page.getByRole("button", { name: "+ New task" }).click();
  await expect(date).toHaveValue("2028-03-01");
});
