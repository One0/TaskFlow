import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const data = [
  task({ id: 3, title: "Third", due_date: "2026-12-30" }),
  task({ id: 2, title: "Second", due_date: "2026-12-30", priority: "high" }),
  task({
    id: 9,
    title: "First",
    status: "in_progress",
    due_date: "2026-11-30",
  }),
  task({ id: 4, title: "Finished", status: "done", due_date: "2025-01-01" }),
  task({ id: 5, title: "Today item", due_date: "2026-12-31" }),
  task({ id: 6, title: "Later", due_date: "2027-01-01" }),
  task({ id: 7, title: "No deadline" }),
];
async function setup() {
  const user = userEvent.setup();
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(data));
  render(<Dashboard />);
  const trigger = await screen.findByRole("button", {
    name: "Review overdue · 3",
  });
  await user.click(screen.getByRole("button", { name: "High 1" }));
  await user.click(trigger);
  const dialog = screen.getByRole("dialog");
  const ui = within(dialog);
  const button = (name: string) => ui.getByRole("button", { name });
  const escape = () =>
    fireEvent(dialog, new Event("cancel", { cancelable: true }));
  return { user, ui, trigger, button, escape };
}
it("reviews the full overdue group, previews changes only and restores filters and focus", async () => {
  const { user, ui, trigger, button, escape } = await setup();
  const rows = ui.getAllByRole("listitem");
  expect(rows).toHaveLength(3);
  expect(ui.getByRole("group", { name: "First" })).toBeVisible();
  ["First", "Second", "Third"].forEach((name, i) =>
    expect(rows[i]).toHaveTextContent(name),
  );
  expect(button("Preview plan")).toBeDisabled();
  expect(screen.getByRole("button", { name: "Due Now" })).toBeDisabled();
  await user.click(within(rows[1]).getByText("Tomorrow"));
  await user.click(within(rows[0]).getByText("Today"));
  expect(ui.getByRole("status")).toHaveTextContent("2 planned · 1 unchanged");
  await user.click(button("Preview plan"));
  expect(ui.getByRole("heading")).toHaveFocus();
  expect(ui.queryByText("Third")).toBeNull();
  expect(ui.getAllByRole("listitem")[0]).toHaveTextContent("From 2026-11-30");
  expect(ui.getByText("To 2027-01-01")).toBeVisible();
  escape();
  expect(ui.getByLabelText("New date for First")).toHaveValue("2026-12-31");
  await user.click(button("Preview plan"));
  await user.click(button("Edit draft"));
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  await user.click(button("Discard draft"));
  expect(ui.getByLabelText("New date for Second")).toHaveValue("2027-01-01");
  escape();
  expect(confirm).toHaveBeenCalledTimes(2);
  confirm.mockRestore();
  expect(trigger).toHaveFocus();
  expect(screen.queryByText("First")).toBeNull();
  expect(screen.getByText("Second")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("validates custom dates across midnight and resets a row without writes", async () => {
  const { user, ui, button, escape } = await setup();
  const field = ui.getByLabelText("New date for First");
  const set = (value: string) => fireEvent.change(field, { target: { value } });
  set("2026-12-31");
  expect(button("Preview plan")).toBeEnabled();
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(ui.getByRole("alert")).toBeVisible();
  expect(field).toHaveAttribute("aria-invalid", "true");
  expect(button("Preview plan")).toBeDisabled();
  expect(ui.getAllByRole("listitem")).toHaveLength(4);
  set("2027-01-02");
  expect(ui.queryByRole("alert")).toBeNull();
  await user.click(within(ui.getAllByRole("listitem")[0]).getByText("Reset"));
  expect(field).toHaveValue("");
  escape();
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("cancels a clean draft without confirmation", async () => {
  const { user, button } = await setup();
  await user.click(button("Cancel"));
  expect(screen.queryByRole("dialog")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("keeps markup-like titles inert in both review and preview", async () => {
  const title = '<img src=x onerror="alert(1)">';
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json([task({ title, due_date: "2026-12-01" })]),
  );
  const user = userEvent.setup();
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Review overdue · 1" }),
  );
  const ui = within(screen.getByRole("dialog"));
  expect(ui.getByText(title)).toBeVisible();
  expect(ui.queryByRole("img")).toBeNull();
  await user.click(ui.getByRole("button", { name: "Today" }));
  await user.click(ui.getByRole("button", { name: "Preview plan" }));
  expect(ui.getByText(title)).toBeVisible();
  expect(ui.queryByRole("img")).toBeNull();
  expect(fetch).toHaveBeenCalledTimes(1);
});
