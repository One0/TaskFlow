import { api, toInput, type Task } from "./tasks";
import { shiftDay } from "./reschedule";

export type DateChange = { task: Task; date: string };
export type Outcome = DateChange &
  (
    | { state: "saved" | "matched" | "conflict"; current: Task }
    | { state: "unconfirmed" }
  );

export function capacityWeek(
  tasks: readonly Task[],
  changes: readonly DateChange[],
  today: string,
) {
  const destinations = new Map(
    changes.map(({ task, date }) => [task.id, date]),
  );
  let day = today;
  return Array.from({ length: 7 }, () => {
    const date = day;
    day = shiftDay(day, 1);
    let before = 0,
      after = 0;
    for (const task of tasks) {
      if (task.status === "done") continue;
      if (task.due_date === date) before++;
      if ((destinations.get(task.id) ?? task.due_date) === date) after++;
    }
    return { date, before, after };
  });
}

// MySQL timestamps can coincide. Check identity and editable fields too.
function sameFields(a: Task, b: Task) {
  return (
    a.id === b.id &&
    a.created_at === b.created_at &&
    a.status === b.status &&
    a.title === b.title &&
    a.description === b.description &&
    a.priority === b.priority
  );
}

async function write(change: DateChange): Promise<Outcome> {
  const { task, date } = change;
  try {
    const current = await api.get(task.id);
    if (current.id !== task.id) return { ...change, state: "unconfirmed" };
    // A prior response may have been lost. Do not claim ownership of a matching date.
    if (current.due_date === date)
      return { ...change, state: "matched", current };
    if (
      current.due_date !== task.due_date ||
      current.updated_at !== task.updated_at ||
      !sameFields(task, current)
    )
      return { ...change, state: "conflict", current };
    const saved = await api.update(task.id, {
      ...toInput(current),
      due_date: date,
    }, current.revision);
    if (
      saved.due_date === date &&
      sameFields(current, saved) &&
      saved.updated_at
    )
      return { ...change, state: "saved", current: saved };
  } catch {
    // No confirmed result. A retry must read again before writing.
  }
  return { ...change, state: "unconfirmed" };
}

export async function runPlan(changes: readonly DateChange[]) {
  const results: Outcome[] = [];
  for (const change of changes) results.push(await write(change));
  return results;
}

export function undoChanges(results: readonly Outcome[]): DateChange[] {
  return results.flatMap((row) =>
    row.state === "saved"
      ? [{ task: row.current, date: row.task.due_date! }]
      : [],
  );
}
