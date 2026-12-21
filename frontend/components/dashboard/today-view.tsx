import { capacityWeek } from "@/lib/date-plan";
import { sortTasks } from "@/lib/task-sort";
import { getTaskStatistics } from "@/lib/task-statistics";
import type { TaskFilters } from "@/lib/task-selectors";
import { statuses, statusLabels, type Task } from "@/lib/tasks";

const dayLabel = new Intl.DateTimeFormat("en-US", { dateStyle: "full" });

export function TodaySummary({
  day,
  tasks,
  status,
  onStatus,
}: {
  day: string;
  tasks: readonly Task[];
  status: TaskFilters["status"];
  onStatus: (value: TaskFilters["status"]) => void;
}) {
  const { todo, inProgress, done, total, progress } = getTaskStatistics(tasks);
  const counts = { todo, in_progress: inProgress, done };
  const [year, month, date] = day.split("-").map(Number);
  return (
    <section
      aria-label="Daily progress"
      className="panel mb-6 overflow-hidden border-teal-300/20 bg-linear-to-br from-teal-400/10 via-transparent to-indigo-400/10 p-4 sm:p-6"
    >
      <div className="flex items-center gap-4">
        <div
          aria-hidden="true"
          className="relative grid size-20 shrink-0 place-items-center text-xl font-semibold text-teal-200"
        >
          <svg
            viewBox="0 0 80 80"
            className="absolute inset-0 -rotate-90"
            fill="none"
            strokeWidth="6"
          >
            <circle cx="40" cy="40" r="36" className="stroke-slate-700" />
            <circle
              cx="40"
              cy="40"
              r="36"
              pathLength="100"
              strokeDasharray={progress + " 100"}
              className="stroke-teal-300"
            />
          </svg>
          {progress}%
        </div>
        <div>
          <time dateTime={day} className="text-sm text-teal-200">
            {dayLabel.format(new Date(year, month - 1, date, 12))}
          </time>
          <p
            aria-live="polite"
            aria-atomic="true"
            className="mt-1 text-lg font-semibold sm:text-2xl"
          >
            {done} of {total} completed
          </p>
          {total > 0 && done === total && (
            <p className="text-sm text-emerald-300">
              All tasks for today are complete.
            </p>
          )}
        </div>
      </div>
      <div
        role="group"
        aria-label="Filter today's tasks by status"
        className="mt-5 grid grid-cols-3 gap-2"
      >
        {statuses.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={status === key}
            onClick={() => onStatus(status === key ? "all" : key)}
            className="flex flex-col items-center justify-between gap-1 rounded-xl border border-slate-700 bg-slate-950/30 px-1 py-3 text-xs text-slate-300 hover:border-teal-300/50 aria-pressed:border-teal-300 aria-pressed:bg-teal-300/10 aria-pressed:text-teal-100 sm:flex-row sm:px-4 sm:text-sm"
          >
            {statusLabels[key]}{" "}
            <strong className="text-lg tabular-nums text-slate-100">
              {counts[key]}
            </strong>
          </button>
        ))}
      </div>
    </section>
  );
}

export function TodayEmpty({
  filtered,
  disabled,
  create,
  clear,
}: {
  filtered: boolean;
  disabled: boolean;
  create: () => void;
  clear: () => void;
}) {
  return (
    <div className="panel p-6 text-center">
      <p className="text-lg font-semibold">
        {filtered ? "No matching tasks" : "Nothing scheduled for today"}
      </p>
      <p className="muted mt-2">
        {filtered
          ? "Clear the filters to see your full day."
          : "Create a task with today’s date already selected."}
      </p>
      <button
        type="button"
        className="secondary mt-4"
        disabled={disabled}
        onClick={filtered ? clear : create}
      >
        {filtered ? "Clear filters" : "Add task for today"}
      </button>
    </div>
  );
}

export function TodayOutlook({
  tasks,
  start,
  limit,
  disabled,
  jump,
  edit,
}: {
  tasks: readonly Task[];
  start: string;
  limit: number;
  disabled: boolean;
  jump: (date: string) => void;
  edit: (task: Task) => void;
}) {
  const days = capacityWeek(tasks, [], start);
  const max = Math.max(limit, ...days.map((d) => d.before));
  return (
    <section
      aria-label="Planning outlook"
      className="panel mt-8 min-w-0 self-start p-4"
    >
      <h2 className="font-semibold">Weekly workload</h2>
      <p className="muted">Next seven days · Daily limit {limit}</p>
      <div className="my-4 grid grid-cols-7 gap-1">
        {days.map(({ date, before }) => (
          <button
            key={date}
            disabled={disabled}
            aria-label={"Open " + date + " · " + before + " tasks"}
            onClick={() => jump(date)}
            className="min-w-0 rounded-lg py-2 text-xs tabular-nums hover:bg-slate-800"
          >
            {before}
            <span
              className="mx-auto my-2 flex h-16 w-4 items-end rounded bg-slate-700"
              aria-hidden="true"
            >
              <span
                className={
                  "w-full rounded " +
                  (before > limit ? "bg-amber-300" : "bg-teal-300")
                }
                style={{ height: (before / max) * 100 + "%" }}
              />
            </span>
            {date.slice(-2)}
          </button>
        ))}
      </div>
      <h2 className="font-semibold">Up next</h2>
      {tasks.length === 0 ? (
        <p className="muted">No upcoming tasks</p>
      ) : (
        sortTasks(tasks, "earliest")
          .slice(0, 3)
          .map((task) => (
            <button
              key={task.id}
              disabled={disabled}
              onClick={() => edit(task)}
              className="block min-h-11 w-full wrap-anywhere border-t border-slate-700 py-3 text-left text-sm hover:text-teal-200"
            >
              {task.title} · {task.due_date}
            </button>
          ))
      )}
    </section>
  );
}
