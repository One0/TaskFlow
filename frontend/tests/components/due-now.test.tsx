import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { calendarDay } from "@/lib/workspace";
import { createTaskFixture as task } from "../fixtures/tasks";

const button = (name: string) => screen.getByRole("button", { name });
const toggle = () => button("Due Now");
const combo = (name: string) => screen.getByRole("combobox", { name });
const titles = () =>
  screen
    .queryAllByRole("listitem")
    .map((row) => within(row).getByRole("heading").textContent);
function rows() {
  const today = calendarDay(new Date());
  return [
    task({ id: 1, title: "Fix zoom", priority: "high", due_date: today }),
    task({
      id: 2,
      title: "Fix audio",
      priority: "high",
      due_date: "2001-01-01",
      status: "in_progress",
    }),
    task({ id: 3, title: "Fix closed", status: "done", due_date: today }),
    task({ id: 4, title: "Later", due_date: "2099-12-31" }),
    task({ id: 5, title: "Unscheduled" }),
    task({ id: 6, title: "Low", priority: "low", due_date: today }),
  ];
}
async function setup(items = rows()) {
  const user = userEvent.setup();
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(items));
  render(<Dashboard />);
  await screen.findByText(items[0].title);
  return user;
}
it("temporarily replaces a destination and preserves filters, sort and full counts", async () => {
  const user = await setup();
  await user.click(button("Upcoming 1"));
  await user.selectOptions(combo("Sort tasks"), "az");
  await user.type(screen.getByRole("textbox", { name: "Search tasks" }), "fix");
  await user.selectOptions(combo("Filter by priority"), "high");
  await user.click(toggle());
  expect(titles()).toEqual(["Fix audio", "Fix zoom"]);
  expect(button("High 2")).toBeVisible();
  expect(button("Today 3")).toBeVisible();
  expect(button("Upcoming 1")).not.toHaveAttribute("aria-current");
  await user.selectOptions(combo("Filter by status"), "in_progress");
  expect(titles()).toEqual(["Fix audio"]);
  await user.click(toggle());
  expect(button("Upcoming 1")).toHaveAttribute("aria-current", "page");
  expect(combo("Sort tasks")).toHaveValue("az");
  expect(combo("Filter by status")).toHaveValue("in_progress");
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("clears a filtered-empty result and exits focus on navigation", async () => {
  const user = await setup();
  await user.click(toggle());
  await user.selectOptions(combo("Filter by status"), "done");
  expect(screen.getByText("No matching tasks")).toBeVisible();
  await user.click(button("Clear filters"));
  expect(titles()).toEqual(["Fix zoom", "Fix audio", "Low"]);
  await user.click(button("Today 3"));
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
  expect(titles()).toContain("Fix closed");
});

it("keeps a failed completion visible, then exits a truly empty scope", async () => {
  const first = rows()[0];
  const user = await setup([first]);
  await user.click(toggle());
  const complete = () =>
    screen.getByRole("checkbox", { name: "Complete Fix zoom" });
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(complete());
  expect(await screen.findByRole("alert")).toHaveTextContent("Offline");
  expect(complete()).not.toBeChecked();
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({ ...first, status: "done" }),
  );
  await user.click(complete());
  expect(await screen.findByText("Nothing due right now")).toBeVisible();
  await user.click(button("Back to Overview"));
  expect(complete()).toBeChecked();
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});

it("does not claim the workspace is clear if loading failed", async () => {
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Network error"));
  render(<Dashboard />);
  expect(toggle()).toBeDisabled();
  await screen.findByRole("alert");
  fireEvent.click(toggle());
  expect(screen.getByText("Unable to confirm deadlines")).toBeVisible();
});

it("supports unmodified F, opt-out, keyboard focus and cleanup", async () => {
  const user = await setup();
  expect(toggle()).toHaveAttribute("aria-keyshortcuts", "F");
  for (const opt of [
    { repeat: true },
    { isComposing: true },
    { ctrlKey: true },
    { metaKey: true },
    { shiftKey: true },
    { altKey: true },
  ]) {
    fireEvent.keyDown(document.body, { key: "f", ...opt });
    expect(toggle()).toHaveAttribute("aria-pressed", "false");
  }
  const prevented = new KeyboardEvent("keydown", {
    key: "f",
    bubbles: true,
    cancelable: true,
  });
  prevented.preventDefault();
  fireEvent(document.body, prevented);
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
  fireEvent.keyDown(document, { key: "F" });
  expect(toggle()).toHaveFocus();
  expect(toggle()).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("checkbox", { name: "F shortcut" }));
  expect(toggle()).not.toHaveAttribute("aria-keyshortcuts");
  fireEvent.keyDown(document.body, { key: "f" });
  expect(toggle()).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("checkbox", { name: "F shortcut" }));
  fireEvent.keyDown(document.body, { key: "f" });
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
});

it("does not intercept typing, selects, rich text or open drafts", async () => {
  const user = await setup();
  await user.type(screen.getByRole("textbox", { name: "Search tasks" }), "f");
  fireEvent.keyDown(combo("Sort tasks"), { key: "f" });
  const rich = document.createElement("div");
  rich.setAttribute("contenteditable", "true");
  document.body.append(rich);
  fireEvent.keyDown(rich, { key: "f" });
  rich.remove();
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
  await user.click(button("+ New task"));
  fireEvent.keyDown(document.body, { key: "f" });
  expect(toggle()).toBeDisabled();
  expect(toggle()).toHaveAttribute("aria-pressed", "false");
});

it("updates after local midnight and refresh without leaving focus", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  try {
    vi.setSystemTime(new Date(2026, 11, 31, 23, 59));
    const future = task({ title: "January", due_date: "2027-01-01" });
    await setup([future]);
    fireEvent.click(toggle());
    expect(titles()).toEqual([]);
    vi.setSystemTime(new Date(2027, 0, 1, 0, 1));
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    expect(titles()).toEqual(["January"]);
    expect(fetch).toHaveBeenCalledTimes(1);
    vi.mocked(fetch).mockResolvedValueOnce(Response.json([]));
    fireEvent.click(button("Refresh"));
    await screen.findByText("Nothing due right now");
    expect(toggle()).toHaveAttribute("aria-pressed", "true");
  } finally {
    vi.useRealTimers();
  }
});
