import { deadlineLabel } from "@/lib/deadline";
import type { Task } from "@/lib/tasks";

const styles = {
  overdue:
    "bg-rose-400/10 text-rose-200 ring-1 ring-inset ring-rose-300/25 before:absolute before:inset-y-5 before:left-0 before:w-1 before:rounded-r-full before:bg-rose-300",
  today: "bg-teal-400/10 text-teal-200",
  upcoming: "bg-sky-400/10 text-sky-200",
  undated: "text-slate-400",
};

const paths = {
  overdue: "M12 3a9 9 0 1 0 .01 0M12 7v6m0 3v.1",
  today: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M10 14h4v3h-4z",
  upcoming: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M11 13l3 2-3 2",
  undated: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M9 15h6",
};

export function DeadlineIndicator({
  task,
  today,
}: {
  task: Task;
  today: string;
}) {
  const { kind, label } = deadlineLabel(task, today);
  return (
    <span
      className="inline-flex flex-wrap items-center gap-2"
      data-deadline={kind}
    >
      {kind !== "closed" && (
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 font-medium ${styles[kind]}`}
        >
          <svg
            aria-hidden="true"
            className="size-4 shrink-0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            viewBox="0 0 24 24"
          >
            <path d={paths[kind]} />
          </svg>
          {label}
        </span>
      )}
      {task.due_date && (
        <time className="text-slate-400 tabular-nums" dateTime={task.due_date}>
          Due {task.due_date}
        </time>
      )}
    </span>
  );
}
