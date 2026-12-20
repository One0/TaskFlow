import type { Page } from "@playwright/test";

import { expect, listTasks, seedTask, test } from "./fixtures";

async function openDashboard(page: Page) {
  await page.goto("/");
  await expect(page.getByRole("heading", {
    name: "Make progress visible.",
  })).toBeVisible();
  await expect(page.getByRole("button", { name: "+ New task" })).toBeEnabled();
}

function taskRow(page: Page, title: string) {
  return page.getByRole("listitem").filter({
    has: page.getByRole("heading", { name: title, exact: true }),
  });
}

test("E2E-001: displays the empty workspace and its initial progress", async ({ page }) => {
  await openDashboard(page);
  await expect(page).toHaveTitle("TaskFlow | Make progress visible");
  await expect(page.getByText("Your workspace is clear")).toBeVisible();
  await expect(page.getByText("0 of 0 tasks completed")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Completed tasks" })).toHaveAttribute("value", "0");
});

test("E2E-002: creates a task and persists it across a page reload", async ({ page, request }) => {
  await openDashboard(page);
  await page.getByRole("button", { name: "+ New task" }).click();
  const editor = page.getByRole("region", { name: "Create task" });
  await editor.getByRole("textbox", { name: "Title" }).fill("  Build browser tests  ");
  await editor.getByRole("textbox", { name: "Description" }).fill("Verify the complete workflow");
  await editor.getByRole("combobox", { name: "Priority" }).selectOption("high");
  await editor.getByRole("combobox", { name: "Status" }).selectOption("in_progress");
  await editor.getByLabel("Due date").fill("2027-01-15");
  await editor.getByRole("button", { name: "Save task" }).click();

  await expect(page.getByText("Task created.")).toBeVisible();
  const row = taskRow(page, "Build browser tests");
  await expect(row.getByText("High priority")).toBeVisible();
  await expect(row.getByText("In progress", { exact: true })).toBeVisible();
  await expect(row.getByText("Due 2027-01-15")).toBeVisible();
  expect(await listTasks(request)).toEqual([expect.objectContaining({
    title: "Build browser tests",
    description: "Verify the complete workflow",
    priority: "high", status: "in_progress", due_date: "2027-01-15",
  })]);

  await page.reload();
  await expect(row).toBeVisible();
  await expect(row.getByText("Verify the complete workflow")).toBeVisible();
});

test("E2E-003: edits a task and clears its nullable date and description", async ({ page, request }) => {
  const task = await seedTask(request, {
    title: "Original task", description: "Old description", due_date: "2027-01-15",
  });
  await openDashboard(page);
  await page.getByRole("button", { name: "Edit Original task" }).click();
  const editor = page.getByRole("region", { name: "Edit task" });
  await editor.getByRole("textbox", { name: "Title" }).fill("Updated task");
  await editor.getByRole("textbox", { name: "Description" }).fill("");
  await editor.getByLabel("Due date").fill("");
  await editor.getByRole("combobox", { name: "Priority" }).selectOption("low");
  await editor.getByRole("button", { name: "Save task" }).click();
  await expect(page.getByText("Task updated.")).toBeVisible();
  await expect(taskRow(page, "Updated task")).toBeVisible();
  await expect(page.getByText("Old description")).toHaveCount(0);
  expect(await listTasks(request)).toEqual([expect.objectContaining({
    id: task.id, title: "Updated task", description: "", due_date: null, priority: "low",
  })]);
});

test("E2E-004: completes and reopens a task, updating persistent progress", async ({ page, request }) => {
  await seedTask(request, { title: "Review tests" });
  await openDashboard(page);
  const checkbox = page.getByRole("checkbox", { name: "Complete Review tests" });
  await checkbox.click();
  await expect(checkbox).toBeChecked();
  await expect(page.getByText("1 of 1 tasks completed")).toBeVisible();
  expect(await listTasks(request)).toEqual([expect.objectContaining({ status: "done" })]);

  await checkbox.click();
  await expect(checkbox).not.toBeChecked();
  await expect(page.getByText("0 of 1 tasks completed")).toBeVisible();
  expect(await listTasks(request)).toEqual([expect.objectContaining({ status: "todo" })]);
});

test("E2E-005: cancels and then confirms a real browser deletion dialog", async ({ page, request }) => {
  const task = await seedTask(request, { title: "Disposable task" });
  await openDashboard(page);
  const remove = page.getByRole("button", { name: "Delete Disposable task" });
  page.once("dialog", async (dialog) => {
    expect(dialog.type()).toBe("confirm");
    await dialog.dismiss();
  });
  await remove.click();
  await expect(taskRow(page, task.title)).toBeVisible();
  expect(await listTasks(request)).toEqual([expect.objectContaining({ id: task.id })]);

  page.once("dialog", async (dialog) => { await dialog.accept(); });
  await remove.click();
  await expect(page.getByText("Task deleted.")).toBeVisible();
  await expect(page.getByText("Your workspace is clear")).toBeVisible();
  expect(await listTasks(request)).toEqual([]);
});

test("E2E-006: combines filters while global progress is preserved", async ({ page, request }) => {
  await seedTask(request, { title: "Security audit", status: "todo", priority: "high" });
  await seedTask(request, { title: "Audit report", status: "done", priority: "high" });
  await seedTask(request, { title: "Other work", status: "todo", priority: "low" });
  await openDashboard(page);
  await page.getByRole("textbox", { name: "Search tasks" }).fill("  AUDIT  ");
  await page.getByRole("combobox", { name: "Filter by status" }).selectOption("todo");
  await page.getByRole("combobox", { name: "Filter by priority" }).selectOption("high");
  await expect(page.getByRole("listitem")).toHaveCount(1);
  await expect(taskRow(page, "Security audit")).toBeVisible();
  await expect(page.getByText("1 of 3 tasks completed")).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Completed tasks" })).toHaveAttribute("value", "33");
});

test("E2E-007: validates blank titles and cancels without persistence", async ({ page, request }) => {
  await openDashboard(page);
  await page.getByRole("button", { name: "+ New task" }).click();
  const editor = page.getByRole("region", { name: "Create task" });
  await editor.getByRole("textbox", { name: "Title" }).fill("   ");
  await expect(editor.getByRole("button", { name: "Save task" })).toBeDisabled();
  await editor.getByRole("textbox", { name: "Title" }).fill("Unsaved work");
  page.once("dialog", dialog => dialog.accept());
  await editor.getByRole("button", { name: "Cancel" }).click();
  await expect(editor).toHaveCount(0);
  expect(await listTasks(request)).toEqual([]);
});

test("E2E-008: displays a synthetic HTTP failure and recovers on refresh", async ({ page }) => {
  // Intercept initial requests, including React development Strict Mode replays.
  await page.route("**/api/tasks", async route => {
    await route.fulfill({ status: 503, json: { detail: "Synthetic API failure" } });
  });
  await openDashboard(page);
  const alert = page.getByRole("main").getByRole("alert");
  await expect(alert).toHaveText("Synthetic API failure");
  await page.unroute("**/api/tasks");
  const retryResponse = page.waitForResponse(response =>
    response.url().endsWith("/api/tasks") && response.request().method() === "GET",
  );
  await page.getByRole("button", { name: "Refresh" }).click();
  expect((await retryResponse).status()).toBe(200);
  await expect(alert).toHaveCount(0);
  await expect(page.getByText("Your workspace is clear")).toBeVisible();
});

test("E2E-009: fits a phone viewport and opens the editor with the keyboard", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await openDashboard(page);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  const button = page.getByRole("button", { name: "+ New task" });
  await button.focus();
  await expect(button).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("region", { name: "Create task" })).toBeVisible();
});
