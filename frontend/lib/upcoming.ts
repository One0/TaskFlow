import type { Task } from "./tasks";

// The dashboard supplies groups.Upcoming after filtering and sorting.
// Keep that order inside each day. ISO date keys sort chronologically.
export function upcomingDays(rows: readonly Task[]) {
  const groups = new Map<string, Task[]>();
  for (const task of rows) {
    const date = task.due_date;
    if (date === null) continue;
    const group = groups.get(date);
    if (group) group.push(task);
    else groups.set(date, [task]);
  }
  return [...groups.keys()].sort().map((date) => ({
    date,
    tasks: groups.get(date)!,
  }));
}
