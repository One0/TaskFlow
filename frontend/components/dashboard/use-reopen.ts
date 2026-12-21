import { useState, type Dispatch, type SetStateAction } from "react";
import { api, toInput, type Task } from "@/lib/tasks";

// A second read guards against stale views, including same-second edits.
export function matches(a: Task, b: Task) {
  return (
    a.id === b.id &&
    a.created_at === b.created_at &&
    a.updated_at === b.updated_at &&
    JSON.stringify(toInput(a)) === JSON.stringify(toInput(b))
  );
}
type Receipt = { saved: Task[]; pending: Task[]; undo: boolean };
export function useReopen(
  setTasks: Dispatch<SetStateAction<Task[]>>,
  setBusy: (v: boolean) => void,
  setError: (s: string) => void,
  setNotice: (s: string) => void,
) {
  const [receipt, setReceipt] = useState<Receipt | null>(null);
  async function run(rows: Task[], undo = false, previous: Task[] = []) {
    setBusy(true);
    setError("");
    setNotice("");
    const saved = [...previous],
      pending: Task[] = [];
    const updates = new Map<number, Task>();
    let error = "";
    for (const row of rows) {
      try {
        const latest = await api.get(row.id);
        if (!matches(latest, row))
          throw new Error("Task changed. Refresh before continuing.");
        const status = undo ? "done" : "todo";
        const result = await api.update(row.id, { ...toInput(latest), status }, latest.revision);
        if (result.id !== row.id || result.status !== status)
          throw new Error("Unexpected response. Refresh to check the task.");
        updates.set(row.id, result);
        saved.push(result);
      } catch (e) {
        pending.push(row);
        error = e instanceof Error ? e.message : "Request failed.";
      }
    }
    setTasks((old) => old.map((t) => updates.get(t.id) ?? t));
    setReceipt({ saved, pending, undo });
    if (error) setError(error);
    if (updates.size) setNotice("Status updated.");
    setBusy(false);
  }
  return { receipt, run };
}
