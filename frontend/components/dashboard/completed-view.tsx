import { colors, instant, HistorySummary } from "./history-summary";
import type { useReopen } from "./use-reopen";
import { useRef, useState } from "react";
import type { TaskFilters } from "@/lib/task-selectors";
import { sortTasks } from "@/lib/task-sort";
import { priorityLabels, type Task } from "@/lib/tasks";
import { calendarDay } from "@/lib/workspace";

type Props = {
  rows: readonly Task[];
  count: number;
  filters: TaskFilters;
  change: (filters: TaskFilters) => void;
  loading: boolean;
  failed: boolean;
  disabled: boolean;
  refresh: () => void;
  edit: (task: Task) => void;
  remove: (task: Task) => void;
  changes: ReturnType<typeof useReopen>;
  today: string;
  tasks: readonly Task[];
};
function compareUpdates(a: Task, b: Task) {
  const fraction = (t: Task) =>
    t.updated_at[19] === "." ? Number.parseFloat(t.updated_at.slice(19)) : 0;
  return (
    instant(a).getTime() - instant(b).getTime() || fraction(a) - fraction(b)
  );
}
export function CompletedView({
  rows: filtered,
  count,
  filters,
  change,
  loading,
  failed,
  disabled,
  refresh,
  edit,
  remove,
  changes,
  today,
  tasks,
}: Props) {
  const [date, setDate] = useState("");
  const [selection, setSelection] = useState<Task[] | null>(null);
  const { receipt, run } = changes;
  const rows = filtered.filter(
    (t) => !date || calendarDay(instant(t)) === date,
  );
  const chosen = rows.filter((t) => selection?.includes(t));
  function chooseDate(value: string) {
    setSelection(null);
    setDate(value);
  }
  function apply(items: Task[], undo = false, previous: Task[] = []) {
    heading.current?.focus();
    setSelection(null);
    void run(items, undo, previous);
  }
  const [sort, setSort] = useState("recent");
  const heading = useRef<HTMLHeadingElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const history = sort === "recent" || sort === "old";
  const ordered =
    sort === "az" || sort === "high"
      ? sortTasks(rows, sort)
      : [...rows].sort(
          (a, b) =>
            (sort === "recent" ? -1 : 1) * compareUpdates(a, b) || a.id - b.id,
        );
  return (
    <section aria-labelledby="history-heading">
      {!loading && !failed && (
        <HistorySummary
          tasks={tasks}
          today={today}
          selected={date}
          choose={chooseDate}
        />
      )}
      {receipt && (
        <div className="panel mb-4 flex flex-wrap items-center gap-3 p-4">
          <p role="status">
            {receipt.undo ? "Restored" : "Reopened"} {receipt.saved.length} ·
            Unconfirmed {receipt.pending.length}
          </p>
          {receipt.pending.length > 0 && (
            <>
              <span className="muted wrap-anywhere">
                {receipt.pending.map((t) => t.title).join(", ")}
              </span>
              <button
                className="secondary"
                disabled={disabled || loading || failed}
                onClick={() =>
                  apply(receipt.pending, receipt.undo, receipt.saved)
                }
              >
                Retry unconfirmed
              </button>
            </>
          )}
          {!receipt.undo && receipt.saved.length > 0 && (
            <button
              className="secondary"
              disabled={disabled || loading || failed}
              onClick={() => apply(receipt.saved, true)}
            >
              Undo reopen
            </button>
          )}
        </div>
      )}
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2
          id="history-heading"
          ref={heading}
          tabIndex={-1}
          className="mr-auto text-xl font-semibold"
        >
          History <span className="muted">{rows.length}</span>
        </h2>
        <select
          className="secondary bg-[#121821]"
          aria-label="Sort history"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          <option value="recent">Recently updated</option>
          <option value="old">Oldest update</option>
          <option value="high">Priority</option>
          <option value="az">Title A–Z</option>
        </select>
        <button
          className="secondary"
          disabled={loading || disabled}
          onClick={() => {
            setSelection(null);
            refresh();
          }}
        >
          Refresh
        </button>
      </div>
      {loading ? (
        <p className="panel p-6" role="status">
          Loading completed tasks…
        </p>
      ) : failed ? (
        <p className="panel p-6">
          Unable to confirm completed tasks. Use Refresh to try again.
        </p>
      ) : !count ? (
        <div className="panel p-8 text-center">
          <h3 className="text-lg font-semibold">No completed tasks</h3>
          <p className="mt-2 muted">Mark a task as done to see it here.</p>
        </div>
      ) : (
        <>
          <div className="mb-3 flex flex-wrap gap-2">
            {date && (
              <button className="secondary" onClick={() => chooseDate("")}>
                {date} ×
              </button>
            )}
            <button
              className="secondary"
              disabled={disabled}
              onClick={() => setSelection(selection ? null : [])}
            >
              {selection ? "Cancel selection" : "Select"}
            </button>
            {selection && (
              <>
                <button
                  className="secondary"
                  disabled={disabled}
                  onClick={() => setSelection(rows)}
                >
                  Select visible
                </button>
                <button
                  className="action"
                  disabled={disabled || !chosen.length}
                  onClick={() => {
                    if (
                      window.confirm(
                        "Move " +
                          chosen.length +
                          " selected tasks to To do and keep their due dates?",
                      )
                    )
                      apply(chosen);
                  }}
                >
                  Reopen selected ({chosen.length})
                </button>
              </>
            )}
          </div>
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              className="field min-w-0 flex-1 basis-64"
              ref={search}
              aria-label="Search completed tasks"
              placeholder="Search completed tasks…"
              value={filters.search}
              onChange={(e) => {
                setSelection(null);
                change({ ...filters, search: e.target.value });
              }}
            />
            <div
              className="flex flex-wrap gap-1"
              role="group"
              aria-label="History priority"
            >
              {(["all", "high", "medium", "low"] as const).map((p) => (
                <button
                  key={p}
                  className="secondary px-2 aria-pressed:border-teal-300 aria-pressed:bg-teal-300/10"
                  aria-pressed={filters.priority === p}
                  onClick={() => {
                    setSelection(null);
                    change({ ...filters, priority: p });
                  }}
                >
                  {p === "all" ? "All" : priorityLabels[p]}
                </button>
              ))}
            </div>
          </div>
          {!ordered.length ? (
            <div className="panel p-8 text-center">
              <h3>No matching tasks</h3>
              <button
                className="secondary mt-3"
                onClick={() => {
                  chooseDate("");
                  change({ priority: "all", status: "all", search: "" });
                  search.current?.focus();
                }}
              >
                Clear filters
              </button>
            </div>
          ) : (
            <>
              <p className="muted">
                Dates reflect the last update, including edits after completion.
              </p>
              <ul className="space-y-3">
                {ordered.map((t, i) => {
                  const day = calendarDay(instant(t));
                  return (
                    <li key={t.id}>
                      {history &&
                        (i === 0 ||
                          calendarDay(instant(ordered[i - 1])) !== day) && (
                          <p className="my-3 flex items-center gap-2 text-xs text-slate-300">
                            <span className="size-2 rounded-full border-2 border-teal-300" />
                            Updated {day}
                            <span className="h-px flex-1 bg-slate-800" />
                          </p>
                        )}
                      <div className="panel flex flex-wrap items-center gap-3 p-4">
                        {selection ? (
                          <input
                            type="checkbox"
                            className="size-6 accent-teal-300"
                            aria-label={"Select " + t.title}
                            checked={chosen.includes(t)}
                            onChange={(e) =>
                              setSelection(
                                e.target.checked
                                  ? [...chosen, t]
                                  : chosen.filter((x) => x !== t),
                              )
                            }
                          />
                        ) : (
                          <span
                            className="grid size-8 place-items-center rounded-full bg-teal-400/10 text-teal-300"
                            aria-hidden="true"
                          >
                            ✓
                          </span>
                        )}
                        <div className="min-w-0 flex-1 basis-48">
                          <h3 className="font-semibold wrap-anywhere">
                            {t.title}
                          </h3>
                          <p className="mt-1 text-xs text-slate-400">
                            #{t.id} · Done ·{" "}
                            <span className={colors[t.priority]}>
                              {priorityLabels[t.priority]}
                            </span>
                            {!history && " · Updated " + day}
                          </p>
                          {t.description && (
                            <p className="mt-1 muted wrap-anywhere">
                              {t.description}
                            </p>
                          )}
                          {t.due_date && (
                            <p className="muted">Due {t.due_date}</p>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <button
                            className="secondary text-teal-200"
                            aria-label={"Reopen " + t.title}
                            disabled={disabled}
                            onClick={() => apply([t])}
                          >
                            ↶ Reopen
                          </button>
                          <button
                            className="secondary"
                            aria-label={"Edit " + t.title}
                            disabled={disabled}
                            onClick={() => edit(t)}
                          >
                            Edit
                          </button>
                          <button
                            className="secondary"
                            aria-label={"Delete " + t.title}
                            disabled={disabled}
                            onClick={() => remove(t)}
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  );
}
