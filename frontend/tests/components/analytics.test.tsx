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
