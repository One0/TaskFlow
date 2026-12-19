import { expect, it } from "vitest";
import { dueNowTasks, groupTasks } from "@/lib/workspace";
import { createTaskFixture as task } from "../fixtures/tasks";

it("keeps interleaved dates in input order, excluding closed, undated and future work", () => {
  const items = Object.freeze([
    task({ id: 1, due_date: "2028-02-29", status: "in_progress" }),
    task({ id: 2, due_date: "2028-02-28" }),
    task({ id: 3, due_date: "2028-03-01" }),
    task({ id: 4, due_date: "2028-02-29", status: "done" }),
    task({ id: 5, due_date: "2028-02-28", status: "done" }),
    task({ id: 6, due_date: null }),
    task({ id: 7, due_date: "2028-02-29" }),
  ]);
  expect(dueNowTasks(items, "2028-02-29")).toEqual([
    items[0],
    items[1],
    items[6],
  ]);
  expect(groupTasks(items, "2028-02-29").Today).toEqual([
    items[0],
    items[3],
    items[6],
  ]);
  expect(dueNowTasks(items, "2028-03-01")).toEqual([
    items[0],
    items[1],
    items[2],
    items[6],
  ]);
});

it("includes exactly the open part of Today plus Overdue", () => {
  for (const status of ["todo", "in_progress", "done"] as const) {
    for (const due_date of [null, "2026-12-31", "2027-01-01", "2027-01-02"]) {
      const row = Object.freeze(task({ status, due_date }));
      const today = "2027-01-01";
      const groups = groupTasks([row], today);
      expect(dueNowTasks([row], today).includes(row)).toBe(
        groups.Overdue.includes(row) ||
          (groups.Today.includes(row) && status !== "done"),
      );
    }
  }
});
