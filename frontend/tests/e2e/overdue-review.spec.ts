import { test, expect, seedTask, listTasks } from "./fixtures";
test.use({ timezoneId: "Europe/Warsaw" });
test("reviews multiple dates by keyboard at 320px and discards without changing the server", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.setViewportSize({ width: 320, height: 640 });
  await seedTask(request, { title: "Later", due_date: "2026-12-30" });
  await seedTask(request, { title: "Oldest", due_date: "2026-10-12" });
  await seedTask(request, {
    title: "Finished",
    status: "done",
    due_date: "2026-10-01",
  });
  const original = await listTasks(request);
  const writes: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("/api/tasks") && r.method() !== "GET")
      writes.push(r.method());
  });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Review overdue · 2" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading")).toBeFocused();
  await page.keyboard.press("f");
  await expect(dialog.getByRole("listitem").first()).toContainText("Oldest");
  await expect(dialog.getByText("Finished")).toHaveCount(0);
  await dialog.getByLabel("New date for Oldest").fill("2027-01-03");
  await dialog
    .getByRole("listitem")
    .last()
    .getByRole("button", { name: "Tomorrow" })
    .click();
  expect(
    await dialog.evaluate((el) =>
      [el, ...el.querySelectorAll("ol, li")].every(
        (node) => node.scrollWidth <= node.clientWidth,
      ),
    ),
  ).toBe(true);
  await dialog.getByRole("button", { name: "Preview plan" }).click();
  await expect(dialog.getByText("To 2027-01-01")).toBeVisible();
  await expect(dialog.getByText("To 2027-01-03")).toBeVisible();
  await dialog.getByRole("button", { name: "Edit draft" }).click();
  await expect(dialog.getByLabel("New date for Oldest")).toHaveValue(
    "2027-01-03",
  );
  await dialog.getByRole("button", { name: "Preview plan" }).click();
  await page.keyboard.press("Escape");
  await expect(dialog.getByLabel("New date for Oldest")).toHaveValue(
    "2027-01-03",
  );
  page.once("dialog", (prompt) => prompt.accept());
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Make progress visible.",
  );
  await trigger.click();
  await expect(dialog.getByLabel("New date for Oldest")).toHaveValue("");
  await dialog.getByRole("button", { name: "Cancel" }).click();
  expect(writes).toEqual([]);
  expect(await listTasks(request)).toEqual(original);
});
