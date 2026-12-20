import { expect, it, vi } from "vitest";
import { shiftDay, openLoad, rescheduleTask } from "@/lib/reschedule";
import { createTaskFixture as task } from "../fixtures/tasks";

it.each([
  ["2026-03-29", 1, "2026-03-30"],
  ["2026-10-25", 7, "2026-11-01"],
  ["2026-12-31", 1, "2027-01-01"],
  ["2028-02-22", 7, "2028-02-29"],
  ["2028-02-29", 1, "2028-03-01"],
  ["2026-01-28", 7, "2026-02-04"],
] as const)("moves %s by %i calendar days", (date, n, result) => {
  expect(shiftDay(date, n)).toBe(result);
});

it("counts other open tasks only, independently of filters", () => {
  const due_date = "2027-01-01";
  const rows = Object.freeze([
    task({ id: 1, due_date }),
    task({ id: 2, due_date, status: "in_progress" }),
    task({ id: 3, due_date, status: "done" }),
    task({ id: 4, due_date }),
    task({ id: 5 }),
  ]);
  expect(openLoad(rows, 1, due_date)).toBe(2);
  expect(openLoad(rows, 2, "2027-01-02")).toBe(0);
});

const original = Object.freeze(task({ id: 8, due_date: "2026-12-31" }));
it("does not fetch an unchanged deadline", async () => {
  expect(await rescheduleTask(original, original.due_date)).toBe(original);
  expect(fetch).not.toHaveBeenCalled();
});
it("reconciles an already applied removal without a second write", async () => {
  const fresh = {
    ...original,
    due_date: null,
    updated_at: "2027-01-01T10:00:00Z",
  };
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(fresh));
  expect(await rescheduleTask(original, null)).toEqual(fresh);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it.each([{ due_date: null }, { updated_at: "2027-01-01T10:00:00Z" }])(
  "rejects a stale snapshot %o",
  async (patch) => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ ...original, ...patch }),
    );
    await expect(rescheduleTask(original, "2027-01-02")).rejects.toThrow(
      "Task changed. Close this dialog and refresh before rescheduling.",
    );
    expect(fetch).toHaveBeenCalledTimes(1);
  },
);
it("reads the current record and preserves its fields on PUT", async () => {
  const current = {
    ...original,
    revision: "r2",
    title: "New title",
    description: "Updated",
    status: "in_progress",
    priority: "high",
  };
  const updated = { ...current, due_date: null };
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json(current))
    .mockResolvedValueOnce(Response.json(updated));
  expect(await rescheduleTask(original, null)).toEqual(updated);
  expect(fetch).toHaveBeenNthCalledWith(
    1,
    "/api/tasks/8",
    expect.objectContaining({ method: "GET", cache: "no-store" }),
  );
  expect(fetch).toHaveBeenNthCalledWith(
    2,
    "/api/tasks/8",
    expect.objectContaining({ method: "PUT", headers: expect.objectContaining({ "X-Task-Revision": "r2" }) }),
  );
  expect(JSON.parse(String(vi.mocked(fetch).mock.calls[1][1]?.body))).toEqual({
    title: "New title",
    description: "Updated",
    priority: "high",
    status: "in_progress",
    due_date: null,
  });
});
