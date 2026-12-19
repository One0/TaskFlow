import { expect, it } from "vitest";
import { suggestDates } from "@/lib/suggestions";
import { createTaskFixture as task } from "../fixtures/tasks";
const friday = "2027-01-01";
const late = (id: number) => task({ id, due_date: "2026-12-30" });
it("uses priority, then original due day, then ascending ID regardless of input order", () => {
  const items = Object.freeze([
    late(4),
    { ...late(1), priority: "low" as const, due_date: "2025-11-11" },
    late(3),
    { ...late(6), due_date: "2026-11-11" },
    { ...late(9), priority: "high" as const },
  ]);
  for (const rows of [
    items,
    [items[3], items[2], items[4], items[1], items[0]],
  ]) {
    const result = suggestDates(rows, new Map(), friday, 1, false);
    expect([...result.dates]).toEqual([
      [9, friday],
      [6, "2027-01-02"],
      [3, "2027-01-03"],
      [4, "2027-01-04"],
      [1, "2027-01-05"],
    ]);
    expect(result.overflow).toBe(0);
  }
});
it("reserves all open work and manual dates first, allows overload and ignores completed or skipped rows", () => {
  const manual = new Map([
    [7, friday],
    [8, "2027-01-04"],
    [9, ""],
    [10, "2027-01-02"],
    [11, "2027-01-04"],
    [12, "2027-01-04"],
    [13, "2027-02-01"],
  ]);
  const rows = [
    late(1),
    late(2),
    late(3),
    ...Array.from(manual.keys(), late),
    task({ id: 14, due_date: friday, status: "in_progress" }),
    task({ id: 15, due_date: "2027-01-05", status: "done" }),
    task({ id: 16 }),
    task({ id: 17, status: "done", due_date: "2026-01-01" }),
  ];
  const before = new Map(manual);
  const result = suggestDates(rows, manual, friday, 2, true);
  expect([...result.dates]).toEqual([
    [1, "2027-01-05"],
    [2, "2027-01-05"],
    [3, "2027-01-06"],
  ]);
  expect(manual).toEqual(before);
  expect(result.overflow).toBe(0);
});
it("stops after seven calendar days, including skipped weekends and DST", () => {
  const result = suggestDates(
    Array.from({ length: 8 }, (_, i) => late(i + 1)),
    new Map(),
    "2027-03-26",
    1,
    true,
  );
  expect([...result.dates.values()]).toEqual([
    "2027-03-26",
    "2027-03-29",
    "2027-03-30",
    "2027-03-31",
    "2027-04-01",
  ]);
  expect(result.overflow).toBe(3);
});
it("leaves all overdue rows untouched when every day is full", () => {
  const days = Array.from({ length: 7 }, (_, i) =>
    task({ id: i + 10, due_date: "2027-01-0" + (i + 1) }),
  );
  expect(suggestDates([...days, late(1)], new Map(), friday, 1, false)).toEqual(
    { dates: new Map(), overflow: 1 },
  );
});
it.each([0, -1, 1.5, NaN, Infinity])("rejects invalid limits %s", (limit) => {
  expect(() => suggestDates([], new Map(), friday, limit, true)).toThrow(
    "Invalid daily limit",
  );
});
it("uses the last free slot on a partly booked day before moving on", () => {
  const tasks = [late(1), late(2), late(3), task({ id: 4, due_date: friday })];
  const result = suggestDates(tasks, new Map([[3, friday]]), friday, 3, false);
  expect([...result.dates]).toEqual([
    [1, friday],
    [2, "2027-01-02"],
  ]);
  expect(result.overflow).toBe(0);
});
