import { test, expect, listTasks } from "./fixtures";

test("create, persist, complete and undo across browser engines", async ({ page, request }, info) => {
  await page.goto("/");
  if (info.project.use.hasTouch)
    await page.getByRole("button", { name: "Quick create" }).tap();
  else
    await page.getByRole("button", { name: "+ New task", exact: true }).click();
  const title = page.getByLabel("Title", { exact: true });
  await expect(title).toBeFocused();
  await title.fill("Smoke review");
  await page.getByRole("button", { name: "Save task", exact: true }).click();
  const toggle = page.getByRole("checkbox", { name: "Complete Smoke review" });
  await expect(toggle).toBeVisible();
  await page.reload();
  await toggle.click();
  await page.getByRole("button", { name: "Undo status change" }).click();
  await expect(page.getByText("Status restored.")).toBeVisible();
  expect(await listTasks(request)).toMatchObject([{ title: "Smoke review", status: "todo" }]);
});
