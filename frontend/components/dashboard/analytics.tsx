import { shiftDay } from "@/lib/reschedule";
import { useRef, useState } from "react";
import { capacityWeek } from "@/lib/date-plan";
import { getTaskStatistics } from "@/lib/task-statistics";
import type { Task } from "@/lib/tasks";

type Props = {
  tasks: readonly Task[];
  overdue: readonly Task[];
  today: string;
  limit: number;
  review: (start: string, trigger: HTMLButtonElement) => void;
  setLimit: (value: number) => void;
  create: (date: string) => void;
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
  setLimit,
  review,
  create,
  loading,
  failed,
  disabled,
  refresh,
}: Props) {
  const [anchor, setAnchor] = useState("");
  const start = anchor > today ? anchor : today;
  const [selected, select] = useState("");
  const modal = useRef<HTMLDialogElement>(null);
  const [detail, setDetail] = useState("");
  function inspect(name: string) {
    setDetail(name);
    modal.current!.showModal();
  }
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
  const days = capacityWeek(tasks, [], start);
  const focusDay = days.some((d) => d.date === selected) ? selected : start;
  const agenda = tasks.filter(
    (t) => t.status !== "done" && t.due_date === focusDay,
  );
  function jump(date: string) {
    setAnchor(date);
    select(date);
  }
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
  const open = tasks.filter((t) => t.status !== "done");
  const lists: Record<string, readonly Task[]> = {
    Completion: tasks.filter((t) => t.status === "done"),
    "In progress": tasks.filter((t) => t.status === "in_progress"),
    Overdue: overdue,
    "Capacity used": open.filter((t) =>
      days.some((d) => d.date === t.due_date),
    ),
  };
  lists.Done = lists.Completion;
  lists["To do"] = open.filter((t) => t.status === "todo");
  lists["No due date"] = open.filter((t) => t.due_date === null);
  const levels = [
    ["high", "High", "bg-rose-300"],
    ["medium", "Medium", "bg-amber-300"],
    ["low", "Low", "bg-sky-300"],
  ] as const;
  for (const [key, name] of levels)
    lists[name] = open.filter((t) => t.priority === key);
  const matches = lists[detail] ?? [];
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
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {cards.map(([name, value, hint, color]) => (
          <button
            key={name}
            aria-label={[name, value, hint].join(" ")}
            className="panel p-3 sm:p-5 text-left hover:border-teal-300"
            aria-haspopup="dialog"
            onClick={() => inspect(name)}
          >
            <span className="block text-sm">{name}</span>
            <span className={"block mt-2 text-2xl font-bold " + color}>
              {value}
            </span>
            <span className="block mt-1 text-xs text-slate-400">{hint}</span>
          </button>
        ))}
      </div>
      <dialog
        ref={modal}
        aria-labelledby="inspector-heading"
        className="panel m-auto w-[min(92vw,32rem)] max-h-[80dvh] overflow-auto p-5 text-slate-100 backdrop:bg-black/70"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold" id="inspector-heading">
            {detail} · {matches.length}
          </h2>
          <button className="secondary" onClick={() => modal.current!.close()}>
            Close
          </button>
        </div>
        {matches.length ? (
          <ul className="divide-y divide-slate-700">
            {matches.map((t) => (
              <li className="py-3 wrap-anywhere" key={t.id}>
                {t.title}
                <p className="muted">
                  {t.priority} · {t.due_date ?? "No date"}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="muted mt-4">No matching tasks</p>
        )}
      </dialog>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1.8fr)_minmax(14rem,1fr)]">
        <section className="panel p-4 sm:p-6" aria-label="Weekly workload">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold">Weekly workload</h2>
            <button
              className="action"
              disabled={disabled}
              aria-haspopup="dialog"
              onClick={(e) => review(start, e.currentTarget)}
            >
              Smart Balance
            </button>
          </div>
          <p className="muted">
            {start} – {days[6].date}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <button
              className="secondary"
              aria-label="Previous week"
              disabled={start === today}
              onClick={() => jump(shiftDay(start, -7))}
            >
              ←
            </button>
            <button className="secondary" onClick={() => jump(today)}>
              Today
            </button>
            <button
              className="secondary"
              aria-label="Next week"
              onClick={() => jump(shiftDay(start, 7))}
            >
              →
            </button>
            <label className="text-sm">
              Daily limit{" "}
              <select
                className="secondary bg-slate-900"
                disabled={disabled}
                value={limit}
                onChange={(e) => setLimit(Number(e.target.value))}
              >
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          </div>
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
                  <button
                    type="button"
                    className="block w-full rounded-md pt-6 -mt-6 aria-pressed:bg-teal-400/10 aria-pressed:ring-1 aria-pressed:ring-teal-300"
                    title={date}
                    aria-pressed={date === focusDay}
                    onClick={() => select(date)}
                  >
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
                        style={{
                          height: (144 * Math.min(before, limit)) / peak,
                        }}
                      />
                    </div>
                    <time dateTime={date} className="mt-2 block text-slate-300">
                      <span className="sr-only">
                        {" "}
                        open on {date.slice(0, 8)}
                      </span>
                      {date.slice(8)}
                    </time>
                  </button>
                </li>
              ))}
            </ol>
          </div>
          <p className="muted mt-5 border-t border-slate-700 pt-3">
            Tasks above daily limits · {excess}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
            <h3 aria-live="polite">
              {focusDay} · {agenda.length} open
            </h3>
            <button
              className="secondary"
              disabled={disabled}
              onClick={() => create(focusDay)}
            >
              Add task on {focusDay}
            </button>
          </div>
          {agenda.map((t) => (
            <p key={t.id} className="mt-2 text-sm wrap-anywhere">
              {t.title} · {t.priority}
            </p>
          ))}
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
                  <button
                    className="hover:underline"
                    aria-haspopup="dialog"
                    onClick={() => inspect(label)}
                  >
                    {label}
                  </button>
                </dt>
                <dd>{n}</dd>
              </div>
            ))}
          </dl>
          <h3 className="mt-5 border-t border-slate-700 pt-4 font-semibold">
            Open by priority
          </h3>
          {levels.map(([, name, color]) => (
            <button
              key={name}
              aria-label={name + " " + lists[name].length}
              className="block w-full py-2 text-sm hover:text-teal-200"
              aria-haspopup="dialog"
              onClick={() => inspect(name)}
            >
              <span className="flex justify-between">
                {name}
                <span>{lists[name].length}</span>
              </span>
              <span className="mt-2 block h-2 overflow-hidden rounded bg-slate-700">
                <span
                  className={"block h-full " + color}
                  style={{
                    width:
                      (100 * lists[name].length) / Math.max(1, open.length) +
                      "%",
                  }}
                />
              </span>
            </button>
          ))}
          <button
            className="mt-3 text-sm text-teal-200"
            aria-haspopup="dialog"
            onClick={() => inspect("No due date")}
          >
            No due date · {lists["No due date"].length}
          </button>
        </section>
      </div>
    </section>
  );
}
