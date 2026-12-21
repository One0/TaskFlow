import { expect, seedTask, test } from "./fixtures";
test("Analytics uses server data and stays readable at 320px", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-20T12:00:00Z"));
  await seedTask(request, { title: "Ship", status: "done" });
  await seedTask(request, { title: "Review", due_date: "2026-12-21" });
  await page.goto("/");
  await page.getByRole("button", { name: "Analytics", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Analytics", exact: true }),
  ).toBeFocused();
  await expect(page.getByText("1 of 28 weekly slots")).toBeVisible();
  await page.setViewportSize({ width: 320, height: 800 });
  await expect(page.getByText("1 of 2 tasks")).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(320);
});
test("Analytics supports keyboard inspection and mobile Smart Balance undo", async ({
  page,
  request,
}) => {
  await page.clock.setFixedTime(new Date("2026-12-21T12:00:00Z"));
  await page.setViewportSize({ width: 375, height: 840 });
  for (const priority of ["high", "low"] as const)
    await seedTask(request, {
      title: "Review " + priority,
      priority,
      due_date: "2026-12-21",
    });
  await page.goto("/");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await button("View analytics").click();
  await page.getByRole("combobox", { name: "Daily limit" }).selectOption("1");
  const capacity = page.getByRole("button", { name: /^Capacity used/ });
  await capacity.press("Enter");
  await expect(page.getByRole("dialog").getByText("Review high")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(capacity).toBeFocused();
  await button("Smart Balance").click();
  await button("Apply 1 change").click();
  await expect(button("Undo plan")).toBeVisible();
  await expect(page.getByText("Tasks above daily limits · 0")).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await button("Undo plan").click();
  await expect(page.getByText("Undo · 1 of 1 restored")).toBeVisible();
  await page.reload();
  await button("View analytics").click();
  await expect(page.getByText("2026-12-21 · 2 open")).toBeVisible();
});
