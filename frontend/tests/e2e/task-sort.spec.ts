import { expect, listTasks, seedTask, test } from "./fixtures";

test("mobile order changes stay local and an edited deadline moves its task", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Undated" });
  await seedTask(request, { title: "January", due_date: "2030-01-01" });
  await seedTask(request, { title: "December", due_date: "2029-12-31" });
  const initial = await listTasks(request);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");
  const order = page.getByRole("combobox", { name: "Sort tasks" });
  const titles = page.getByRole("listitem").getByRole("heading");
  await order.selectOption({ label: "Due date · Earliest first" });
  await expect(titles).toHaveText(["December", "January", "Undated"]);
  await order.selectOption({ label: "Due date · Latest first" });
  await expect(titles).toHaveText(["January", "December", "Undated"]);
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(375);
  expect(await listTasks(request)).toEqual(initial);
  await page.getByRole("button", { name: "Edit Undated" }).click();
  const editor = page.getByRole("region", { name: "Edit task" });
  await editor.getByLabel("Due date").fill("2031-02-01");
  await editor.getByRole("button", { name: "Save task" }).click();
  await expect(titles).toHaveText(["Undated", "January", "December"]);
  await page.reload();
  await expect(order).toHaveValue("default");
  await expect(titles).toHaveText(initial.map((t) => t.title));
  await expect(page.getByText("Due 2031-02-01")).toBeVisible();
});
