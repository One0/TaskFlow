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
  reopen: (task: Task) => Promise<void>;
};
const colors = {
  high: "text-rose-300",
  medium: "text-amber-300",
  low: "text-sky-300",
};
// FastAPI can serialize a UTC timestamp without its offset.
function instant(t: Task) {
  const iso = t.updated_at;
  return new Date(/Z$|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + "Z");
}
function compareUpdates(a: Task, b: Task) {
  const fraction = (t: Task) =>
    t.updated_at[19] === "." ? Number.parseFloat(t.updated_at.slice(19)) : 0;
  return (
    instant(a).getTime() - instant(b).getTime() || fraction(a) - fraction(b)
  );
}
export function CompletedView({
  rows,
  count,
  filters,
  change,
  loading,
  failed,
  disabled,
  refresh,
  edit,
  remove,
  reopen,
}: Props) {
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
          onClick={refresh}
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
          <div className="mb-4 flex flex-wrap gap-2">
            <input
              className="field min-w-0 flex-1 basis-64"
              ref={search}
              aria-label="Search completed tasks"
              placeholder="Search completed tasks…"
              value={filters.search}
              onChange={(e) => change({ ...filters, search: e.target.value })}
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
                  onClick={() => change({ ...filters, priority: p })}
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
                        <span
                          className="grid size-8 place-items-center rounded-full bg-teal-400/10 text-teal-300"
                          aria-hidden="true"
                        >
                          ✓
                        </span>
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
                            onClick={async () => {
                              heading.current?.focus();
                              await reopen(t);
                            }}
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
