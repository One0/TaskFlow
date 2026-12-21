import { test, expect, seedTask, listTasks } from "./fixtures";
test.use({ timezoneId: "Europe/Warsaw" });
test("reschedules across New Year from Due Now and persists custom and cleared dates", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.setViewportSize({ width: 320, height: 740 });
  const fields = {
    title: "Ship",
    priority: "high",
    description: "Keep this",
    status: "in_progress",
  } as const;
  const task = await seedTask(request, { ...fields, due_date: "2026-12-30" });
  await seedTask(request, { title: "Next", due_date: "2027-01-01" });
  await seedTask(request, {
    title: "Finished",
    status: "done",
    due_date: "2027-01-01",
  });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Reschedule Ship" });
  const dialog = page.getByRole("dialog", { name: "Reschedule" });
  await trigger.focus();
  await page.keyboard.press("Enter");
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  await page.keyboard.press("f");
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.getByRole("button", { name: "Due Now", exact: true }).click();
  await trigger.click();
  await dialog
    .getByRole("button", { name: /Tomorrow.*2027-01-01.*1 open/ })
    .click();
  await expect(dialog).toBeHidden();
  await expect(trigger).toHaveCount(0);
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  const saved = async () =>
    (await listTasks(request)).find((t) => t.id === task.id);
  expect(await saved()).toMatchObject({ ...fields, due_date: "2027-01-01" });
  await page.reload();
  await trigger.click();
  await dialog.getByLabel("Custom date").fill("2027-02-14");
  await dialog.getByRole("button", { name: "Apply date" }).click();
  await expect(trigger).toBeFocused();
  expect(await saved()).toMatchObject({ ...fields, due_date: "2027-02-14" });
  await trigger.click();
  await dialog.getByRole("button", { name: "Remove date" }).click();
  await expect(trigger).toBeFocused();
  expect(await saved()).toMatchObject({ ...fields, due_date: null });
});
test("preserves another writer's date and the user's draft", async ({
  request,
  page,
}) => {
  const task = await seedTask(request, { title: "Shared" });
  await page.goto("/");
  await page.getByRole("button", { name: "Reschedule Shared" }).click();
  const date = page.getByLabel("Custom date");
  await date.fill("2028-08-01");
  const response = await request.put("/api/tasks/" + task.id, {
    data: {
      title: "Shared",
      due_date: "2028-08-02",
      status: "todo",
      priority: "medium",
      description: "Updated",
    },
  });
  expect(response.ok()).toBe(true);
  await page.getByRole("button", { name: "Apply date" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "Task changed",
  );
  await expect(date).toHaveValue("2028-08-01");
  expect((await listTasks(request))[0]).toMatchObject({
    due_date: "2028-08-02",
    description: "Updated",
  });
});
