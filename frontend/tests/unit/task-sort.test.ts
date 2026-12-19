import { describe, expect, it } from "vitest";
import { sortTasks, type TaskOrder } from "@/lib/task-sort";
import { createTaskFixture as task } from "../fixtures/tasks";

const data = Object.freeze([
  Object.freeze(
    task({
      id: 9,
      title: "Build 10",
      priority: "medium",
      status: "done",
      due_date: null,
      created_at: "2026-01-02T00:00:00+00:00",
    }),
  ),
  Object.freeze(
    task({
      id: 3,
      title: "Build 2",
      priority: "high",
      status: "todo",
      due_date: "2026-12-31",
      created_at: "2026-01-01T22:00:00Z",
    }),
  ),
  Object.freeze(
    task({
      id: 7,
      title: "alpha",
      priority: "low",
      status: "in_progress",
      due_date: "2027-01-01",
      created_at: "2026-01-02T00:00:00.000123+00:00",
    }),
  ),
  Object.freeze(
    task({
      id: 1,
      title: "ÁLPHA",
      priority: "low",
      status: "in_progress",
      due_date: "2027-01-01",
      created_at: "2026-01-02T00:00:00.000123+00:00",
    }),
  ),
  Object.freeze(
    task({
      id: 5,
      title: "Zeta",
      priority: "medium",
      status: "done",
      due_date: null,
      created_at: "2026-01-01T23:00:00Z",
    }),
  ),
]);
const cases: [TaskOrder, number[]][] = [
  ["newest", [1, 7, 9, 5, 3]],
  ["oldest", [3, 5, 9, 1, 7]],
  ["earliest", [3, 1, 7, 5, 9]],
  ["latest", [1, 7, 3, 5, 9]],
  ["high", [3, 5, 9, 1, 7]],
  ["low", [1, 7, 5, 9, 3]],
  ["az", [1, 7, 3, 9, 5]],
  ["za", [5, 9, 3, 1, 7]],
  ["open", [3, 1, 7, 5, 9]],
  ["done", [5, 9, 1, 7, 3]],
];
describe("task order", () => {
  it.each(cases)(
    "orders %s independently of input order and keeps ties ascending",
    (key, expected) => {
      for (const input of [
        data,
        [...data].reverse(),
        [...data.slice(2), ...data.slice(0, 2)],
      ]) {
        const result = sortTasks(input, key);
        expect(result.map((t) => t.id)).toEqual(expected);
        expect(result).not.toBe(input);
      }
    },
  );
  it("preserves API order by default without aliasing the array", () => {
    const result = sortTasks(data, "default");
    expect(result).toEqual(data);
    expect(result).not.toBe(data);
    expect(sortTasks([], "high")).toEqual([]);
    expect(sortTasks([data[0]], "latest")).toEqual([data[0]]);
  });
  it("compares instants across offsets and retains microseconds within a millisecond", () => {
    const rows = [
      task({ id: 1, created_at: "2027-01-01T00:00:00.512789+00:00" }),
      task({ id: 4, created_at: "2027-01-01T01:00:00.512003+01:00" }),
      task({ id: 2, created_at: "2026-12-31T23:00:00-01:00" }),
      task({ id: 6, created_at: "2027-01-01T00:00:00.000000Z" }),
      task({ id: 5, created_at: "2026-12-31T23:59:59.999999Z" }),
    ];
    expect(sortTasks(rows, "oldest").map((t) => t.id)).toEqual([5, 2, 6, 4, 1]);
    expect(sortTasks(rows, "newest").map((t) => t.id)).toEqual([1, 4, 2, 6, 5]);
  });
});
