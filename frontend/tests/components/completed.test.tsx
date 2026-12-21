import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { toInput } from "@/lib/tasks";
import { createTaskFixture as task } from "../fixtures/tasks";
const one = task({
  title: "Ship",
  status: "done",
  priority: "high",
  due_date: "2026-01-03",
  updated_at: "2026-12-01T10:00:00.123456",
});
const two = task({
  ...one,
  id: 2,
  title: "Build",
  description: "",
  priority: "low",
  due_date: null,
  updated_at: "2026-12-01T11:00:00.123457+01:00",
});
const three = task({
  ...two,
  id: 3,
  title: "Announce",
  updated_at: "2026-11-25T10:00:00Z",
});
const btn = (name: string) => screen.getByRole("button", { name });
const reply = (value: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(value));
async function start(rows = [one, two, three]) {
  const user = userEvent.setup();
  reply([...rows, task({ id: 42, title: "Pending" })]);
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Completed " + rows.length }),
  );
  return user;
}
it("groups local updates, preserves microseconds and uses id for ties", async () => {
  const user = await start([
    one,
    two,
    three,
    {
      ...three,
      id: 4,
      title: "Later ID",
      updated_at: "2026-11-25T11:00:00+01:00",
    },
  ]);
  const titles = () =>
    screen.getAllByRole("heading", { level: 3 }).map((n) => n.textContent);
  expect(titles()).toEqual(["Build", "Ship", "Announce", "Later ID"]);
  expect(screen.getAllByText(/^Updated /)).toHaveLength(2);
  const sort = screen.getByLabelText("Sort history");
  await user.selectOptions(sort, "old");
  expect(titles()).toEqual(["Announce", "Later ID", "Ship", "Build"]);
  await user.selectOptions(sort, "high");
  expect(titles()[0]).toBe("Ship");
  await user.selectOptions(sort, "az");
  expect(titles()).toEqual(["Announce", "Build", "Later ID", "Ship"]);
  const search = screen.getByLabelText("Search completed tasks");
  await user.click(
    within(screen.getByRole("group", { name: "History priority" })).getByText(
      "High",
    ),
  );
  await user.type(search, "xyz");
  await user.click(btn("Clear filters"));
  expect(search).toHaveFocus();
  expect(titles()).toHaveLength(4);
  const confirm = vi.spyOn(window, "confirm").mockReturnValue(false);
  await user.click(btn("Delete Ship"));
  expect(confirm).toHaveBeenCalled();
  await user.click(btn("Edit Ship"));
  expect(screen.getByLabelText("Title")).toHaveValue("Ship");
});
it("retains a failed row and reopens only after confirmation", async () => {
  const user = await start([one]);
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(btn("Reopen Ship"));
  expect(screen.getByRole("alert")).toHaveTextContent("Offline");
  reply(one);
  reply({ ...one, status: "todo" });
  await user.click(btn("Reopen Ship"));
  expect(JSON.parse(vi.mocked(fetch).mock.calls[3][1]!.body as string)).toEqual(
    { ...toInput(one), status: "todo" },
  );
  expect(screen.getByText("No completed tasks")).toBeVisible();
  expect(btn("Completed 0")).toBeVisible();
  expect(screen.getByRole("heading", { name: "History 0" })).toHaveFocus();
});
it("separates loading, load failure and a confirmed empty history", async () => {
  const user = await start([]);
  let finish!: (r: Response) => void;
  vi.mocked(fetch).mockReturnValueOnce(
    new Promise((r) => {
      finish = r;
    }),
  );
  await user.click(btn("Refresh"));
  expect(screen.getByText("Loading completed tasks…")).toBeVisible();
  finish(Response.json({ detail: "Offline" }, { status: 500 }));
  expect(await screen.findByText(/Unable to confirm completed/)).toBeVisible();
  reply([]);
  await user.click(btn("Refresh"));
  expect(screen.getByText("No completed tasks")).toBeVisible();
});

it("limits writes to selected rows, retries only failures, and undoes the combined receipt", async () => {
  const user = await start();
  expect(screen.getByRole("img", { name: "75% complete" })).toBeVisible();
  await user.click(btn("Select"));
  await user.click(btn("Cancel selection"));
  await user.click(btn("Select"));
  await user.click(btn("Select visible"));
  const check = screen.getByLabelText("Select Announce");
  await user.click(check);
  await user.click(check);
  await user.click(check);
  const confirm = vi
    .spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValue(true);
  await user.click(btn("Reopen selected (2)"));
  expect(fetch).toHaveBeenCalledTimes(1);
  reply(one);
  const a = { ...one, status: "todo" },
    b = { ...two, status: "todo" };
  reply(a);
  reply(two);
  vi.mocked(fetch).mockRejectedValueOnce("lost");
  await user.click(btn("Reopen selected (2)"));
  expect(confirm).toHaveBeenCalledTimes(2);
  expect(screen.getByText("Reopened 1 · Unconfirmed 1")).toBeVisible();
  expect(screen.getByRole("alert")).toHaveTextContent("Request failed");
  reply(two);
  reply(b);
  await user.click(btn("Retry unconfirmed"));
  expect(btn("Completed 1")).toBeVisible();
  reply(a);
  reply(one);
  reply(b);
  reply(two);
  await user.click(btn("Undo reopen"));
  expect(btn("Completed 3")).toBeVisible();
  expect(screen.getByText("Restored 2 · Unconfirmed 0")).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(11);
});
it("refuses stale or mismatched tasks, including on undo", async () => {
  const user = await start([one]);
  reply(one);
  reply(one);
  await user.click(btn("Reopen Ship"));
  expect(screen.getByRole("alert")).toHaveTextContent("Unexpected response");
  reply(one);
  reply({ ...one, status: "todo" });
  await user.click(btn("Retry unconfirmed"));
  reply({ ...one, status: "todo", description: "concurrent change" });
  await user.click(btn("Undo reopen"));
  expect(screen.getByRole("alert")).toHaveTextContent("Task changed");
  expect(fetch).toHaveBeenCalledTimes(6);
});
