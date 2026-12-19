import type { Task } from "./tasks";

export const views = [
  "Overview",
  "All Tasks",
  "Today",
  "Upcoming",
  "Overdue",
  "Completed",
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
    "All Tasks": tasks,
    Today: tasks.filter((t) => t.due_date === today),
    Upcoming: tasks.filter(
      (t) => t.status !== "done" && t.due_date !== null && t.due_date > today,
    ),
    Overdue: tasks.filter(
      (t) => t.status !== "done" && t.due_date !== null && t.due_date < today,
    ),
    Completed: tasks.filter((t) => t.status === "done"),
  };
  return groups;
}
