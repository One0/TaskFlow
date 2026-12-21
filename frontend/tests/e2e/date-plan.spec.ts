import { test, expect, seedTask, listTasks } from "./fixtures";
test.use({ timezoneId: "Europe/Warsaw" });
test.beforeEach(async ({ page, request }) => {
  await page.clock.setFixedTime(new Date("2026-12-31T12:00:00Z"));
  await page.setViewportSize({ width: 320, height: 680 });
  await seedTask(request, {
    title: "First",
    priority: "high",
    description: "Keep me",
    due_date: "2026-10-01",
  });
  await seedTask(request, { title: "Second", due_date: "2026-11-02" });
  await page.goto("/");
  await page.getByRole("button", { name: /Review overdue/ }).click();
  await page.getByRole("button", { name: "Suggest dates" }).click();
  await page.getByRole("button", { name: "Preview plan" }).click();
});
test("previews seven days at 320px and restores both dates durably", async ({
  page,
  request,
}) => {
  const chart = page.getByRole("region", { name: "Seven-day capacity" });
  await expect(chart.locator("time")).toHaveCount(7);
  expect(await chart.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(
    true,
  );
  const before = await listTasks(request);
  expect(before.map((t) => t.due_date).sort()).toEqual([
    "2026-10-01",
    "2026-11-02",
  ]);
  await page.getByRole("button", { name: "Apply plan" }).click();
  await expect(page.getByText("Plan · 2 of 2 updated")).toBeVisible();
  for (const t of await listTasks(request))
    expect(t.due_date).toBe("2026-12-31");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Undo plan" }).click();
  await expect(page.getByText("Undo · 2 of 2 restored")).toBeVisible();
  await page.reload();
  await expect(
    page.getByRole("button", { name: /Review overdue · 2/ }),
  ).toBeVisible();
  const after = await listTasks(request);
  for (const t of before)
    expect(after.find((x) => x.id === t.id)).toEqual({
      ...t,
      revision: expect.stringMatching(/^[a-f0-9]{64}$/),
      updated_at: expect.any(String),
    });
});
test("preserves external edits made before apply and before undo", async ({
  page,
  request,
}) => {
  const rows = await listTasks(request);
  async function edit(title: string, due_date: string) {
    const id = rows.find((t) => t.title === title)!.id;
    const response = await request.put("/api/tasks/" + id, {
      data: {
        title: title + " edited",
        due_date,
        status: "todo",
        priority: "medium",
        description: "External",
      },
    });
    expect(response.ok()).toBe(true);
  }
  await edit("Second", "2026-11-02");
  await page.getByRole("button", { name: "Apply plan" }).click();
  await expect(page.getByText("Plan · 1 of 2 updated")).toBeVisible();
  await edit("First", "2026-12-31");
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: "Undo plan" }).click();
  await expect(page.getByText("Undo · 0 of 1 restored")).toBeVisible();
  await expect(page.getByText(/Changed elsewhere: 1/)).toBeVisible();
  const tasks = await listTasks(request);
  expect(tasks.map((t) => t.title).sort()).toEqual([
    "First edited",
    "Second edited",
  ]);
  expect(tasks.map((t) => t.due_date).sort()).toEqual([
    "2026-11-02",
    "2026-12-31",
  ]);
});
