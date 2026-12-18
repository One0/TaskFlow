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
    await user.clear(title);
    await user.type(title, "Discarded edit");
    await user.click(form.getByRole("button", { name: "Cancel" }));

    expect(screen.queryByRole("region", { name: "Edit task" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: task.title })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Discarded edit" })).not.toBeInTheDocument();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
