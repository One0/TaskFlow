import { useState } from "react";
import { capacityWeek } from "@/lib/date-plan";
import { statusLabels, priorityLabels, type Task } from "@/lib/tasks";
const label = new Intl.DateTimeFormat("en", {
  weekday: "short",
  day: "numeric",
  month: "short",
  timeZone: "UTC",
});

export function WeekBoard({
  tasks,
  visible,
  start,
  limit,
  disabled,
  create,
  edit,
  schedule,
}: {
  tasks: readonly Task[];
  visible: readonly Task[];
  start: string;
  limit: number;
  disabled: boolean;
  create: (date: string) => void;
  schedule: (task: Task, button: HTMLButtonElement, date?: string) => void;
  edit: (task: Task) => void;
}) {
  const [drag, setDrag] = useState<{
    task: Task;
    button: HTMLButtonElement;
  } | null>(null);
  const [hover, setHover] = useState("");
  const days = capacityWeek(tasks, [], start);
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
      {days.map(({ date, before }) => {
        const allowed =
          drag &&
          !disabled &&
          visible.includes(drag.task) &&
          drag.task.due_date !== date;
        const cards = visible.filter((t) => t.due_date === date);
        return (
          <section
            key={date}
            aria-label={date}
            tabIndex={-1}
            id={"week-" + date}
            data-active={allowed && hover === date ? "yes" : "no"}
            onDragOver={(event) => {
              if (allowed) {
                event.preventDefault();
                setHover(date);
              }
            }}
            onDrop={(event) => {
              event.preventDefault();
              if (allowed) schedule(drag.task, drag.button, date);
              setDrag(null);
            }}
            className="scroll-mt-4 focus:ring-2 focus:ring-teal-300 data-[active=yes]:ring-2 data-[active=yes]:ring-teal-300 min-w-0 rounded-2xl border border-slate-700 bg-slate-900/50 p-2"
          >
            <h3 className="flex flex-wrap items-center justify-between gap-1 px-1 text-sm font-semibold">
              <time dateTime={date}>{label.format(new Date(date))}</time>
              <span
                className={before > limit ? "text-amber-200" : "text-teal-200"}
              >
                {before}/{limit}
              </span>
            </h3>
            {cards.map((task) => (
              <article
                key={task.id}
                className="mt-2 rounded-xl border border-slate-700 bg-slate-800/80 p-2"
              >
                <span
                  className={
                    "text-xs " +
                    (task.priority === "high"
                      ? "text-rose-200"
                      : "text-sky-200")
                  }
                >
                  {priorityLabels[task.priority]} priority
                </span>
                <button
                  type="button"
                  className="block min-h-11 w-full text-left text-sm font-medium [overflow-wrap:anywhere]"
                  aria-label={"Edit " + task.title}
                  disabled={disabled}
                  onClick={() => edit(task)}
                >
                  {task.title}
                </button>
                <p className="text-xs text-slate-300">
                  {statusLabels[task.status]}
                </p>
                <button
                  type="button"
                  className="mt-1 min-h-11 w-full cursor-grab rounded-lg bg-teal-300/10 text-sm text-teal-200"
                  aria-label={"Move " + task.title}
                  aria-haspopup="dialog"
                  disabled={disabled}
                  draggable={!disabled}
                  onDragStart={(event) => {
                    event.dataTransfer.setData("text/plain", String(task.id));
                    event.dataTransfer.effectAllowed = "move";
                    setHover("");
                    setDrag({ task, button: event.currentTarget });
                  }}
                  onDragEnd={() => setDrag(null)}
                  onClick={(event) => schedule(task, event.currentTarget)}
                >
                  Move
                </button>
              </article>
            ))}
            {!cards.length && (
              <p className="my-4 text-center text-xs text-slate-400">
                {before ? "Filtered out" : "Free day"}
              </p>
            )}
            <button
              type="button"
              className="mt-2 min-h-11 w-full rounded-lg border border-dashed border-slate-600 text-sm text-teal-200 hover:bg-teal-400/10"
              aria-label={"Add task for " + date}
              disabled={disabled}
              onClick={() => create(date)}
            >
              + Add
            </button>
          </section>
        );
      })}
    </div>
  );
}
