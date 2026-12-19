import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const today = "2026-12-31";
const a = task({ id: 1, title: "First", due_date: "2026-12-01" });
const b = task({ id: 2, title: "Second", due_date: "2026-12-02" });
const c = task({ id: 3, title: "Third", due_date: "2026-12-03" });
const other = task({ id: 4, title: "Booked", due_date: today });
const saved = { ...a, due_date: today, updated_at: "2026-12-31T12:00:00Z" };
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const reply = (data: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(data));
async function start(rows = [a, b, c, other]) {
  const user = userEvent.setup();
  reply(rows);
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", { name: /Review overdue/ }),
  );
  return user;
}
it("shows overload and dates beyond the horizon, then blocks an outdated preview after midnight", async () => {
  const user = await start();
  const ui = within(screen.getByRole("dialog"));
  await user.selectOptions(ui.getByLabelText("Daily limit"), "1");
  fireEvent.change(ui.getByLabelText("New date for First"), {
    target: { value: today },
  });
  fireEvent.change(ui.getByLabelText("New date for Second"), {
    target: { value: "2027-01-07" },
  });
  await user.click(button("Preview plan"));
  const chart = ui.getByRole("region", { name: "Seven-day capacity" });
  expect(chart.querySelectorAll("time")).toHaveLength(7);
  expect(chart).toHaveTextContent("1→2");
  expect(chart).toHaveTextContent("Over limit on 2026-12-31");
  expect(chart).toHaveTextContent("Changes beyond this week: 1");
  expect(button("Apply plan")).toBeEnabled();
  fireEvent.submit(button("Apply plan").closest("form")!);
  expect(fetch).toHaveBeenCalledTimes(1);
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(ui.getByText(/Day changed/)).toBeVisible();
  expect(button("Apply plan")).toBeDisabled();
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("locks writes, retries only unconfirmed rows and refuses to undo later edits", async () => {
  const user = await start();
  await user.click(button("Suggest dates"));
  await user.click(button("Preview plan"));
  let resolve!: (r: Response) => void;
  vi.mocked(fetch).mockReturnValueOnce(
    new Promise((r) => {
      resolve = r;
    }),
  );
  reply(saved);
  vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
  reply({ ...c, status: "done" });
  await user.click(button("Apply plan"));
  expect(button("Refresh")).toBeDisabled();
  expect(button("Due Now")).toBeDisabled();
  expect(screen.getByText(/Keep this page open/)).toBeVisible();
  await act(async () => resolve(Response.json(a)));
  expect(await screen.findByText("Plan · 1 of 3 updated")).toHaveFocus();
  expect(screen.getByText(/Changed elsewhere: 1/)).toBeVisible();
  expect(screen.getByText(/Not confirmed: 1/)).toBeVisible();
  reply(b);
  const savedB = { ...b, due_date: today };
  reply(savedB);
  await user.click(button("Retry unconfirmed"));
  expect(screen.getByText("Plan · 2 of 3 updated")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(7);
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValue(true);
  await user.click(button("Undo plan"));
  expect(fetch).toHaveBeenCalledTimes(7);
  reply({ ...saved, title: "Newer title" });
  reply(savedB);
  reply(b);
  await user.click(button("Undo plan"));
  expect(screen.getByText("Undo · 1 of 2 restored")).toBeVisible();
  expect(screen.getByText("Newer title")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(10);
  expect(screen.queryByText("Undo plan")).toBeNull();
  confirm.mockReturnValueOnce(false);
  await user.click(button("Dismiss results"));
  expect(button("Dismiss results")).toBeVisible();
  await user.click(button("Dismiss results"));
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
});
it("allows retry after an interrupted undo even when restoring an overdue date", async () => {
  const user = await start([a]);
  await user.click(button("Suggest dates"));
  await user.click(button("Preview plan"));
  reply(a);
  reply(saved);
  await user.click(button("Apply plan"));
  vi.spyOn(window, "confirm").mockReturnValue(true);
  vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
  await user.click(button("Undo plan"));
  reply(saved);
  reply(a);
  await user.click(button("Retry unconfirmed"));
  expect(screen.getByText("Undo · 1 of 1 restored")).toBeVisible();
  expect(button(/Review overdue/)).toBeEnabled();
});
it("disables stale retries and warns before replacing the result", async () => {
  const user = await start([a]);
  await user.click(button("Suggest dates"));
  await user.click(button("Preview plan"));
  await user.click(button("Apply plan"));
  expect(button("Retry unconfirmed")).toBeVisible();
  vi.setSystemTime(new Date(2027, 0, 1, 1));
  act(() => window.dispatchEvent(new Event("focus")));
  expect(screen.getByText(/Dates have passed/)).toBeVisible();
  expect(screen.queryByText("Retry unconfirmed")).toBeNull();
  await user.click(button(/Review overdue/));
  await user.click(button("Suggest dates"));
  await user.click(button("Preview plan"));
  expect(screen.getByText(/Applying replaces/)).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(2);
});
