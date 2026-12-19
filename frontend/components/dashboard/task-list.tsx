import { DeadlineIndicator } from "./deadline-indicator";
import {
  priorityLabels,
  statusLabels,
  type Priority,
  type Status,
  type Task,
} from "@/lib/tasks";
const priorityStyles: Record<Priority, string> = {
  high: "bg-rose-400/10 text-rose-300",
  medium: "bg-amber-400/10 text-amber-300",
  low: "bg-sky-400/10 text-sky-300",
};
const statusStyles: Record<Status, string> = {
  todo: "bg-slate-400/10 text-slate-300",
  in_progress: "bg-indigo-400/10 text-indigo-300",
  done: "bg-emerald-400/10 text-emerald-300",
};

type ListProps = {
  grouped?: boolean;
  today: string;
  visible: readonly Task[];
  total: number;
  loading: boolean;
  disabled: boolean;
  openEditor: (task: Task) => void;
  schedule: (task: Task, trigger: HTMLButtonElement) => void;
  toggle: (task: Task) => void;
  remove: (task: Task) => void;
};
export function TaskList({
  grouped,
  today,
  visible,
  total,
  loading,
  disabled,
  openEditor,
  schedule,
  toggle,
  remove,
}: ListProps) {
  const Title = grouped ? "h4" : "h3";
  return loading ? (
    <p role="status" className="panel p-8 text-center muted">
      Loading tasks…
    </p>
  ) : visible.length === 0 ? (
    <div className="panel p-10 text-center">
      <p className="text-lg font-semibold">
        {total ? "No matching tasks" : "Your workspace is clear"}
      </p>
      <p className="mt-2 muted">
        {total
          ? "Try a different filter."
          : "Create your first task to get started."}
      </p>
    </div>
  ) : (
    <ul
      className={grouped ? "panel divide-y divide-slate-700/60" : "space-y-3"}
    >
      {visible.map((task) => (
        <li
          key={task.id}
          className={
            grouped
              ? "relative flex flex-wrap items-center gap-3 p-3 sm:px-5"
              : "panel relative flex flex-wrap items-start gap-4 p-4 sm:p-5"
          }
        >
          <button
            type="button"
            role="checkbox"
            aria-checked={task.status === "done"}
            aria-label={`Complete ${task.title}`}
            disabled={disabled}
            onClick={() => void toggle(task)}
            className={`mt-1 grid size-6 shrink-0 place-items-center rounded-md border ${task.status === "done" ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600"}`}
          >
            {task.status === "done" ? "✓" : ""}
          </button>
          <div
            className={
              grouped
                ? "min-w-0 flex-1 basis-40 lg:flex lg:flex-wrap lg:items-center lg:gap-3"
                : "min-w-0 flex-1 basis-60"
            }
          >
            <div className="min-w-0 flex-1 basis-44">
              <Title
                className={`break-words font-semibold ${task.status === "done" ? "line-through text-slate-400" : ""}`}
              >
                {task.title}
              </Title>
              {task.description && (
                <p className="mt-1 whitespace-pre-wrap break-words muted">
                  {task.description}
                </p>
              )}
            </div>
            <div
              className={
                grouped
                  ? "flex flex-wrap items-center gap-2 text-xs"
                  : "mt-3 flex flex-wrap items-center gap-2 text-xs"
              }
            >
              <span
                className={`rounded-md px-2 py-1 ${statusStyles[task.status]}`}
              >
                {statusLabels[task.status]}
              </span>
              <span
                className={`rounded-md px-2 py-1 ${priorityStyles[task.priority]}`}
              >
                {priorityLabels[task.priority]} priority
              </span>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`Reschedule ${task.title}`}
                aria-describedby={`deadline-${task.id}`}
                disabled={disabled}
                className="group inline-flex min-h-11 max-w-full items-center gap-1 rounded-lg px-1 text-left enabled:hover:bg-slate-800"
                onClick={(event) => schedule(task, event.currentTarget)}
              >
                <span id={`deadline-${task.id}`}>
                  <DeadlineIndicator task={task} today={today} />
                </span>
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  className="size-4 shrink-0 text-slate-400 group-hover:text-teal-200"
                  stroke="currentColor"
                  fill="none"
                  strokeWidth="1.5"
                >
                  <path d="m4 6 4 4 4-4" />
                </svg>
              </button>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              className="secondary"
              disabled={disabled}
              onClick={() => openEditor(task)}
              aria-label={`Edit ${task.title}`}
            >
              Edit
            </button>
            <button
              className="secondary hover:text-rose-300"
              disabled={disabled}
              onClick={() => void remove(task)}
              aria-label={`Delete ${task.title}`}
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  );
}
