import { expect, it, vi } from "vitest";
import { capacityWeek, runPlan, undoChanges } from "@/lib/date-plan";
import { createTaskFixture as task } from "../fixtures/tasks";
import { toInput } from "@/lib/tasks";

const day = "2026-12-31",
  date = "2027-01-02";
const original = Object.freeze(
  task({ id: 9, due_date: "2026-10-12", status: "in_progress" }),
);
const change = { task: original, date };
const saved = {
  ...original,
  due_date: date,
  updated_at: "2026-12-31T23:00:00Z",
};
const reply = (value: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(value));
it("projects open tasks only, including hidden workload and moves outside the seven local dates", () => {
  const a = task({ id: 1, due_date: day }),
    b = task({ id: 2, due_date: day });
  const tasks = Object.freeze([
    original,
    a,
    b,
    task({ id: 3, due_date: date, status: "done" }),
    task({ id: 4, due_date: date }),
    task({ id: 5 }),
    task({ id: 6, due_date: "2027-01-06" }),
    task({ id: 7, due_date: "2027-01-07" }),
  ]);
  const week = capacityWeek(
    tasks,
    [change, { task: a, date: "2027-01-07" }],
    day,
  );
  expect(week.map((d) => [d.date, d.before, d.after])).toEqual([
    [day, 2, 1],
    ["2027-01-01", 0, 0],
    [date, 1, 2],
    ["2027-01-03", 0, 0],
    ["2027-01-04", 0, 0],
    ["2027-01-05", 0, 0],
    ["2027-01-06", 1, 1],
  ]);
});
it("handles an empty plan and leap day", async () => {
  expect(await runPlan([])).toEqual([]);
  expect(capacityWeek([], [], "2028-02-28")[1]).toEqual({
    date: "2028-02-29",
    before: 0,
    after: 0,
  });
  expect(fetch).not.toHaveBeenCalled();
});
it("continues after errors and reverses only confirmed updates using the returned snapshot", async () => {
  const b = task({ id: 2, due_date: "2026-12-01" }),
    c = task({ id: 3, due_date: "2026-12-02" }),
    d = task({ id: 4, due_date: "2026-12-03" });
  const conflict = { ...c, status: "done" },
    matched = { ...d, due_date: date };
  vi.mocked(fetch).mockRejectedValueOnce(new Error("offline"));
  reply(conflict);
  reply(matched);
  reply(original);
  reply(saved);
  const rows = await runPlan([
    { task: b, date },
    { task: c, date },
    { task: d, date },
    change,
  ]);
  expect(rows).toEqual([
    { task: b, date, state: "unconfirmed" },
    { task: c, date, state: "conflict", current: conflict },
    { task: d, date, state: "matched", current: matched },
    { ...change, state: "saved", current: saved },
  ]);
  expect(
    vi.mocked(fetch).mock.calls.map(([url, opts]) => [url, opts?.method]),
  ).toEqual([
    ["/api/tasks/2", "GET"],
    ["/api/tasks/3", "GET"],
    ["/api/tasks/4", "GET"],
    ["/api/tasks/9", "GET"],
    ["/api/tasks/9", "PUT"],
  ]);
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls[4][1]?.body))).toEqual({
    ...toInput(original),
    due_date: date,
  });
  const reverse = undoChanges(rows);
  expect(reverse).toEqual([{ task: saved, date: original.due_date }]);
  reply(saved);
  reply(original);
  expect((await runPlan(reverse))[0]).toEqual({
    ...reverse[0],
    state: "saved",
    current: original,
  });
});
it.each([
  { updated_at: "newer" },
  { created_at: "other" },
  { status: "done" },
  { title: "Edited" },
  { description: "Changed" },
  { priority: "high" },
  { due_date: null },
])("rejects a stale change or undo %o", async (patch) => {
  const current = { ...original, ...patch };
  reply(current);
  expect(await runPlan([change])).toEqual([
    { ...change, state: "conflict", current },
  ]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("never writes a mismatched identity", async () => {
  reply({ ...original, id: 10 });
  expect(await runPlan([change])).toEqual([
    { ...change, state: "unconfirmed" },
  ]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it.each([
  { id: 88 },
  { due_date: null },
  { updated_at: "" },
  { title: "wrong" },
])(
  "does not grant undo for an inconsistent write response %o",
  async (patch) => {
    reply(original);
    reply({ ...saved, ...patch });
    expect(await runPlan([change])).toEqual([
      { ...change, state: "unconfirmed" },
    ]);
  },
);
it("reconciles an ambiguous PUT without writing twice or granting undo", async () => {
  reply(original);
  vi.mocked(fetch).mockRejectedValueOnce(new Error("network"));
  reply(saved);
  const attempt = await runPlan([change]);
  expect(attempt[0].state).toBe("unconfirmed");
  const retry = await runPlan(attempt);
  expect(retry).toEqual([{ ...change, state: "matched", current: saved }]);
  expect(fetch).toHaveBeenCalledTimes(3);
  expect(undoChanges(retry)).toEqual([]);
});

it("binds a plan write to the exact snapshot read before the PUT", async () => {
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ ...original, revision: "latest" }))
    .mockResolvedValueOnce(Response.json({ detail: "Task changed" }, { status: 409 }));
  expect(await runPlan([change])).toMatchObject([{ state: "unconfirmed" }]);
  expect(vi.mocked(fetch).mock.calls[1][1]?.headers).toHaveProperty("X-Task-Revision", "latest");
});
