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
  visible: readonly Task[];
  total: number;
  loading: boolean;
  disabled: boolean;
  openEditor: (task: Task) => void;
  toggle: (task: Task) => void;
  remove: (task: Task) => void;
};
export function TaskList({
  visible,
  total,
  loading,
  disabled,
  openEditor,
  toggle,
  remove,
}: ListProps) {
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
    <ul className="space-y-3">
      {visible.map((task) => (
        <li
          key={task.id}
          className="panel flex flex-wrap items-start gap-4 p-4 sm:p-5"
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
          <div className="min-w-0 flex-1">
            <h3
              className={`break-words font-semibold ${task.status === "done" ? "line-through text-slate-400" : ""}`}
            >
              {task.title}
            </h3>
            {task.description && (
              <p className="mt-1 whitespace-pre-wrap break-words muted">
                {task.description}
              </p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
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
              {task.due_date && (
                <time className="text-slate-400" dateTime={task.due_date}>
                  Due {task.due_date}
                </time>
              )}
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
