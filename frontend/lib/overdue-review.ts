import { sortTasks } from "./task-sort";
import type { Task } from "./tasks";

// The dashboard supplies the full Overdue group. Ignore stale draft IDs
// when the local calendar day changes during a review.
export function reviewPlan(
  overdue: readonly Task[],
  draft: ReadonlyMap<number, string>,
  today: string,
) {
  const rows = sortTasks(overdue, "earliest");
  const changes = rows.flatMap((task) => {
    const date = draft.get(task.id);
    return date ? [{ task, date }] : [];
  });
  return { rows, changes, expired: changes.some(({ date }) => date < today) };
}
