import { expect, test, seedTask, listTasks } from "./fixtures";

test("Completed filters and reopens without losing fields across reload", async ({
  page,
  request,
}) => {
  const row = await seedTask(request, {
    title: "Publish notes",
    description: "Release",
    priority: "high",
    due_date: "2026-03-29",
    status: "done",
  });
  await seedTask(request, { title: "Review", status: "done", priority: "low" });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("Completed 2").click();
  const search = page.getByLabel("Search completed tasks");
  await search.fill("unknown");
  await button("Clear filters").click();
  await expect(search).toBeFocused();
  await page
    .getByRole("group", { name: "History priority" })
    .getByText("High")
    .click();
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await button("Reopen Publish notes").press("Enter");
  await expect(button("Completed 1")).toBeVisible();
  await expect(page.getByRole("heading", { name: "History 0" })).toBeFocused();
  await expect(page.getByText("No matching tasks")).toBeVisible();
  await page.reload();
  await button("Completed 1").click();
  await expect(button("Reopen Review")).toBeVisible();
  expect((await listTasks(request)).find((t) => t.id === row.id)).toMatchObject(
    {
      title: row.title,
      description: row.description,
      due_date: row.due_date,
      priority: row.priority,
      status: "todo",
    },
  );
  await page.setViewportSize({ width: 320, height: 740 });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
test("mobile batch confirmation and undo persist, including past deadlines", async ({
  page,
  request,
}) => {
  await page.setViewportSize({ width: 375, height: 844 });
  for (const title of ["Plan", "Review"])
    await seedTask(request, { title, status: "done", due_date: "2026-01-02" });
  await page.goto("/");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  await click("Menu");
  await click("Completed 2");
  await click("Select");
  await click("Select visible");
  page.once("dialog", (d) => d.accept());
  await click("Reopen selected (2)");
  await expect(page.getByText("No completed tasks")).toBeVisible();
  expect((await listTasks(request)).map((t) => t.status)).toEqual([
    "todo",
    "todo",
  ]);
  await click("Undo reopen");
  await expect(page.getByText("Restored 2 · Unconfirmed 0")).toBeVisible();
  await page.reload();
  await click("Menu");
  await click("Completed 2");
  await expect(page.getByRole("listitem")).toHaveCount(2);
  for (const t of await listTasks(request))
    expect(t).toMatchObject({ status: "done", due_date: "2026-01-02" });
});
