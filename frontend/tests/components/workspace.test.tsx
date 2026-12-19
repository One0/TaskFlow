import {
  act,
  render,
  renderHook,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { useLocalDay } from "@/components/dashboard/use-local-day";
import { calendarDay } from "@/lib/workspace";
import { createTaskFixture as task } from "../fixtures/tasks";

const button = (name: string) => screen.getByRole("button", { name });
async function openWorkspace() {
  const user = userEvent.setup();
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json([
      task({
        id: 1,
        title: "Ship",
        priority: "high",
        due_date: calendarDay(new Date()),
      }),
      task({ id: 2, title: "Review", due_date: "2001-01-01" }),
      task({ id: 3, title: "Plan", due_date: "2099-12-31" }),
      task({ id: 4, title: "Archive", status: "done" }),
    ]),
  );
  render(<Dashboard />);
  await screen.findByRole("heading", { name: "Ship" });
  return user;
}

it("switches all destinations locally, resets search and keeps global counts", async () => {
  const user = await openWorkspace();
  const nav = within(screen.getByRole("navigation", { name: "Workspace" }));
  await user.type(
    screen.getByRole("textbox", { name: "Search tasks" }),
    "missing",
  );
  for (const [name, title] of [
    ["Overdue 1", "Review"],
    ["Upcoming 1", "Plan"],
    ["Today 1", "Ship"],
    ["Completed 1", "Archive"],
  ]) {
    await user.click(nav.getByRole("button", { name }));
    expect(button(name)).toHaveAttribute("aria-current", "page");
    expect(screen.getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("heading", { name: title })).toBeVisible();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  }
  await user.click(button("All Tasks 4"));
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  await user.click(button("Overview"));
  expect(screen.getByRole("progressbar")).toHaveValue(25);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("synchronizes priority shortcuts with the existing selector and keeps a draft", async () => {
  const user = await openWorkspace();
  await user.click(button("+ New task"));
  await user.type(screen.getByRole("textbox", { name: "Title" }), "Pending");
  await user.click(button("High 1"));
  expect(button("High 1")).toHaveAttribute("aria-pressed", "true");
  expect(
    screen.getByRole("combobox", { name: "Filter by priority" }),
  ).toHaveValue("high");
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  await user.click(button("High 1"));
  expect(screen.getAllByRole("listitem")).toHaveLength(4);
  await user.click(button("Upcoming 1"));
  expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue("Pending");
  expect(button("High 0")).toBeVisible();
});

it("closes navigation with Escape and focuses the selected heading", async () => {
  const user = await openWorkspace();
  const menu = button("Menu");
  await user.click(menu);
  await user.tab();
  await user.keyboard("{Escape}");
  expect(menu).toHaveFocus();
  expect(menu).toHaveAttribute("aria-expanded", "false");
  await user.click(menu);
  await user.click(button("Today 1"));
  expect(screen.getByRole("heading", { name: "Today" })).toHaveFocus();
  expect(menu).toHaveAttribute("aria-expanded", "false");
});

it("rolls over at local midnight and recovers after a suspended tab", () => {
  vi.useFakeTimers();
  try {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59, 59));
    const hook = renderHook(useLocalDay);
    expect(hook.result.current).toBe("2026-12-31");
    act(() => vi.advanceTimersByTime(1000));
    expect(hook.result.current).toBe("2027-01-01");
    vi.setSystemTime(new Date(2027, 2, 28, 12));
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(hook.result.current).toBe("2027-03-28");
    hook.unmount();
    expect(vi.getTimerCount()).toBe(0);
  } finally {
    vi.useRealTimers();
  }
});
