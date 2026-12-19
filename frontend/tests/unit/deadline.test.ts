import { expect, it } from "vitest";
import { deadlineLabel } from "@/lib/deadline";
import { groupTasks } from "@/lib/workspace";
import { createTaskFixture as task } from "../fixtures/tasks";

it.each([
  ["2026-03-29", "2026-03-30", "overdue", "1 day late"],
  ["2026-10-24", "2026-10-26", "overdue", "2 days late"],
  ["2026-03-08", "2026-03-09", "overdue", "1 day late"],
  ["2026-11-01", "2026-11-02", "overdue", "1 day late"],
  ["2026-12-19", "2026-12-19", "today", "Today"],
  ["2027-01-01", "2026-12-31", "upcoming", "Tomorrow"],
  ["2028-03-01", "2028-02-28", "upcoming", "In 2 days"],
  ["2028-02-29", "2028-02-22", "upcoming", "In 7 days"],
  ["2027-01-02", "2026-12-25", "upcoming", "Upcoming"],
  ["2026-01-31", "2026-03-01", "overdue", "29 days late"],
  ["0099-12-31", "0100-01-02", "overdue", "2 days late"],
  [null, "2026-12-19", "undated", "No date"],
] as const)("labels %s relative to %s", (due_date, today, kind, label) => {
  const item = Object.freeze(task({ due_date, status: "in_progress" }));
  expect(deadlineLabel(item, today)).toEqual({ kind, label });
  const groups = groupTasks([item], today);
  expect(groups.Overdue.includes(item)).toBe(kind === "overdue");
  expect(groups.Upcoming.includes(item)).toBe(kind === "upcoming");
});

it("leaves completed dates neutral while preserving Today membership", () => {
  for (const due_date of ["2026-01-01", "2026-01-02", "2026-01-03"]) {
    const item = task({ status: "done", due_date });
    expect(deadlineLabel(item, "2026-01-02")).toEqual({
      kind: "closed",
      label: null,
    });
    expect(groupTasks([item], "2026-01-02").Today.includes(item)).toBe(
      due_date === "2026-01-02",
    );
  }
  expect(deadlineLabel(task({ status: "done" }), "2026-01-02")).toEqual({
    kind: "undated",
    label: "No date",
  });
});
