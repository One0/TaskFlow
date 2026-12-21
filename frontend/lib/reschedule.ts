import { api, toInput, type Task } from "./tasks";

// The reference is already the user's local calendar day. Advance civil
// fields on a fixed scale so the duration of a local day never matters.
export function shiftDay(today: string, days: 1 | 7 | -7): string {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day + days);
  return date.toISOString().slice(0, 10);
}

export function openLoad(tasks: readonly Task[], id: number, date: string) {
  return tasks.filter(
    (t) => t.id !== id && t.status !== "done" && t.due_date === date,
  ).length;
}

export async function rescheduleTask(task: Task, date: string | null) {
  if (date === task.due_date) return task;
  const current = await api.get(task.id);
  // A retry can follow a lost response to an already committed update.
  if (current.due_date === date) return current;
  if (
    current.due_date !== task.due_date ||
    current.updated_at !== task.updated_at
  ) {
    throw new Error(
      "Task changed. Close this dialog and refresh before rescheduling.",
    );
  }
  return api.update(task.id, { ...toInput(current), due_date: date }, current.revision);
}
