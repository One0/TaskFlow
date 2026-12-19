import type { ComponentProps } from "react";
import { shiftDay } from "@/lib/reschedule";
import { upcomingDays } from "@/lib/upcoming";
import { TaskList } from "./task-list";

const label = new Intl.DateTimeFormat("en-US", {
  weekday: "long",
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

type Props = Omit<ComponentProps<typeof TaskList>, "grouped" | "loading"> & {
  create: (date: string) => void;
  clear: () => void;
  failed: boolean;
};

export function UpcomingTimeline({ create, clear, failed, ...list }: Props) {
  const tomorrow = shiftDay(list.today, 1);
  const groups = upcomingDays(list.visible);
  if (!groups.length) {
    if (failed) return null;
    return (
      <div className="panel p-6 text-center">
        <p className="text-lg font-semibold">
          {list.total ? "No matching tasks" : "No upcoming tasks"}
        </p>
        <p className="muted mt-2">
          {list.total
            ? "Clear filters to see all upcoming dates."
            : "Open tasks due after today will appear here."}
        </p>
        <button
          type="button"
          className="secondary mt-4"
          disabled={list.disabled}
          onClick={list.total ? clear : () => create(tomorrow)}
        >
          {list.total ? "Clear filters" : "Add task for tomorrow"}
        </button>
      </div>
    );
  }
  return (
    <div className="ml-1 border-l border-slate-700 pl-4 sm:ml-2 sm:pl-6">
      {groups.map(({ date, tasks }) => (
        <section
          key={date}
          aria-labelledby={"day-" + date}
          className="relative mb-5"
        >
          <div className="mb-2 flex items-center justify-between gap-2">
            <h3
              id={"day-" + date}
              className="flex flex-wrap items-center gap-x-2 gap-y-1 font-semibold"
            >
              <span
                aria-hidden="true"
                className="absolute -left-[1.4rem] size-3 rounded-full border-2 border-teal-300 bg-slate-950 ring-4 ring-[#0b0f16] sm:-left-[1.9rem]"
              />
              {date === tomorrow && (
                <span className="text-teal-200">Tomorrow</span>
              )}
              <time dateTime={date} className="text-sm text-slate-200">
                {label.format(new Date(date + "T12:00:00Z"))}
              </time>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-medium text-slate-300">
                {tasks.length}
              </span>
            </h3>
            <button
              type="button"
              disabled={list.disabled}
              aria-label={"Add task for " + date}
              onClick={() => create(date)}
              className="grid size-11 shrink-0 place-items-center rounded-lg text-xl text-teal-200 enabled:hover:bg-teal-400/10"
            >
              +
            </button>
          </div>
          <TaskList {...list} grouped visible={tasks} loading={false} />
        </section>
      ))}
    </div>
  );
}
