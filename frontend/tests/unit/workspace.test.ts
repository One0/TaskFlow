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
  ]);
  expect(groups.Overview).toBe(tasks);
  expect(groups["All Tasks"]).toBe(tasks);
  expect(groups.Today).toEqual([tasks[2], tasks[3]]);
  expect(groups.Upcoming).toEqual([tasks[4]]);
  expect(groups.Overdue).toEqual([tasks[0]]);
  expect(groups.Completed).toEqual([tasks[1], tasks[3], tasks[5], tasks[7]]);
});
