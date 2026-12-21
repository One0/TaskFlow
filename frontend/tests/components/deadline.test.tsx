import { act, render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { DeadlineIndicator } from "@/components/dashboard/deadline-indicator";
import { createTaskFixture as task } from "../fixtures/tasks";

it.each([
  ["2026-12-17", "2 days late"],
  ["2026-12-19", "Today"],
  ["2026-12-20", "Tomorrow"],
  ["2026-12-30", "Upcoming"],
  [null, "No date"],
] as const)(
  "shows a readable cue for %s without relying on color",
  (due_date, label) => {
    const { container } = render(
      <DeadlineIndicator task={task({ due_date })} today="2026-12-19" />,
    );
    expect(screen.getByText(label)).toBeVisible();
    expect(container.querySelector("svg")).toHaveAttribute(
      "aria-hidden",
      "true",
    );
    if (due_date)
      expect(screen.getByText("Due " + due_date)).toHaveAttribute(
        "datetime",
        due_date,
      );
    else expect(container.querySelector("time")).toBeNull();
  },
);

it("keeps the original date on completion and restores urgency on reopen", () => {
  const original = task({ due_date: "2026-12-18" });
  const row = <DeadlineIndicator task={original} today="2026-12-19" />;
  const { rerender, container } = render(row);
  expect(screen.getByText("1 day late")).toBeVisible();
  rerender(
    <DeadlineIndicator
      task={{ ...original, status: "done" }}
      today="2026-12-19"
    />,
  );
  expect(screen.getByText("Due 2026-12-18")).toBeVisible();
  expect(container.querySelector("svg")).toBeNull();
  expect(screen.queryByText("1 day late")).toBeNull();
  rerender(row);
  expect(screen.getByText("1 day late")).toBeVisible();
});

it("refreshes the badge and sidebar together after a suspended tab crosses midnight", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json([task({ due_date: "2026-12-31" })]),
    );
    render(<Dashboard />);
    await screen.findByText("Today", { selector: "[data-deadline] span" });
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1));
    act(() => window.dispatchEvent(new Event("focus")));
    expect(screen.getByText("1 day late")).toBeVisible();
    expect(screen.getByRole("button", { name: "Overdue 1" })).toBeVisible();
    expect(fetch).toHaveBeenCalledTimes(1);
  } finally {
    vi.useRealTimers();
  }
});
