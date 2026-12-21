import { act, fireEvent, render, screen, within } from "@testing-library/react";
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
it("checks overrides, opts out, cancels and invalidates a preview at midnight", async () => {
  const user = await start([a, b, { ...a, id: 3, title: "Ship" }]);
  await user.click(button("Review suggestions"));
  expect(screen.getByText(/No feasible moves/)).toBeVisible();
  fireEvent(screen.getByRole("dialog"), new Event("cancel"));
  expect(button("Review suggestions")).toHaveFocus();
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  await user.click(button("High 1"));
  await user.click(button("Review suggestions"));
  expect(screen.getByLabelText("Destination for Write")).toHaveValue(
    "2027-01-04",
  );
  await user.selectOptions(
    screen.getByLabelText("Destination for Ship"),
    "2027-01-04",
  );
  expect(button("Apply 2 changes")).toBeDisabled();
  await user.click(screen.getByLabelText("Include Ship"));
  expect(button("Apply 1 change")).toBeEnabled();
  expect(screen.getByLabelText("Destination for Ship")).toBeDisabled();
  await user.click(screen.getByLabelText("Include Ship"));
  await user.click(screen.getByLabelText(/Skip weekend/));
  expect(screen.getByLabelText("Destination for Write")).toHaveValue(second);
  expect(button("Apply 2 changes")).toBeEnabled();
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(screen.getByText(/Day changed/)).toBeVisible();
  expect(button("Apply 2 changes")).toBeDisabled();
  await user.click(button("Cancel"));
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("applies a selected proposal, retries unconfirmed work and undoes both", async () => {
  const user = await start([a, b, { ...a, id: 3, title: "Ship" }]);
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  await user.click(button("Review suggestions"));
  const saved = { ...a, due_date: "2027-01-04" };
  const ship = { ...a, id: 3, title: "Ship" };
  const sent = { ...ship, due_date: "2027-01-05" };
  reply(a);
  reply(saved);
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(button("Apply 2 changes"));
  expect(await screen.findByText("Plan · 1 of 2 updated")).toHaveFocus();
  reply(ship);
  reply(sent);
  await user.click(button("Retry unconfirmed"));
  expect(await screen.findByText("Plan · 2 of 2 updated")).toBeVisible();
  await user.click(button("Review suggestions"));
  expect(screen.getByText(/Applying replaces/)).toBeVisible();
  await user.click(button("Cancel"));
  vi.spyOn(window, "confirm").mockReturnValue(true);
  reply(saved);
  reply(a);
  reply(sent);
  reply(ship);
  await user.click(button("Undo plan"));
  expect(await screen.findByText("Undo · 2 of 2 restored")).toBeVisible();
});
it("shows earlier destinations and applies only the included override", async () => {
  const due_date = "2027-01-07";
  const row = { ...a, due_date };
  const user = await start([
    row,
    { ...b, due_date },
    { ...row, id: 3, title: "Skip" },
  ]);
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  await user.click(button("Review suggestions"));
  await user.click(screen.getByLabelText("Include Skip"));
  await user.selectOptions(
    screen.getByLabelText("Destination for Write"),
    first,
  );
  expect(screen.getByText("1 selected · 0 later")).toBeVisible();
  reply(row);
  reply(a);
  await user.click(button("Apply 1 change"));
  expect(await screen.findByText("Plan · 1 of 1 updated")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(
    JSON.parse(String(vi.mocked(fetch).mock.calls[2][1]?.body)).due_date,
  ).toBe(first);
});
it("jumps from the unbounded timeline to the requested day even after browsing ahead", async () => {
  const user = await start();
  await user.click(button("Week"));
  await user.click(button("Next week"));
  await user.click(button("Timeline"));
  const jump = button("0 Sat 02 · Open 2027-01-02 · Limit 4");
  jump.focus();
  await user.keyboard("{Enter}");
  expect(screen.getByRole("region", { name: second })).toHaveFocus();
  expect(button("Week")).toHaveAttribute("aria-pressed", "true");
  await user.click(button("2 Fri 01 · Open 2027-01-01 · Limit 4"));
  expect(screen.getByRole("region", { name: first })).toHaveFocus();
});
it("offers weekend review when weekday capacity is exhausted", async () => {
  const user = await start([
    a,
    b,
    ...[4, 5, 6, 7].map((id) => task({ id, due_date: "2027-01-0" + id })),
  ]);
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  expect(button("Review suggestions")).toHaveAccessibleDescription(
    /Review weekend options/,
  );
});

it("previews overload and revises the chart when a suggestion is deselected", async () => {
  const user = await start([a,b]);
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  expect(screen.getByText("Friday is 1 over limit")).toBeVisible();
  expect(screen.getByText("Mon +1")).toBeVisible();
  await user.click(button("Review suggestions"));
  const preview = within(screen.getByRole("dialog"));
  expect(preview.getByText("2 → 1")).toBeVisible();
  await user.click(screen.getByLabelText("Include Write"));
  expect(preview.getByText("2 → 2")).toBeVisible();
  expect(preview.getByText("Days over limit: 1")).toBeVisible();
  await user.click(button("Close preview"));
  expect(button("Review suggestions")).toHaveFocus();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("summarizes multiple overloaded days and medium-priority moves", async () => {
  const user = await start([a,b,task({id:3,due_date:second}),task({id:4,due_date:second})]);
  await user.selectOptions(screen.getByLabelText("Daily task limit"), "1");
  expect(screen.getByText("2 days over limit")).toBeVisible();
  await user.click(button("Review suggestions"));
  expect(screen.getByText(/Medium priority · Sat/)).toBeVisible();
});
