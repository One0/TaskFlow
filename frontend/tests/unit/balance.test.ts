import { it, expect } from "vitest";
import { balanceWeek } from "@/lib/balance";
import { createTaskFixture as task } from "../fixtures/tasks";
const start = "2027-01-01";
const row = (id: number, day = 3) =>
  task({ id, due_date: "2027-01-0" + day, priority: "low" });
const protectedRows = [
  { ...row(6), priority: "high" as const },
  { ...row(7), status: "in_progress" as const },
  { ...row(8), status: "done" as const },
];
it("protects fixed work, sorts low then medium by ID and reserves each slot", () => {
  const rows = [
    ...protectedRows,
    { ...row(1), priority: "medium" as const },
    row(5),
    row(3),
    row(4),
    row(2, 8),
  ];
  for (const input of [rows, [...rows].reverse()]) {
    const { moves, destinations } = balanceWeek(input, start, 2, false);
    expect(moves.map((m) => [m.task.id, m.date])).toEqual([
      [3, "2027-01-02"],
      [4, "2027-01-04"],
      [5, "2027-01-02"],
      [1, "2027-01-04"],
    ]);
    expect(destinations).toHaveLength(6);
  }
  expect(balanceWeek(protectedRows, start, 1, false).moves).toEqual([]);
});
it("respects weekdays, nearest day before load, full days and unresolved overflow", () => {
  const rows = [
    row(1),
    row(2),
    row(3),
    row(4),
    row(5),
    row(6, 4),
    row(7, 4),
    row(8, 4),
    row(9, 5),
    row(10, 6),
    row(11, 7),
  ];
  const result = balanceWeek(rows, start, 1, true);
  expect(result.destinations).toEqual([start]);
  expect(result.moves).toEqual([{ task: rows[0], date: start }]);
  expect(
    balanceWeek([row(1), row(2), row(3), row(4, 4)], start, 2, true).moves[0]
      .date,
  ).toBe("2027-01-04");
  expect(
    balanceWeek([row(1), row(2), row(3), row(4, 2)], start, 2, false).moves[0]
      .date,
  ).toBe("2027-01-04");
  expect(balanceWeek([row(1), row(2)], start, 2, false).moves).toEqual([]);
});
it("orders sources by day and excludes tasks outside the range", () => {
  const rows = [
    row(1, 7),
    row(2, 7),
    row(3, 1),
    row(4, 1),
    row(5, 8),
    row(6, 8),
  ];
  expect(balanceWeek(rows, start, 1, false).moves).toEqual([
    { task: rows[2], date: "2027-01-02" },
    { task: rows[0], date: "2027-01-06" },
  ]);
});
it("rejects invalid limits", () => {
  for (const n of [0, -1, 1.2, NaN])
    expect(() => balanceWeek([], start, n, false)).toThrow(
      "Invalid daily limit",
    );
});
it("stops at capacity and never drains a light day", () => {
  const rows = [row(1), row(2), row(3), row(4, 1)];
  expect(balanceWeek(rows, start, 2, false).moves).toEqual([
    { task: rows[0], date: "2027-01-02" },
  ]);
});
