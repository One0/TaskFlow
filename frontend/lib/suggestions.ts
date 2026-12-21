import { deadlineKind } from "./deadline";
import { shiftDay } from "./reschedule";
import { sortTasks } from "./task-sort";
import { priorities, type Task } from "./tasks";

// A manual date reserves capacity, an empty entry explicitly skips a row.
// Only automatic assignments are subject to the daily limit.
export function suggestDates(
  tasks: readonly Task[],
  manual: ReadonlyMap<number, string>,
  today: string,
  limit: number,
  skipWeekends: boolean,
) {
  if (!Number.isSafeInteger(limit) || limit < 1)
    throw new RangeError("Invalid daily limit");
  const load = new Map<string, number>();
  const candidates: Task[] = [];
  for (const task of tasks) {
    if (task.status === "done") continue;
    const late = deadlineKind(task, today) === "overdue";
    if (late && !manual.has(task.id)) {
      candidates.push(task);
      continue;
    }
    const date = late ? manual.get(task.id) : task.due_date;
    if (date) load.set(date, (load.get(date) ?? 0) + 1);
  }
  // Stable priority sort preserves the total deadline/ID order within a tier.
  const queue = sortTasks(candidates, "earliest").sort(
    (a, b) => priorities.indexOf(b.priority) - priorities.indexOf(a.priority),
  );
  const dates = new Map<number, string>();
  let next = 0;
  let day = today;
  for (let offset = 0; offset < 7; offset++, day = shiftDay(day, 1)) {
    const weekday = new Date(day).getUTCDay();
    if (skipWeekends && (weekday === 0 || weekday === 6)) continue;
    let free = limit - (load.get(day) ?? 0);
    while (free > 0 && next < queue.length) {
      dates.set(queue[next].id, day);
      next++;
      free--;
    }
  }
  return { dates, overflow: queue.length - next };
}
