import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const today = "2026-12-31";
const tomorrow = "2027-01-01";
const a = task({ title: "Write", due_date: today });
const b = task({
  id: 2,
  title: "Review",
  status: "in_progress",
  due_date: today,
});
const c = task({ id: 3, title: "Ship", status: "done", due_date: today });
const d = task({ id: 4, title: "Later", due_date: tomorrow });
const button = (name: string) => screen.getByRole("button", { name });
const reply = (value: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(value));
async function start(rows = [a, b, c, d]) {
  const user = userEvent.setup();
  reply(rows);
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", {
      name: "Today " + rows.filter((t) => t.due_date === today).length,
    }),
  );
  return user;
}
it("keeps daily totals independent of combined filters and restores focus on reset", async () => {
  const user = await start();
  expect(screen.getByText("Thursday, December 31, 2026")).toHaveAttribute(
    "datetime",
    today,
  );
  expect(screen.getByText("33%")).toBeVisible();
  expect(screen.getByText("1 of 3 completed")).toBeVisible();
  expect(screen.queryByText("Later")).toBeNull();
  const select = screen.getByLabelText("Filter by status");
  await user.click(button("In progress 1"));
  expect(select).toHaveValue("in_progress");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  await user.click(button("In progress 1"));
  expect(select).toHaveValue("all");
  await user.selectOptions(select, "done");
  expect(button("Done 1")).toHaveAttribute("aria-pressed", "true");
  await user.type(screen.getByLabelText("Search tasks"), "Write");
  expect(screen.getByText("No matching tasks")).toBeVisible();
  expect(screen.getByText("1 of 3 completed")).toBeVisible();
  await user.click(button("Clear filters"));
  expect(screen.getByRole("heading", { name: "Today" })).toHaveFocus();
  expect(screen.getAllByRole("listitem")).toHaveLength(3);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("prefills only a new Today draft, preserves it over midnight and respects a cleared date", async () => {
  const user = await start([]);
  expect(screen.getByText("Nothing scheduled for today")).toBeVisible();
  await user.click(button("Add task for today"));
  const date = screen.getByLabelText("Due date");
  expect(screen.getByLabelText("Title")).toHaveFocus();
  expect(date).toHaveValue(today);
  vi.setSystemTime(new Date(2027, 0, 1, 0, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(date).toHaveValue(today);
  await user.click(button("Cancel"));
  await user.click(button("+ New task"));
  expect(screen.getByLabelText("Due date")).toHaveValue(tomorrow);
  await user.clear(screen.getByLabelText("Due date"));
  await user.type(screen.getByLabelText("Title"), "Write");
  reply({ ...a, due_date: null });
  await user.click(button("Save task"));
  expect(
    JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body)).due_date,
  ).toBeNull();
  expect(button("Today 0")).toBeVisible();
  await user.click(button("All Tasks 1"));
  await user.click(button("+ New task"));
  expect(screen.getByLabelText("Due date")).toHaveValue("");
});
it("rolls the whole view forward after tab resume and preserves existing dates during edits", async () => {
  const user = await start([a, d]);
  await user.click(button("Edit Write"));
  vi.setSystemTime(new Date(2027, 0, 1, 0, 1));
  act(() => document.dispatchEvent(new Event("visibilitychange")));
  expect(screen.getByText("Friday, January 1, 2027")).toBeVisible();
  expect(screen.getByText("Later")).toBeVisible();
  expect(screen.queryByRole("heading", { name: "Write" })).toBeNull();
  expect(screen.getByLabelText("Due date")).toHaveValue(today);
  await user.click(button("Cancel"));
  await user.click(button("Due Now"));
  expect(screen.queryByRole("region", { name: "Daily progress" })).toBeNull();
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  await user.click(button("Due Now"));
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("keeps completed rows and updates the daily summary only after successful writes", async () => {
  const user = await start([a]);
  const checkbox = screen.getByRole("checkbox");
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(checkbox);
  expect(screen.getByText("0 of 1 completed")).toBeVisible();
  reply({ ...a, status: "done" });
  await user.click(checkbox);
  expect(screen.getByText("All tasks for today are complete.")).toBeVisible();
  expect(checkbox).toBeChecked();
  reply(a);
  await user.click(checkbox);
  expect(checkbox).not.toBeChecked();
  expect(screen.getByText("0 of 1 completed")).toBeVisible();
});
it("never reports an empty day for a failed list request and recovers on refresh", async () => {
  const user = userEvent.setup();
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  render(<Dashboard />);
  await user.click(await screen.findByRole("button", { name: "Today 0" }));
  expect(screen.getByText(/Unable to confirm today/)).toBeVisible();
  expect(screen.queryByText("Nothing scheduled for today")).toBeNull();
  reply([a]);
  await user.click(button("Refresh"));
  expect(screen.getByText("0 of 1 completed")).toBeVisible();
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(button("Refresh"));
  expect(screen.getByText("Write")).toBeVisible();
  expect(screen.getByText(/Unable to confirm today/)).toBeVisible();
});
