import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const first = "2027-01-01",
  second = "2027-01-02";
const a = task({ title: "Write", due_date: first, priority: "low" });
const b = task({ id: 2, title: "Review", due_date: first, priority: "high" });
const button = (name: string) => screen.getByRole("button", { name });
const reply = (value: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(value));
async function start(rows = [a, b]) {
  const user = userEvent.setup();
  reply(rows);
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Upcoming " + rows.length }),
  );
  return user;
}
it("counts the whole range independently of filters", async () => {
  const user = await start([a, b, task({ id: 3, due_date: "2027-01-08" })]);
  const load = within(screen.getByRole("region", { name: "Weekly workload" }));
  expect(load.getByRole("status")).toHaveTextContent(
    "2 open · All days within limit",
  );
  await user.click(button("High 1"));
  await user.selectOptions(load.getByLabelText("Daily task limit"), "1");
  expect(load.getByRole("status")).toHaveTextContent(
    "2 open · Over limit: 2027-01-01 (+1)",
  );
});
it("navigates adjacent weeks, seeds drafts and restores the entire timeline", async () => {
  const user = await start([
    a,
    b,
    task({ id: 3, title: "Later", due_date: "2027-01-08" }),
  ]);
  await user.click(button("Week"));
  expect(button("Previous week")).toBeDisabled();
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  expect(screen.getAllByText("Free day")).toHaveLength(6);
  await user.click(button("Edit Write"));
  expect(screen.getByLabelText("Title")).toHaveValue("Write");
  await user.click(button("Cancel"));
  await user.click(button("High 1"));
  await user.click(button("Next week"));
  expect(screen.getByText("Filtered out")).toBeVisible();
  await user.click(button("Add task for 2027-01-12"));
  expect(screen.getByLabelText("Due date")).toHaveValue("2027-01-12");
  await user.click(button("Cancel"));
  await user.click(button("Previous week"));
  await user.click(button("Next week"));
  await user.click(button("+ New task"));
  expect(screen.getByLabelText("Due date")).toHaveValue("2027-01-08");
  await user.click(button("Cancel"));
  await user.click(button("Next 7 days"));
  expect(button("Previous week")).toBeDisabled();
  await user.click(button("Timeline"));
  expect(screen.getByRole("heading", { name: "Review" })).toBeVisible();
});
it("requires confirmation for an internal drop and restores keyboard focus", async () => {
  const user = await start();
  await user.click(button("Week"));
  const move = button("Move Write");
  const lane = (name: string) => screen.getByRole("region", { name });
  const dataTransfer = { setData: vi.fn() };
  fireEvent.dragOver(lane(second));
  fireEvent.drop(lane(second));
  fireEvent.dragStart(move, { dataTransfer });
  fireEvent.drop(lane(first));
  expect(screen.queryByRole("dialog")).toBeNull();
  fireEvent.dragStart(move, { dataTransfer });
  fireEvent.dragOver(lane(second));
  expect(lane(second)).toHaveAttribute("data-active", "yes");
  fireEvent.drop(lane(second));
  fireEvent.dragEnd(move);
  expect(screen.getByLabelText("Custom date")).toHaveValue(second);
  expect(fetch).toHaveBeenCalledTimes(1);
  await user.click(button("Cancel"));
  expect(move).toHaveFocus();
  await user.keyboard("{Enter}");
  expect(screen.getByLabelText("Custom date")).toHaveValue(first);
  fireEvent.change(screen.getByLabelText("Custom date"), {
    target: { value: second },
  });
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(button("Apply date"));
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  expect(lane(first)).toContainElement(move);
  reply(a);
  reply({ ...a, due_date: second });
  await user.click(button("Apply date"));
  expect(lane(second)).toContainElement(button("Move Write"));
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});
