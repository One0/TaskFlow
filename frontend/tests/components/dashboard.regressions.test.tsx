import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Dashboard from "@/components/dashboard";
import type { Task } from "@/lib/tasks";
import { createTaskFixture } from "../fixtures/tasks";

function deferredResponse() {
  let resolve!: (response: Response) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<Response>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

async function renderTasks(tasks: Task[] = []) {
  const user = userEvent.setup();
  const fetchMock = vi.mocked(fetch);
  fetchMock.mockResolvedValueOnce(Response.json(tasks));
  render(<Dashboard />);
  await waitFor(() => expect(screen.getByRole("button", { name: /new task/i })).toBeEnabled());
  return { user, fetchMock };
}

function editor(name: "Create task" | "Edit task") {
  return within(screen.getByRole("region", { name }));
}

function expectLastWrite(method: "PUT" | "POST", url: string, payload: object) {
  const last = vi.mocked(fetch).mock.lastCall;
  expect(last?.[0]).toBe(url);
  expect(last?.[1]?.method).toBe(method);
  expect(last?.[1]?.body).toEqual(expect.any(String));
  expect(JSON.parse(String(last?.[1]?.body))).toEqual(payload);
}

describe("Dashboard regression paths", () => {
  // CT-015
  it("shows loading and disables actions while the first request is pending", async () => {
    const pending = deferredResponse();
    vi.mocked(fetch).mockReturnValueOnce(pending.promise);
    render(<Dashboard />);

    expect(screen.getByRole("status")).toHaveTextContent("Loading tasks…");
    expect(screen.getByRole("button", { name: /new task/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled();
    expect(within(screen.getByRole("region", { name: "Task statistics" })).getAllByText("—")).toHaveLength(4);

    await act(async () => { pending.resolve(Response.json([])); });

    expect(await screen.findByText("Your workspace is clear")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
    expect(fetch).toHaveBeenCalledTimes(1);
  });

  // CT-016
  it("retains existing tasks on refresh failure and recovers on retry", async () => {
    const original = createTaskFixture({ title: "Existing task" });
    const replacement = createTaskFixture({ id: 2, title: "Refreshed task" });
    const { user, fetchMock } = await renderTasks([original]);
    fetchMock.mockRejectedValueOnce(new Error("Refresh failed"));

    await user.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Refresh failed");
    expect(await screen.findByRole("heading", { name: original.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
    fetchMock.mockResolvedValueOnce(Response.json([replacement]));
    await user.click(screen.getByRole("button", { name: "Refresh" }));

    expect(await screen.findByRole("heading", { name: replacement.title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: original.title })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  // CT-017
  it("keeps status and progress unchanged after a failed toggle, then retries", async () => {
    const task = createTaskFixture({ title: "Complete securely", description: "", priority: "high" });
    const { user, fetchMock } = await renderTasks([task]);
    fetchMock.mockResolvedValueOnce(Response.json({ detail: "Update failed" }, { status: 503 }));
    const checkbox = screen.getByRole("checkbox", { name: `Complete ${task.title}` });

    await user.click(checkbox);

    expect(await screen.findByRole("alert")).toHaveTextContent("Update failed");
    expect(checkbox).not.toBeChecked();
    expect(checkbox).toBeEnabled();
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "0");
    expectLastWrite("PUT", "/api/tasks/1", {
      title: "Complete securely", description: "", status: "done", priority: "high", due_date: null,
    });

    fetchMock.mockResolvedValueOnce(Response.json({ ...task, status: "done" }));
    await user.click(checkbox);

    await waitFor(() => expect(checkbox).toBeChecked());
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "100");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  // CT-018
  it("keeps a task after a failed deletion and removes it only after successful retry", async () => {
    const task = createTaskFixture();
    const { user, fetchMock } = await renderTasks([task]);
    const confirm = vi.spyOn(window, "confirm").mockReturnValue(true);
    const deleteName = `Delete ${task.title}`;
    fetchMock.mockResolvedValueOnce(Response.json({ detail: "Delete failed" }, { status: 503 }));

    await user.click(screen.getByRole("button", { name: deleteName }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Delete failed");
    expect(screen.getByRole("heading", { name: task.title })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: deleteName })).toBeEnabled();
    expect(screen.getByText("0 of 1 tasks completed")).toBeInTheDocument();
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));
    await user.click(screen.getByRole("button", { name: deleteName }));

    expect(await screen.findByText("Your workspace is clear")).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: task.title })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(confirm).toHaveBeenCalledTimes(2);
    expect(fetchMock).toHaveBeenLastCalledWith("/api/tasks/1", expect.objectContaining({ method: "DELETE" }));
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  // CT-019
  it("clears an existing due date and description when editing", async () => {
    const original = createTaskFixture({ due_date: "2026-12-20", priority: "high" });
    const updated = { ...original, due_date: null, description: "" };
    const { user, fetchMock } = await renderTasks([original]);
    fetchMock.mockResolvedValueOnce(Response.json(updated));
    await user.click(screen.getByRole("button", { name: `Edit ${original.title}` }));
    const form = editor("Edit task");
    const date = form.getByLabelText("Due date");
    expect(date).toHaveValue("2026-12-20");
    // Native date-picker UI is not implemented by jsdom; dispatch the value change.
    fireEvent.change(date, { target: { value: "" } });
    expect(date).toHaveValue("");
    await user.clear(form.getByRole("textbox", { name: "Description" }));
    await user.click(form.getByRole("button", { name: "Save task" }));

    expect(await screen.findByText("Task updated.")).toBeInTheDocument();
    expect(screen.queryByText("Due 2026-12-20")).not.toBeInTheDocument();
    expect(screen.queryByText(original.description)).not.toBeInTheDocument();
    expectLastWrite("PUT", "/api/tasks/1", {
      title: "Implement frontend tests", description: "", status: "todo", priority: "high", due_date: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-020
  it("disables controls while saving and does not submit a second write", async () => {
    const { user, fetchMock } = await renderTasks();
    const pending = deferredResponse();
    fetchMock.mockReturnValueOnce(pending.promise);
    await user.click(screen.getByRole("button", { name: /new task/i }));
    const form = editor("Create task");
    await user.type(form.getByRole("textbox", { name: "Title" }), "Pending save");
    await user.click(form.getByRole("button", { name: "Save task" }));

    const saving = form.getByRole("button", { name: "Saving…" });
    expect(saving).toBeDisabled();
    expect(form.getByRole("button", { name: "Cancel" })).toBeDisabled();
    expect(screen.getByRole("button", { name: /new task/i })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled();
    await user.click(saving);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expectLastWrite("POST", "/api/tasks", {
      title: "Pending save", description: "", status: "todo", priority: "medium", due_date: null,
    });

    await act(async () => {
      pending.resolve(Response.json(createTaskFixture({ title: "Pending save", description: "" }), { status: 201 }));
    });

    expect(await screen.findByRole("heading", { name: "Pending save" })).toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Create task" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: /new task/i })).toBeEnabled();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-021–022
  it.each(["success", "failure"] as const)("does not show a stale initial %s after unmount and remount", async (outcome) => {
    const pending = deferredResponse();
    const fetchMock = vi.mocked(fetch);
    fetchMock.mockReturnValueOnce(pending.promise);
    const first = render(<Dashboard />);
    expect(screen.getByRole("status")).toHaveTextContent("Loading tasks…");
    first.unmount();

    fetchMock.mockResolvedValueOnce(Response.json([createTaskFixture({ title: "Fresh task" })]));
    render(<Dashboard />);
    expect(await screen.findByRole("heading", { name: "Fresh task" })).toBeInTheDocument();

    await act(async () => {
      if (outcome === "success") {
        pending.resolve(Response.json([createTaskFixture({ title: "Stale task" })]));
      } else {
        pending.reject(new Error("Stale request failure"));
      }
      await pending.promise.catch(() => undefined);
    });

    expect(screen.getByRole("heading", { name: "Fresh task" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Stale task" })).not.toBeInTheDocument();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-023
  it("shows the generic message for a non-Error rejection", async () => {
    vi.mocked(fetch).mockRejectedValueOnce("Synthetic non-Error rejection");
    render(<Dashboard />);

    expect(await screen.findByRole("alert")).toHaveTextContent("Something went wrong.");
    expect(screen.getByRole("alert")).not.toHaveTextContent("Synthetic non-Error rejection");
    expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
  });

  // CT-024
  it("discards edits without a mutation request when the editor is cancelled", async () => {
    const task = createTaskFixture();
    const { user, fetchMock } = await renderTasks([task]);
    await user.click(screen.getByRole("button", { name: `Edit ${task.title}` }));
    const form = editor("Edit task");
    const title = form.getByRole("textbox", { name: "Title" });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    await user.clear(title);
    await user.type(title, "Discarded edit");
    await user.click(form.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("region", { name: "Edit task" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: task.title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Discarded edit" })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  // CT-028
  it("edits only the selected task and preserves unrelated rows and their order", async () => {
    const first = createTaskFixture({ id: 1, title: "Keep first", status: "done" });
    const target = createTaskFixture({ id: 2, title: "Edit target", priority: "low" });
    const last = createTaskFixture({ id: 3, title: "Keep last", priority: "high" });
    const { user, fetchMock } = await renderTasks([first, target, last]);
    fetchMock.mockResolvedValueOnce(Response.json({ ...target, title: "Edited target" }));

    await user.click(screen.getByRole("button", { name: "Edit Edit target" }));
    const form = editor("Edit task");
    await user.clear(form.getByRole("textbox", { name: "Title" }));
    await user.type(form.getByRole("textbox", { name: "Title" }), "Edited target");
    await user.click(form.getByRole("button", { name: "Save task" }));

    expect(await screen.findByText("Task updated.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map(row => within(row).getByRole("heading").textContent))
      .toEqual(["Keep first", "Edited target", "Keep last"]);
    expect(screen.getByRole("checkbox", { name: "Complete Keep first" })).toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Complete Keep last" })).not.toBeChecked();
    expect(screen.getByText("1 of 3 tasks completed")).toBeInTheDocument();
    expectLastWrite("PUT", "/api/tasks/2", {
      title: "Edited target", description: target.description,
      status: "todo", priority: "low", due_date: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-029
  it("toggles only the selected row when several tasks share a status", async () => {
    const first = createTaskFixture({ id: 1, title: "Keep pending" });
    const target = createTaskFixture({ id: 2, title: "Toggle target" });
    const last = createTaskFixture({ id: 3, title: "Keep completed", status: "done" });
    const { user, fetchMock } = await renderTasks([first, target, last]);
    fetchMock.mockResolvedValueOnce(Response.json({ ...target, status: "done" }));

    await user.click(screen.getByRole("checkbox", { name: "Complete Toggle target" }));
    await waitFor(() => expect(screen.getByRole("checkbox", { name: "Complete Toggle target" })).toBeChecked());

    expect(screen.getByRole("checkbox", { name: "Complete Keep pending" })).not.toBeChecked();
    expect(screen.getByRole("checkbox", { name: "Complete Keep completed" })).toBeChecked();
    expect(screen.getAllByRole("listitem")).toHaveLength(3);
    expect(screen.getByText("2 of 3 tasks completed")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "67");
    expectLastWrite("PUT", "/api/tasks/2", {
      title: target.title, description: target.description,
      status: "done", priority: "medium", due_date: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-030
  it("deletes only the selected completed task and recomputes global progress", async () => {
    const first = createTaskFixture({ id: 1, title: "Keep open" });
    const target = createTaskFixture({ id: 2, title: "Delete target", status: "done" });
    const last = createTaskFixture({ id: 3, title: "Keep done", status: "done" });
    const { user, fetchMock } = await renderTasks([first, target, last]);
    vi.spyOn(window, "confirm").mockReturnValue(true);
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 204 }));

    await user.click(screen.getByRole("button", { name: "Delete Delete target" }));

    expect(await screen.findByText("Task deleted.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map(row => within(row).getByRole("heading").textContent))
      .toEqual(["Keep open", "Keep done"]);
    expect(screen.getByText("1 of 2 tasks completed")).toBeInTheDocument();
    expect(screen.getByRole("progressbar")).toHaveAttribute("value", "50");
    expect(fetchMock).toHaveBeenLastCalledWith("/api/tasks/2", expect.objectContaining({ method: "DELETE" }));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-031
  it("prepends a new task without discarding existing tasks", async () => {
    const old = createTaskFixture({ id: 1, title: "Existing completed", status: "done" });
    const created = createTaskFixture({ id: 2, title: "New task", description: "" });
    const { user, fetchMock } = await renderTasks([old]);
    fetchMock.mockResolvedValueOnce(Response.json(created, { status: 201 }));

    await user.click(screen.getByRole("button", { name: /new task/i }));
    const form = editor("Create task");
    await user.type(form.getByRole("textbox", { name: "Title" }), "New task");
    await user.click(form.getByRole("button", { name: "Save task" }));

    expect(await screen.findByText("Task created.")).toBeInTheDocument();
    expect(screen.getAllByRole("listitem").map(row => within(row).getByRole("heading").textContent))
      .toEqual(["New task", "Existing completed"]);
    expect(screen.getByRole("checkbox", { name: "Complete Existing completed" })).toBeChecked();
    expect(screen.getByText("1 of 2 tasks completed")).toBeInTheDocument();
    expectLastWrite("POST", "/api/tasks", {
      title: "New task", description: "", status: "todo", priority: "medium", due_date: null,
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  // CT-032
  it("renders the correct status and priority labels in each task row", async () => {
    const tasks = [
      createTaskFixture({ id: 1, title: "First task", status: "todo", priority: "low" }),
      createTaskFixture({ id: 2, title: "Second task", status: "in_progress", priority: "medium" }),
      createTaskFixture({ id: 3, title: "Third task", status: "done", priority: "high" }),
    ];
    await renderTasks(tasks);

    const rows = screen.getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    const expected = [
      { title: "First task", status: "To do", priority: "Low priority" },
      { title: "Second task", status: "In progress", priority: "Medium priority" },
      { title: "Third task", status: "Done", priority: "High priority" },
    ];
    for (const [index, item] of expected.entries()) {
      const row = within(rows[index]);
      expect(row.getByRole("heading", { name: item.title })).toBeInTheDocument();
      expect(row.getByText(item.status, { exact: true })).toBeVisible();
      expect(row.getByText(item.priority, { exact: true })).toBeVisible();
    }
  });
});
