import { expect, it } from "vitest";
import { reviewPlan } from "@/lib/overdue-review";
import { createTaskFixture as task } from "../fixtures/tasks";
const today = "2026-12-31";
const oldest = task({ id: 9, due_date: "2025-01-01" });
const a = task({ id: 1, due_date: "2026-11-30" });
const b = task({ id: 2, due_date: a.due_date });
it("orders by original date then id, ignores unrelated keys and keeps the inputs intact", () => {
  const tasks = Object.freeze([b, a, oldest]);
  const draft = new Map([
    [2, today],
    [7, "2025-01-01"],
    [9, "2027-01-02"],
  ]);
  const plan = reviewPlan(tasks, draft, today);
  expect(plan).toEqual({
    rows: [oldest, a, b],
    changes: [
      { task: oldest, date: "2027-01-02" },
      { task: b, date: today },
    ],
    expired: false,
  });
  expect(reviewPlan([oldest, b, a], draft, today)).toEqual(plan);
  expect(oldest.due_date).toBe("2025-01-01");
  expect(draft.size).toBe(3);
});
it("flags a single stale destination after midnight without losing the selection", () => {
  const plan = reviewPlan(
    [a, b],
    new Map([
      [1, "2027-01-01"],
      [2, today],
    ]),
    "2027-01-01",
  );
  expect(plan.expired).toBe(true);
  expect(plan.changes[1].date).toBe(today);
});
it("keeps an untouched draft empty", () => {
  expect(reviewPlan([a], new Map(), today)).toEqual({
    rows: [a],
    changes: [],
    expired: false,
  });
});
