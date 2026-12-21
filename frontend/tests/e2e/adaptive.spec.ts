import { test, expect, seedTask, listTasks } from "./fixtures";
test("skip link, palette navigation and editor restore focus", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Keyboard" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Keyboard" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Skip to main content" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("heading", { level: 1 })).toBeFocused();
  await page.keyboard.press("Control+k");
  const box = page.getByRole("combobox", { name: "Search commands and tasks" });
  await expect(box).toBeFocused();
  await box.fill("Keyboard");
  await box.press("Enter");
  const title = page.getByLabel("Title", { exact: true });
  await expect(title).toBeFocused();
  await title.fill("Edited");
  await page.getByRole("button", { name: "Save task" }).click();
  await expect(
    page.getByRole("button", { name: "Command palette" }),
  ).toBeFocused();
  await expect(page.getByRole("heading", { name: "Edited" })).toBeVisible();
});
test("rail and dock transfer focus, preserve reflow and honor reduced motion", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await seedTask(request, { title: "X".repeat(160) });
  await page.goto("/");
  const overview = page.getByRole("button", { name: "Overview", exact: true });
  await expect(page.getByRole("button", { name: "+ New task" })).toBeEnabled();
  await overview.focus();
  const resize = async (width: number) => {
    await page.setViewportSize({ width, height: 740 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
  };
  for (const w of [1440, 1024, 897, 896, 820, 673, 672, 375, 320])
    await resize(w);
  await expect(
    page.getByRole("button", { name: "Menu", exact: true }),
  ).toBeFocused();
  const dock = page.getByRole("navigation", { name: "Quick navigation" });
  const create = dock.getByRole("button", { name: "Quick create" });
  await create.click();
  await page.keyboard.press("Escape");
  await expect(create).toBeFocused();
  await dock.getByText("Today").click();
  await expect(
    page.getByRole("heading", { name: "Today", exact: true }),
  ).toBeFocused();
  await expect(dock.getByText("Today")).toHaveCSS("transition-duration", "0s");
  await dock.getByText("Today").focus();
  await resize(1280);
  await expect(page.getByRole("button", { name: "Today 0" })).toBeFocused();
});
test("Undo rechecks the server and restores the original task status", async ({
  page,
  request,
}) => {
  await seedTask(request, { title: "Review", status: "in_progress" });
  await page.goto("/");
  await page.getByRole("checkbox", { name: "Complete Review" }).click();
  await page.getByRole("button", { name: "Undo status change" }).click();
  await expect(page.getByText("Status restored.")).toBeVisible();
  expect((await listTasks(request))[0].status).toBe("in_progress");
});

test("international character shortcuts never open the editor during search", async ({ page }) => {
  await page.goto("/");
  const field = page.getByLabel("Search tasks");
  await field.fill("dzie");
  const allowed = await field.evaluate(el => el.dispatchEvent(new KeyboardEvent("keydown", {
    key: "ń", code: "KeyN", altKey: true, cancelable: true, bubbles: true,
  })));
  expect(allowed).toBe(true);
  await page.keyboard.insertText("ń");
  await expect(field).toHaveValue("dzień");
  await expect(field).toBeFocused();
  await expect(page.getByRole("region", { name: "Create task" })).toHaveCount(0);
});
