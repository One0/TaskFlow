import { deadlineKind } from "./deadline";
import type { Task } from "./tasks";

export const views = [
  "Overview",
  "All Tasks",
  "Today",
  "Upcoming",
  "Overdue",
  "Completed",
  "Analytics",
] as const;
export type View = (typeof views)[number];

export function calendarDay(now: Date): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

// API dates are zero-padded calendar days. Never parse them as UTC timestamps.
export function groupTasks(tasks: readonly Task[], today: string) {
  const groups: Record<View, readonly Task[]> = {
    Overview: tasks,
    Analytics: tasks,
    "All Tasks": tasks,
    Today: tasks.filter((t) => t.due_date === today),
    Upcoming: tasks.filter((t) => deadlineKind(t, today) === "upcoming"),
    Overdue: tasks.filter((t) => deadlineKind(t, today) === "overdue"),
    Completed: tasks.filter((t) => t.status === "done"),
  };
  return groups;
}

// Due Now is a temporary scope over the entire collection. Filtering once
// preserves the source order even when today's and older tasks interleave.
export function dueNowTasks(tasks: readonly Task[], today: string) {
  return tasks.filter((task) => {
    const kind = deadlineKind(task, today);
    return kind === "overdue" || kind === "today";
  });
}
