import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, vi, it } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
it("reports global totals and daily overflow across New Year", async () => {
  const user = userEvent.setup();
  const tasks = Array.from({ length: 10 }, (_, i) =>
    task({
      id: i + 1,
      priority: "high",
      due_date:
        i < 5
          ? "2026-12-31"
          : ["2027-01-06", "2027-01-07", "2026-12-01", null, "2026-12-31"][
              i - 5
            ],
      status: i === 9 ? "done" : i === 5 ? "in_progress" : "todo",
    }),
  );
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(tasks));
  render(<Dashboard />);
  await screen.findByText("1 of 10 tasks completed");
  await user.click(screen.getByRole("button", { name: "Analytics" }));
  const view = within(
    screen.getByRole("region", { name: "Workspace analytics" }),
  );
  for (const text of [
    "6 of 28 weekly slots",
    "21%",
    "1 high priority",
    "Tasks above daily limits · 1",
    "9 open tasks",
    "1 of 10 tasks",
  ])
    expect(view.getByText(text)).toBeVisible();
  expect(view.getAllByRole("listitem")).toHaveLength(7);
  await user.click(screen.getByRole("button", { name: "High 10" }));
  expect(screen.getByRole("heading", { name: "All Tasks" })).toHaveFocus();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("distinguishes an empty collection from loading and an API error", async () => {
  const user = userEvent.setup();
  let finish!: (r: Response) => void;
  vi.mocked(fetch)
    .mockReturnValueOnce(
      new Promise((r) => {
        finish = r;
      }),
    )
    .mockResolvedValueOnce(Response.json([]));
  render(<Dashboard />);
  await user.click(screen.getByRole("button", { name: "Analytics" }));
  expect(screen.getByText("Loading analytics…")).toBeVisible();
  finish(Response.json({ detail: "Offline" }, { status: 500 }));
  expect(
    await screen.findByText(/Unable to confirm workspace metrics/),
  ).toBeVisible();
  await user.click(screen.getByRole("button", { name: "Refresh" }));
  expect(screen.getByText("0 of 28 weekly slots")).toBeVisible();
  expect(screen.getByText(/Create a task to start/)).toBeVisible();
});
it("navigates from Overview and Today, shares capacity and prefills the chosen day", async () => {
  const user = userEvent.setup();
  const a = task({ title: "Draft", due_date: "2027-01-08", priority: "low" });
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json([
      a,
      task({ id: 2, title: "Waiting", status: "in_progress" }),
    ]),
  );
  render(<Dashboard />);
  const click = (name: string) =>
    user.click(screen.getByRole("button", { name }));
  await screen.findByText("0 of 2 tasks completed");
  await click("Add for today");
  expect(screen.getByLabelText("Due date")).toHaveValue("2026-12-31");
  await click("Cancel");
  await click("Plan upcoming week");
  expect(screen.getByRole("heading", { name: "Upcoming" })).toHaveFocus();
  await click("Today 0");
  await click("View analytics");
  const view = within(
    screen.getByRole("region", { name: "Workspace analytics" }),
  );
  const hit = (name: string | RegExp) =>
    user.click(view.getByRole("button", { name }));
  await hit("Next week");
  await user.selectOptions(view.getByLabelText("Daily limit"), "1");
  expect(view.getByText("1 of 7 weekly slots")).toBeVisible();
  await hit(/^Capacity used/);
  expect(within(screen.getByRole("dialog")).getByText("Draft")).toBeVisible();
  await click("Close");
  await hit("Low 1");
  await click("Close");
  await hit("In progress");
  expect(within(screen.getByRole("dialog")).getByText(/No date/)).toBeVisible();
  await click("Close");
  await hit("No due date · 1");
  await click("Close");
  await hit(/^Completion/);
  expect(screen.getByText("No matching tasks")).toBeVisible();
  await click("Close");
  await user.click(view.getAllByRole("listitem")[1].querySelector("button")!);
  await hit("Add task on 2027-01-08");
  expect(screen.getByLabelText("Due date")).toHaveValue("2027-01-08");
  await click("Cancel");
  await hit("Previous week");
  await hit("Next week");
  await hit("Today");
  await hit("Smart Balance");
  await click("Cancel");
  expect(view.getByText("Smart Balance")).toHaveFocus();
  await click("Upcoming 1");
  expect(screen.getByLabelText("Daily task limit")).toHaveValue("1");
});
