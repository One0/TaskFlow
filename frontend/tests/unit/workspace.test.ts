import { expect, it } from "vitest";
import { calendarDay, groupTasks, views } from "@/lib/workspace";
import { createTaskFixture as task } from "../fixtures/tasks";

it("keeps local year, month and day including padding", () => {
  expect(calendarDay(new Date(2027, 0, 1, 0, 5))).toBe("2027-01-01");
  expect(calendarDay(new Date(2026, 11, 31, 23, 59))).toBe("2026-12-31");
  expect(calendarDay(new Date(2028, 1, 29))).toBe("2028-02-29");
});

it("partitions open dates at New Year and counts completed tasks due today", () => {
  const dates = ["2026-12-31", "2027-01-01", "2027-01-02", null];
  const tasks = Object.freeze(
    dates.flatMap((due_date, i) => [
      task({ id: 2 * i, due_date, status: "in_progress" }),
      task({ id: 2 * i + 1, due_date, status: "done" }),
    ]),
  );
  const groups = groupTasks(tasks, "2027-01-01");
  expect(views).toEqual([
    "Overview",
    "All Tasks",
    "Today",
    "Upcoming",
    "Overdue",
    "Completed",
    "Analytics",
  ]);
  expect(groups.Overview).toBe(tasks);
  expect(groups.Analytics).toBe(tasks);
  expect(groups["All Tasks"]).toBe(tasks);
  expect(groups.Today).toEqual([tasks[2], tasks[3]]);
  expect(groups.Upcoming).toEqual([tasks[4]]);
  expect(groups.Overdue).toEqual([tasks[0]]);
  expect(groups.Completed).toEqual([tasks[1], tasks[3], tasks[5], tasks[7]]);
});

it("keeps all statuses on the local calendar day across DST and leap day", () => {
  for (const local of [
    new Date(2027, 2, 28, 0, 5),
    new Date(2027, 9, 31, 23, 55),
    new Date(2028, 1, 29, 0, 5),
  ]) {
    const day = calendarDay(local);
    const rows = [
      task({ id: 8, due_date: day, status: "done" }),
      task({ id: 9, due_date: day, status: "in_progress" }),
      task({ id: 10, due_date: day, status: "todo" }),
    ];
    const next = new Date(local);
    next.setDate(next.getDate() + 1);
    const mixed = Object.freeze([
      ...rows,
      task({ id: 11, due_date: null }),
      task({ id: 12, due_date: calendarDay(next) }),
    ]);
    expect(groupTasks(mixed, day).Today).toEqual(rows);
    expect(groupTasks(mixed, calendarDay(next)).Today).toEqual([mixed[4]]);
  }
});
