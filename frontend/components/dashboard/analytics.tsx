import { capacityWeek } from "@/lib/date-plan";
import { getTaskStatistics } from "@/lib/task-statistics";
import type { Task } from "@/lib/tasks";

type Props = {
  tasks: readonly Task[];
  overdue: readonly Task[];
  today: string;
  limit: number;
  loading: boolean;
  failed: boolean;
  disabled: boolean;
  refresh: () => void;
};

export function Analytics({
  tasks,
  overdue,
  today,
  limit,
  loading,
  failed,
  disabled,
  refresh,
}: Props) {
  if (loading)
    return (
      <p className="panel p-6" role="status">
        Loading analytics…
      </p>
    );
  const retry = (
    <button className="secondary" disabled={disabled} onClick={refresh}>
      Refresh
    </button>
  );
  if (failed)
    return (
      <div className="panel p-6">
        Unable to confirm workspace metrics. {retry}
      </div>
    );
  const { total, done, inProgress, todo, progress } = getTaskStatistics(tasks);
  const days = capacityWeek(tasks, [], today);
  const scheduled = days.reduce((sum, d) => sum + d.before, 0);
  const capacity = limit * days.length;
  const excess = days.reduce(
    (sum, d) => sum + Math.max(0, d.before - limit),
    0,
  );
  const peak = Math.max(limit, ...days.map((d) => d.before));
  const cards = [
    [
      "Completion",
      progress + "%",
      done + " of " + total + " tasks",
      "text-teal-300",
    ],
    [
      "In progress",
      inProgress,
      todo + inProgress + " open tasks",
      "text-violet-300",
    ],
    [
      "Overdue",
      overdue.length,
      overdue.filter((t) => t.priority === "high").length + " high priority",
      "text-rose-300",
    ],
    [
      "Capacity used",
      Math.round((scheduled * 100) / capacity) + "%",
      scheduled + " of " + capacity + " weekly slots",
      "text-amber-300",
    ],
  ] as const;
  const edge = total ? (done * 360) / total : 0;
  const second = total ? ((done + inProgress) * 360) / total : 0;
  return (
    <section aria-label="Workspace analytics" className="space-y-4">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-xl font-semibold">Workspace metrics</h2>
        {retry}
      </div>
      {!total && (
        <p className="muted">Create a task to start tracking your workspace.</p>
      )}
      <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(([name, value, hint, color]) => (
          <div key={name} className="panel p-3 sm:p-5">
            <dt className="text-sm">{name}</dt>
            <dd className={"mt-2 text-2xl font-bold " + color}>{value}</dd>
            <dd className="mt-1 text-xs text-slate-400">{hint}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(14rem,1fr)]">
        <section className="panel p-4 sm:p-6" aria-label="Weekly workload">
          <h2 className="text-lg font-semibold">Weekly workload</h2>
          <p className="muted">
            {today} – {days[6].date}
          </p>
          <p className="mt-4 text-xs text-teal-200">
            Open tasks · Daily limit {limit}{" "}
            <span className="ml-2 text-rose-300">Above limit</span>
          </p>
          <div className="relative mt-10">
            <div
              aria-hidden="true"
              className="absolute inset-x-0 border-t border-dashed border-slate-500"
              style={{ top: 144 * (1 - limit / peak) }}
            />
            <ol className="grid grid-cols-7 gap-1">
              {days.map(({ date, before }) => (
                <li key={date} className="text-center text-xs">
                  <div className="relative mx-auto flex h-36 max-w-10 flex-col justify-end">
                    <span className="mb-1 font-semibold">{before}</span>
                    <div
                      aria-hidden="true"
                      className="shrink-0 rounded-t-md bg-rose-400"
                      style={{
                        height: (144 * Math.max(0, before - limit)) / peak,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="shrink-0 rounded-t-sm bg-linear-to-t from-teal-700 to-teal-200"
                      style={{ height: (144 * Math.min(before, limit)) / peak }}
                    />
                  </div>
                  <time dateTime={date} className="mt-2 block text-slate-300">
                    <span className="sr-only"> open on {date.slice(0, 8)}</span>
                    {date.slice(8)}
                  </time>
                </li>
              ))}
            </ol>
          </div>
          <p className="muted mt-5 border-t border-slate-700 pt-3">
            Tasks above daily limits · {excess}
          </p>
        </section>
        <section className="panel p-4 sm:p-6" aria-label="Task status">
          <h2 className="text-lg font-semibold">Task status</h2>
          <p className="muted">All dates · {total} tasks</p>
          <div
            aria-hidden="true"
            className="mx-auto my-4 size-36 rounded-full p-3"
            style={{
              background: total
                ? "conic-gradient(#63edcb " +
                  edge +
                  "deg,#a594ff 0 " +
                  second +
                  "deg,#62a5ee 0)"
                : "#334155",
            }}
          >
            <div className="grid h-full place-content-center rounded-full bg-[#121821] text-center text-2xl font-semibold">
              {progress}%<span className="muted">Completed</span>
            </div>
          </div>
          <dl>
            {(
              [
                ["Done", done, "text-teal-300"],
                ["In progress", inProgress, "text-violet-300"],
                ["To do", todo, "text-sky-300"],
              ] as const
            ).map(([label, n, color]) => (
              <div className="flex justify-between py-1 text-sm" key={label}>
                <dt>
                  <span aria-hidden="true" className={color}>
                    ●{" "}
                  </span>
                  {label}
                </dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </section>
  );
}
