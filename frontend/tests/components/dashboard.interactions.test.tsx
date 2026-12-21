
import {
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Dashboard from "@/components/dashboard";
import { toInput, type Task, type TaskInput } from "@/lib/tasks";
import { createTaskFixture } from "../fixtures/tasks";

async function renderDashboard(tasks: Task[] = []) {
  const user = userEvent.setup();
  const fetchMock = vi.mocked(globalThis.fetch);

  fetchMock.mockResolvedValueOnce(Response.json(tasks));

  render(<Dashboard />);

  await waitFor(() => {
    expect(
      screen.getByRole("button", { name: /new task/i }),
    ).toBeEnabled();
  });

  return { user, fetchMock };
}

function getEditor(name: "Create task" | "Edit task") {
  return within(screen.getByRole("region", { name }));
}

function expectWrite(
  path: string,
  method: "POST" | "PUT",
  payload: TaskInput,
) {
  const request = vi.mocked(globalThis.fetch).mock.lastCall;

  expect(request?.[0]).toBe(path);
  expect(request?.[1]?.method).toBe(method);
  expect(request?.[1]?.body).toEqual(expect.any(String));

  expect(
    JSON.parse(String(request?.[1]?.body)),
  ).toEqual(payload);
}

describe("Dashboard user interactions", () => {
  // CT-003
  it("opens the task editor using the keyboard", async () => {
    const { user, fetchMock } = await renderDashboard();

    await user.tab();
    expect(screen.getByRole("link", { name: "Skip to main content" })).toHaveFocus();
    await user.keyboard("{Alt>}n{/Alt}");

    const editor = getEditor("Create task");

    expect(
      editor.getByRole("textbox", { name: "Title" }),
    ).toHaveValue("");

    expect(
      editor.getByRole("combobox", { name: "Status" }),
    ).toHaveValue("todo");

    expect(
      editor.getByRole("combobox", { name: "Priority" }),
    ).toHaveValue("medium");

    expect(
      editor.getByRole("button", { name: "Save task" }),
    ).toBeDisabled();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // CT-004
  it("cancels task creation without sending a write request", async () => {
    const { user, fetchMock } = await renderDashboard();

    await user.click(
      screen.getByRole("button", { name: /new task/i }),
    );

    const editor = getEditor("Create task");
    vi.spyOn(window, "confirm").mockReturnValue(true);

    await user.type(
      editor.getByRole("textbox", { name: "Title" }),
      "Discard this task",
    );

    await user.click(
      editor.getByRole("button", { name: "Cancel" }),
    );

    expect(
      screen.queryByRole("region", { name: "Create task" }),
    ).not.toBeInTheDocument();

    expect(
      screen.getByText("Your workspace is clear"),
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // CT-005
  it("prevents saving a whitespace-only task title", async () => {
    const { user, fetchMock } = await renderDashboard();

    await user.click(
      screen.getByRole("button", { name: /new task/i }),
    );

    const editor = getEditor("Create task");

    await user.type(
      editor.getByRole("textbox", { name: "Title" }),
      "   ",
    );

    const saveButton = editor.getByRole("button", {
      name: "Save task",
    });

    expect(saveButton).toBeDisabled();

    await user.click(saveButton);

    expect(
      screen.getByRole("region", { name: "Create task" }),
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // CT-006
  it("creates a task with the selected priority and due date", async () => {
    const { user, fetchMock } = await renderDashboard();

    const created = createTaskFixture({
      title: "Write interaction tests",
      description: "Cover the task creation workflow",
      priority: "high",
      due_date: "2026-12-20",
    });

    fetchMock.mockResolvedValueOnce(
      Response.json(created, { status: 201 }),
    );

    await user.click(
      screen.getByRole("button", { name: /new task/i }),
    );

    const editor = getEditor("Create task");

    await user.type(
      editor.getByRole("textbox", { name: "Title" }),
      "  Write interaction tests  ",
    );

    await user.type(
      editor.getByRole("textbox", { name: "Description" }),
      created.description,
    );

    await user.selectOptions(
      editor.getByRole("combobox", { name: "Priority" }),
      "high",
    );

    await user.type(
      editor.getByLabelText("Due date"),
      "2026-12-20",
    );

    expect(editor.getByLabelText("Due date"))
      .toHaveValue("2026-12-20");

    await user.click(
      editor.getByRole("button", { name: "Save task" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: created.title,
      }),
    ).toBeInTheDocument();

    expect(screen.getByText("Task created."))
      .toBeInTheDocument();

    expect(screen.getByText("High priority"))
      .toBeInTheDocument();

    expect(screen.getByText("Due 2026-12-20"))
      .toBeInTheDocument();

    expect(
      screen.queryByRole("region", { name: "Create task" }),
    ).not.toBeInTheDocument();

    expectWrite("/api/tasks", "POST", toInput(created));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-007
  it("edits an existing task and preserves its other fields", async () => {
    const original = createTaskFixture({
      priority: "high",
      due_date: "2026-12-20",
    });

    const updated: Task = {
      ...original,
      title: "Review interaction tests",
      status: "in_progress",
    };

    const { user, fetchMock } = await renderDashboard([
      original,
    ]);

    fetchMock.mockResolvedValueOnce(Response.json(updated));

    await user.click(
      screen.getByRole("button", {
        name: `Edit ${original.title}`,
      }),
    );

    const editor = getEditor("Edit task");

    const titleInput = editor.getByRole("textbox", {
      name: "Title",
    });

    expect(titleInput).toHaveValue(original.title);

    expect(editor.getByLabelText("Due date"))
      .toHaveValue(original.due_date);

    await user.clear(titleInput);
    await user.type(titleInput, updated.title);

    await user.selectOptions(
      editor.getByRole("combobox", { name: "Status" }),
      "in_progress",
    );

    await user.click(
      editor.getByRole("button", { name: "Save task" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: updated.title,
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: original.title }),
    ).not.toBeInTheDocument();

    expect(screen.getByText("Task updated."))
      .toBeInTheDocument();

    expectWrite(
      `/api/tasks/${original.id}`,
      "PUT",
      toInput(updated),
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-008
  it("completes and reopens a task while updating progress", async () => {
    const task = createTaskFixture();

    const completed: Task = {
      ...task,
      status: "done",
    };

    const { user, fetchMock } = await renderDashboard([task]);

    fetchMock
      .mockResolvedValueOnce(Response.json(completed))
      .mockResolvedValueOnce(Response.json(task));

    const checkboxName = `Complete ${task.title}`;

    expect(
      screen.getByRole("checkbox", { name: checkboxName }),
    ).not.toBeChecked();

    await user.click(
      screen.getByRole("checkbox", { name: checkboxName }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("checkbox", { name: checkboxName }),
      ).toBeChecked();
    });

    expect(screen.getByRole("progressbar"))
      .toHaveAttribute("value", "100");

    expect(screen.getByText("1 of 1 tasks completed"))
      .toBeInTheDocument();

    expectWrite(
      `/api/tasks/${task.id}`,
      "PUT",
      toInput(completed),
    );

    await user.click(
      screen.getByRole("checkbox", { name: checkboxName }),
    );

    await waitFor(() => {
      expect(
        screen.getByRole("checkbox", { name: checkboxName }),
      ).not.toBeChecked();
    });

    expect(screen.getByRole("progressbar"))
      .toHaveAttribute("value", "0");

    expect(screen.getByText("0 of 1 tasks completed"))
      .toBeInTheDocument();

    expectWrite(
      `/api/tasks/${task.id}`,
      "PUT",
      toInput(task),
    );

    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  // CT-009
  it("keeps a task when deletion is cancelled", async () => {
    const task = createTaskFixture();
    const { user, fetchMock } = await renderDashboard([task]);

    const confirmMock = vi
      .spyOn(window, "confirm")
      .mockReturnValue(false);

    await user.click(
      screen.getByRole("button", {
        name: `Delete ${task.title}`,
      }),
    );

    expect(confirmMock).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("heading", { name: task.title }),
    ).toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // CT-010
  it("deletes a task after confirmation", async () => {
    const task = createTaskFixture();
    const { user, fetchMock } = await renderDashboard([task]);

    const confirmMock = vi
      .spyOn(window, "confirm")
      .mockReturnValue(true);

    fetchMock.mockResolvedValueOnce(
      new Response(null, { status: 204 }),
    );

    await user.click(
      screen.getByRole("button", {
        name: `Delete ${task.title}`,
      }),
    );

    expect(
      await screen.findByText("Your workspace is clear"),
    ).toBeInTheDocument();

    expect(screen.getByText("Task deleted."))
      .toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: task.title }),
    ).not.toBeInTheDocument();

    expect(confirmMock).toHaveBeenCalledTimes(1);

    expect(fetchMock).toHaveBeenLastCalledWith(
      `/api/tasks/${task.id}`,
      expect.objectContaining({
        method: "DELETE",
        body: undefined,
      }),
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-011
  it("preserves form data after a failed save and allows retry", async () => {
    const { user, fetchMock } = await renderDashboard();

    const task = createTaskFixture({
      title: "Retry failed request",
      description: "",
    });

    fetchMock
      .mockResolvedValueOnce(
        Response.json(
          { detail: "Database unavailable" },
          { status: 503 },
        ),
      )
      .mockResolvedValueOnce(
        Response.json(task, { status: 201 }),
      );

    await user.click(
      screen.getByRole("button", { name: /new task/i }),
    );

    const editor = getEditor("Create task");

    await user.type(
      editor.getByRole("textbox", { name: "Title" }),
      task.title,
    );

    await user.click(
      editor.getByRole("button", { name: "Save task" }),
    );

    expect(await screen.findByRole("alert"))
      .toHaveTextContent("Database unavailable");

    expect(
      editor.getByRole("textbox", { name: "Title" }),
    ).toHaveValue(task.title);

    const retryButton = editor.getByRole("button", {
      name: "Save task",
    });

    expect(retryButton).toBeEnabled();

    await user.click(retryButton);

    expect(
      await screen.findByRole("heading", { name: task.title }),
    ).toBeInTheDocument();

    expect(screen.queryByRole("alert"))
      .not.toBeInTheDocument();

    expectWrite("/api/tasks", "POST", toInput(task));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  // CT-012
  it("combines case-insensitive search with status and priority filters", async () => {
    const tasks = [
      createTaskFixture({
        id: 1,
        title: "Security audit",
        status: "todo",
        priority: "high",
      }),
      createTaskFixture({
        id: 2,
        title: "Dependency review",
        description: "Complete the audit",
        status: "done",
        priority: "low",
      }),
      createTaskFixture({
        id: 3,
        title: "Write documentation",
        status: "todo",
        priority: "high",
      }),
    ];

    const { user, fetchMock } = await renderDashboard(tasks);

    await user.type(
      screen.getByRole("textbox", { name: "Search tasks" }),
      "  AUDIT  ",
    );

    expect(screen.getByRole("heading", { name: "Security audit" }))
      .toBeInTheDocument();

    expect(screen.getByRole("heading", { name: "Dependency review" }))
      .toBeInTheDocument();

    expect(screen.queryByRole("heading", { name: "Write documentation" }))
      .not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by status" }),
      "todo",
    );

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by priority" }),
      "high",
    );

    expect(screen.getByRole("heading", { name: "Security audit" }))
      .toBeInTheDocument();

    expect(screen.queryByRole("heading", { name: "Dependency review" }))
      .not.toBeInTheDocument();

    await user.selectOptions(
      screen.getByRole("combobox", { name: "Filter by priority" }),
      "low",
    );

    expect(screen.getByText("No matching tasks"))
      .toBeInTheDocument();

    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // CT-013
  it("refreshes the task list from the API", async () => {
    const original = createTaskFixture();
    const replacement = createTaskFixture({
      id: 2,
      title: "Reloaded task",
    });

    const { user, fetchMock } = await renderDashboard([
      original,
    ]);

    fetchMock.mockResolvedValueOnce(
      Response.json([replacement]),
    );

    await user.click(
      screen.getByRole("button", { name: "Refresh" }),
    );

    expect(
      await screen.findByRole("heading", {
        name: replacement.title,
      }),
    ).toBeInTheDocument();

    expect(
      screen.queryByRole("heading", { name: original.title }),
    ).not.toBeInTheDocument();

    expect(fetchMock).toHaveBeenLastCalledWith(
      "/api/tasks",
      expect.objectContaining({ method: "GET" }),
    );

    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
