import { expect, listTasks, seedTask, test } from "./fixtures";

for (const action of ["complete", "undo", "edit"]) {
  test(`stale ${action} preserves another client's work`, async ({ page, request }) => {
    const row = await seedTask(request, { title: "Shared", description: "original" });
    await page.goto("/");
    const toggle = page.getByRole("checkbox", { name: "Complete Shared" });
    await expect(toggle).toBeEnabled();
    if (action === "undo") {
      await toggle.click();
      await expect(page.getByText("Status updated.")).toBeVisible();
    }
    if (action === "edit") {
      await page.keyboard.press("Control+k");
      const box = page.getByRole("combobox", { name: /Search commands/ });
      await box.fill("Shared");
      await box.press("Enter");
      await page.getByLabel("Title", { exact: true }).fill("Unsaved draft");
    }
    const change = async () => {
      const result = await request.put("/api/tasks/" + row.id, {
        data: { title: "Shared", description: "newer", status: action === "undo" ? "done" : "todo" },
      });
      expect(result.ok()).toBeTruthy();
    };
    if (action === "undo") {
      // Interleave after the client's revalidation GET.
      await page.route("**/api/tasks/" + row.id, async route => {
        if (route.request().method() === "PUT") await change();
        await route.continue();
      });
    } else await change();
    const conflict = page.waitForResponse(r => r.status() === 409 && r.request().method() === "PUT");
    if (action === "undo") await page.getByRole("button", { name: "Undo status change" }).click();
    else if (action === "edit") await page.getByRole("button", { name: "Save task" }).click();
    else await toggle.click();
    await conflict;
    await expect(page.getByText(/Task changed/).first()).toBeVisible();
    if (action === "edit")
      await expect(page.getByLabel("Title", { exact: true })).toHaveValue("Unsaved draft");
    expect(await listTasks(request)).toMatchObject([{
      id: row.id, title: "Shared", description: "newer", status: action === "undo" ? "done" : "todo",
    }]);
  });
}
