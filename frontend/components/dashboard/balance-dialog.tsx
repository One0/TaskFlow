import { useLayoutEffect, useRef, useState } from "react";
import { balanceWeek } from "@/lib/balance";
import { capacityWeek, type DateChange } from "@/lib/date-plan";
import type { Task } from "@/lib/tasks";

const weekday = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "UTC" });
const stamp = new Intl.DateTimeFormat("en-US", {
  weekday: "short", month: "short", day: "numeric", timeZone: "UTC",
});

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
  const days = capacityWeek(tasks, changes, start);
  const peak = Math.max(1, ...days.flatMap(d => [d.before, d.after]));
  const over = days.filter(d => d.after > limit).length;
  const blocked = days.some(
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
      className="balance-modal"
    >
      <header>
        <h2 id="balance-title"><span className="balance-gem" aria-hidden="true">✧</span>Balance your week</h2>
        <button className="balance-close" aria-label="Close preview" onClick={close}>×</button>
      </header>
      <p id="balance-help">
        Only unstarted, medium- or low-priority tasks can move. Suggestions use nearby days
        with space, starting with low priority. A move can shift a deadline later.
        <span className="sr-only"> Includes filtered tasks. Limit {limit} per day.</span>
      </p>
      <div className="balance-line">
        <h3>Before → After</h3>
        <span>{over ? "Days over limit: " + over : "All days within limit"}</span>
      </div>
      <section aria-label="Seven-day capacity" className="balance-chart">
        {days.map(({date, before, after}) => (
          <div key={date}>
            <div className="balance-bars" aria-hidden="true">
              <i style={{height: 100 * before / peak + "%"}} />
              <i style={{height: 100 * after / peak + "%"}} />
            </div>
            <time dateTime={date}>{weekday.format(new Date(date))}</time>
            <strong data-changed={before !== after}>{before} → {after}</strong>
          </div>
        ))}
      </section>
      <div className="balance-line">
        <h3>Suggested moves</h3>
        <label title="Changing weekend availability resets choices">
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
          Skip weekends<span className="sr-only"> · resets choices</span>
        </label>
      </div>
        {!rows.length && (
          <p>No feasible moves. Check capacity and weekend settings.</p>
        )}
        {rows.map(({ task, date }) => (
          <div
            key={task.id}
            className="balance-move"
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
              <span className="min-w-0 font-bold [overflow-wrap:anywhere]">
                {task.title}
                <span className="block text-xs font-medium text-slate-300 mt-1">
                  {task.priority === "low" ? "Low" : "Medium"} priority · {stamp.format(new Date(task.due_date!))} → {edits.has(task.id) ? "manual date" : "nearest open slot"}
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
                  {stamp.format(new Date(d))} · {days.find(day => day.date === d)!.before}/{limit}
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
      <footer>
        <p role="status" className={expired || blocked ? "text-sm text-amber-200" : "sr-only"}>
          {expired
            ? "Day changed. Close and review again."
            : blocked
              ? "Destination over limit. Adjust the selected moves."
              : changes.length +
                " selected · " +
                changes.filter((c) => c.date > c.task.due_date!).length +
                " later"}
        </p>
        <div className="flex flex-wrap justify-between gap-2">
          <button className="secondary min-h-11" onClick={close}>
            Cancel
          </button>
          <button
            className="balance-primary"
            disabled={expired || blocked || !changes.length}
            onClick={() => apply(changes)}
          >
            Apply {changes.length} {changes.length === 1 ? "change" : "changes"}
          </button>
        </div>
      </footer>
    </dialog>
  );
}
