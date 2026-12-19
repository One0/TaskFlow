import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";

// jsdom lacks the modal methods. Browser tests exercise the real top layer.
beforeEach(() => {
  Object.defineProperties(HTMLDialogElement.prototype, {
    showModal: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = true;
      },
    },
    close: {
      configurable: true,
      value(this: HTMLDialogElement) {
        this.open = false;
      },
    },
  });
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(2026, 11, 31, 12));
});
afterEach(() => {
  Reflect.deleteProperty(HTMLDialogElement.prototype, "showModal");
  Reflect.deleteProperty(HTMLDialogElement.prototype, "close");
  vi.useRealTimers();
});
const row = task({ title: "Review", due_date: "2026-12-30", priority: "high" });
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const trigger = () => button("Reschedule Review");
const dialog = () => screen.getByRole("dialog", { name: "Reschedule" });
async function setup(items = [row]) {
  const user = userEvent.setup();
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(items));
  render(<Dashboard />);
  await screen.findByRole("button", { name: "Reschedule Review" });
  return user;
}

it("shows load across filters, handles rollover and cancels without a request", async () => {
  const user = await setup([
    row,
    task({ id: 2, due_date: "2027-01-01" }),
    task({ id: 3, status: "done", due_date: "2027-01-01" }),
  ]);
  await user.click(button("High 1"));
  await user.click(trigger());
  expect(within(dialog()).getByText("Review")).toBeVisible();
  expect(button(/^Tomorrow/)).toHaveTextContent("1 open");
  expect(button(/^In a week/)).toHaveTextContent("2027-01-07");
  expect(button("Apply date")).toBeDisabled();
  expect(button("Due Now")).toBeDisabled();
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(
    within(dialog()).getByRole("button", { name: /^Today/ }),
  ).toHaveTextContent("1 open");
  expect(button(/^In a week/)).toHaveTextContent("2027-01-08");
  fireEvent(dialog(), new Event("cancel", { cancelable: true }));
  expect(trigger()).toHaveFocus();
  expect(fetch).toHaveBeenCalledTimes(1);
});

it.each([
  ["Today", "2026-12-31"],
  ["Tomorrow", "2027-01-01"],
  ["In a week", "2027-01-07"],
  ["Remove date", null],
] as const)("saves %s and restores focus", async (label, date) => {
  const user = await setup([row, task({ id: 2, title: "Unchanged" })]);
  await user.click(trigger());
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(row))
    .mockResolvedValueOnce(Response.json({ ...row, due_date: date }));
  await user.click(
    within(dialog()).getByRole("button", { name: new RegExp("^" + label) }),
  );
  expect(
    await screen.findByText(
      date ? "Due date updated to " + date + "." : "Due date removed.",
    ),
  ).toBeVisible();
  expect(trigger()).toHaveFocus();
  expect(trigger()).toHaveTextContent(date ?? "No date");
  expect(button("Reschedule Unchanged")).toBeVisible();
  expect(screen.queryByRole("dialog")).toBeNull();
});

it("keeps a custom date on failure and blocks duplicate submits or dismissal during a retry", async () => {
  const user = await setup();
  await user.click(trigger());
  const input = screen.getByLabelText("Custom date");
  fireEvent.change(input, { target: { value: "2027-03-01" } });
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(row))
    .mockRejectedValueOnce(new Error("Unavailable"));
  await user.click(button("Apply date"));
  expect(await screen.findByRole("alert")).toHaveTextContent("Unavailable");
  expect(input).toHaveValue("2027-03-01");
  expect(trigger()).toHaveTextContent("2026-12-30");
  let resolve!: (response: Response) => void;
  const pending = new Promise<Response>((r) => {
    resolve = r;
  });
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(row))
    .mockReturnValueOnce(pending);
  await user.click(button("Apply date"));
  expect(button("Cancel")).toBeDisabled();
  fireEvent.submit(input.closest("form")!);
  fireEvent(dialog(), new Event("cancel", { cancelable: true }));
  expect(screen.getByText("Saving date…")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(5);
  await act(async () =>
    resolve(Response.json({ ...row, due_date: "2027-03-01" })),
  );
  expect(trigger()).toHaveTextContent("2027-03-01");
});

it("supports undated tasks, an unknown failure and the Cancel button", async () => {
  const user = await setup([{ ...row, due_date: null }]);
  await user.click(trigger());
  expect(button("Remove date")).toBeDisabled();
  expect(button("Apply date")).toBeDisabled();
  vi.mocked(fetch).mockRejectedValueOnce(null);
  await user.click(within(dialog()).getByRole("button", { name: /^Today/ }));
  expect(await screen.findByRole("alert")).toHaveTextContent(
    "Could not change the due date.",
  );
  await user.click(button("Cancel"));
  expect(trigger()).toHaveFocus();
});

it("moves focus to the heading when the task leaves Due Now", async () => {
  const user = await setup();
  await user.click(button("Due Now"));
  await user.click(trigger());
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(row))
    .mockResolvedValueOnce(Response.json({ ...row, due_date: "2027-01-01" }));
  await user.click(button(/^Tomorrow/));
  expect(await screen.findByText("Nothing due right now")).toBeVisible();
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});
