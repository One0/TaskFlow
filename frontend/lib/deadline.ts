import type { Task } from "./tasks";

type DatedTask = Pick<Task, "status" | "due_date">;

export function deadlineKind({ status, due_date }: DatedTask, today: string) {
  if (due_date === null) return "undated";
  if (status === "done") return "closed";
  if (due_date === today) return "today";
  return due_date < today ? "overdue" : "upcoming";
}

// Encode a civil date as a day number. No local time or DST offset enters
// the subtraction. setUTCFullYear also preserves years 0001 through 0099.
function dayNumber(date: string): number {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(0).setUTCFullYear(year, month - 1, day) / 86_400_000;
}

export function deadlineLabel(
  task: DatedTask,
  today: string,
): { kind: ReturnType<typeof deadlineKind>; label: string | null } {
  const kind = deadlineKind(task, today);
  switch (kind) {
    case "undated":
      return { kind, label: "No date" };
    case "closed":
      return { kind, label: null };
    case "today":
      return { kind, label: "Today" };
    default: {
      const days = Math.abs(dayNumber(task.due_date!) - dayNumber(today));
      if (kind === "overdue") {
        return { kind, label: days === 1 ? "1 day late" : `${days} days late` };
      }
      return {
        kind,
        label:
          days === 1 ? "Tomorrow" : days <= 7 ? `In ${days} days` : "Upcoming",
      };
    }
  }
}
