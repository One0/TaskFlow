import { expect, seedTask, test } from "./fixtures";

test("mobile navigation, keyboard focus and real status updates", async ({
  page,
  request,
}) => {
  await seedTask(request, {
    title: "Renew",
    due_date: "2001-02-03",
    priority: "high",
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  const nav = page.getByRole("navigation", { name: "Workspace" });
  await expect(nav).toBeHidden();
  await menu.click();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await nav.getByRole("button", { name: "Overdue 1" }).click();
  await expect(nav).toBeHidden();
  await expect(
    page.getByRole("heading", { name: "Overdue", exact: true }),
  ).toBeFocused();
  await page.getByRole("checkbox", { name: "Complete Renew" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await menu.click();
  await expect(nav.getByRole("button", { name: "Overdue 0" })).toBeVisible();
  await nav.getByRole("button", { name: "Completed 1" }).click();
  await page.getByRole("checkbox", { name: "Complete Renew" }).click();
  await expect(page.getByRole("listitem")).toHaveCount(0);
  await expect(page.getByText("Status updated.")).toBeVisible();
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.reload();
  await expect(nav.getByRole("button", { name: "Overdue 1" })).toBeVisible();
  await expect(page.getByRole("button", { name: "High 1" })).toBeVisible();
});
