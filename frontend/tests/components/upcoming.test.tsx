import { act, render, screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const first = "2027-01-01",
  second = "2027-01-02";
const a = task({ title: "Zulu", due_date: first });
const b = task({ id: 2, title: "Alpha", priority: "high", due_date: first });
const c = task({ id: 3, title: "Beta", due_date: second });
const button = (name: string) => screen.getByRole("button", { name });
const reply = (value: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(value));
const titles = () =>
  screen
    .queryAllByRole("listitem")
    .map((row) => within(row).getByRole("heading").textContent);
async function start(rows = [c, a, b]) {
  const user = userEvent.setup();
  reply(rows);
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Upcoming " + rows.length }),
  );
  return user;
}
it("keeps the full summary while sorting within visible days and clearing filters", async () => {
  const user = await start();
  expect(titles()).toEqual(["Zulu", "Alpha", "Beta"]);
  expect(screen.getByText("3 open tasks · 2 scheduled days")).toBeVisible();
  const select = screen.getByLabelText("Sort tasks");
  await user.selectOptions(select, "az");
  expect(titles()).toEqual(["Alpha", "Zulu", "Beta"]);
  await user.click(button("High 1"));
  expect(titles()).toEqual(["Alpha"]);
  expect(screen.getByText("3 open tasks · 2 scheduled days")).toBeVisible();
  await user.type(screen.getByLabelText("Search tasks"), "no");
  expect(screen.getByText("No matching tasks")).toBeVisible();
  await user.click(button("Clear filters"));
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  expect(select).toHaveValue("az");
  expect(titles()).toEqual(["Alpha", "Zulu", "Beta"]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("temporarily suppresses date sort in the timeline and restores it in All Tasks", async () => {
  const user = await start([a, c]);
  await user.click(button("All Tasks 2"));
  const select = screen.getByLabelText("Sort tasks");
  for (const order of ["latest", "earliest"]) {
    await user.selectOptions(select, order);
    await user.click(button("Upcoming 2"));
    expect(select).toHaveValue("default");
    expect(within(select).getAllByRole("option")).toHaveLength(9);
    expect(titles()).toEqual(["Zulu", "Beta"]);
    await user.click(button("All Tasks 2"));
    expect(select).toHaveValue(order);
  }
});
it("seeds new drafts from the chosen day, including an empty timeline", async () => {
  const user = await start([]);
  await user.click(button("Add task for tomorrow"));
  expect(screen.getByLabelText("Due date")).toHaveValue(first);
  await user.click(button("Cancel"));
  await user.click(button("+ New task"));
  expect(screen.getByLabelText("Due date")).toHaveValue(first);
  await user.click(button("Cancel"));
  reply([c]);
  await user.click(button("Refresh"));
  await user.click(button("Add task for " + second));
  expect(screen.getByLabelText("Due date")).toHaveValue(second);
  expect(screen.getByLabelText("Title")).toHaveFocus();
});
it("retains a failed edit and moves only a confirmed task, then rolls over after sleep", async () => {
  const user = await start([a, c]);
  await user.click(button("Edit Beta"));
  fireEvent.change(screen.getByLabelText("Due date"), {
    target: { value: first },
  });
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(button("Save task"));
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  expect(button("Add task for " + second)).toBeDisabled();
  reply({ ...c, due_date: first });
  await user.click(button("Save task"));
  expect(
    screen.queryByRole("button", { name: "Add task for " + second }),
  ).toBeNull();
  expect(screen.getByText("2 open tasks · 1 scheduled day")).toBeVisible();
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(screen.getByText("No upcoming tasks")).toBeVisible();
  expect(button("Today 2")).toBeVisible();
});
it("distinguishes a failed list from an empty future and recovers", async () => {
  const user = userEvent.setup();
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  render(<Dashboard />);
  await user.click(await screen.findByRole("button", { name: "Upcoming 0" }));
  expect(screen.getByText(/Unable to confirm upcoming/)).toBeVisible();
  expect(screen.queryByText("No upcoming tasks")).toBeNull();
  reply([a]);
  await user.click(button("Refresh"));
  expect(screen.getByText("1 open task · 1 scheduled day")).toBeVisible();
  reply({ ...a, status: "done" });
  await user.click(screen.getByRole("checkbox"));
  expect(screen.getByText("No upcoming tasks")).toBeVisible();
});
