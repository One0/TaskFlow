import { useLayoutEffect, useRef, useState } from "react";
import { balanceWeek } from "@/lib/balance";
import { capacityWeek, type DateChange } from "@/lib/date-plan";
import type { Task } from "@/lib/tasks";
import { CapacityWeek } from "./capacity-week";

type Props = {
  tasks: readonly Task[];
  start: string;
  limit: number;
  expired: boolean;
  replacesReport: boolean;
  apply: (changes: DateChange[]) => void;
  close: () => void;
};

export function BalanceDialog({
  tasks,
  start,
  limit,
  expired,
  replacesReport,
  apply,
  close,
}: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const [skip, setSkip] = useState(true);
  const [edits, setEdits] = useState(new Map<number, string>());
  const [excluded, setExcluded] = useState(new Set<number>());
  const { moves, destinations } = balanceWeek(tasks, start, limit, skip);
  const rows = moves.map(({ task, date }) => ({
    task,
    date: edits.get(task.id) ?? date,
  }));
  const changes = rows.filter(({ task }) => !excluded.has(task.id));
  const blocked = capacityWeek(tasks, changes, start).some(
    (d) => d.after > Math.max(limit, d.before),
  );
  useLayoutEffect(() => {
    const node = modal.current!;
    node.showModal();
    return () => node.close();
  }, []);
  return (
    <dialog
      ref={modal}
      aria-labelledby="balance-title"
      aria-describedby="balance-help"
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      className="panel m-auto w-[min(42rem,95vw)] max-h-[94dvh] overflow-y-auto p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm"
    >
      <div className="p-4 sm:p-6">
        <h2 id="balance-title" className="text-xl font-semibold">
          Balance your week
        </h2>
        <p id="balance-help" className="mt-2 text-sm text-slate-300">
          Includes filtered tasks. Only low and medium priority tasks marked To
          do can move. Check later deadlines before applying.
        </p>
        <label className="mt-2 flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-5 accent-teal-300"
            checked={skip}
            onChange={() => {
              setSkip(!skip);
              setEdits(new Map());
              setExcluded(new Set());
            }}
          />
          Skip weekend destinations · resets choices
        </label>
        <CapacityWeek
          tasks={tasks}
          changes={changes}
          today={start}
          limit={limit}
        />
        {!rows.length && (
          <p>No feasible moves. Check capacity and weekend settings.</p>
        )}
        {rows.map(({ task, date }) => (
          <div
            key={task.id}
            className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900 p-3 text-sm"
          >
            <label className="flex min-h-11 min-w-0 flex-1 basis-52 items-center gap-3">
              <input
                aria-label={"Include " + task.title}
                className="size-5 shrink-0 accent-teal-300"
                type="checkbox"
                checked={!excluded.has(task.id)}
                onChange={(event) => {
                  const next = new Set(excluded);
                  if (event.target.checked) next.delete(task.id);
                  else next.add(task.id);
                  setExcluded(next);
                }}
              />
              <span className="[overflow-wrap:anywhere]">
                {task.title}
                <span className="block text-xs text-slate-300">
                  {task.priority} · {task.due_date}
                </span>
              </span>
            </label>
            <select
              aria-label={"Destination for " + task.title}
              className="min-h-11 max-w-full rounded-lg border border-slate-600 bg-slate-950 px-2"
              value={date}
              disabled={excluded.has(task.id)}
              onChange={(e) =>
                setEdits(new Map(edits).set(task.id, e.target.value))
              }
            >
              {destinations.map((d) => (
                <option key={d} value={d}>
                  {d} · {d > task.due_date! ? "Later" : "Earlier"}
                </option>
              ))}
            </select>
          </div>
        ))}
        {replacesReport && (
          <p className="mt-2 text-sm text-amber-200">
            Applying replaces the previous report, retry list and undo.
          </p>
        )}
      </div>
      <div className="sticky bottom-0 border-t border-slate-700 bg-slate-950 p-4">
        <p role="status" className="mb-2 text-sm text-amber-200">
          {expired
            ? "Day changed. Close and review again."
            : blocked
              ? "Destination over limit. Adjust the selected moves."
              : changes.length +
                " selected · " +
                changes.filter((c) => c.date > c.task.due_date!).length +
                " later"}
        </p>
        <div className="flex flex-wrap justify-end gap-2">
          <button className="secondary min-h-11" onClick={close}>
            Cancel
          </button>
          <button
            className="action min-h-11"
            disabled={expired || blocked || !changes.length}
            onClick={() => apply(changes)}
          >
            Apply {changes.length} {changes.length === 1 ? "change" : "changes"}
          </button>
        </div>
      </div>
    </dialog>
  );
}
