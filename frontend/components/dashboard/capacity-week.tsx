import { capacityWeek, type DateChange } from "@/lib/date-plan";
import type { Task } from "@/lib/tasks";

const weekday = new Intl.DateTimeFormat("en", {
  weekday: "short",
  timeZone: "UTC",
});

export function CapacityWeek({
  tasks,
  changes,
  today,
  limit,
}: {
  tasks: readonly Task[];
  changes: DateChange[];
  today: string;
  limit: number;
}) {
  const days = capacityWeek(tasks, changes, today);
  const max = Math.max(limit, ...days.map((d) => d.after));
  const over = days.filter((d) => d.after > limit);
  const outside = changes.filter((c) => c.date > days[6].date).length;
  return (
    <section
      aria-label="Seven-day capacity"
      className="my-4 rounded-xl border border-slate-700 bg-slate-950/40 p-3 text-xs"
    >
      <div className="flex flex-wrap justify-between gap-1 font-semibold">
        <span>Open tasks · limit {limit}/day</span>
        <span className="text-slate-300">Before → After</span>
      </div>
      <div className="mt-4 grid grid-cols-7 gap-1">
        {days.map(({ date, before, after }) => (
          <div key={date} className="min-w-0 text-center tabular-nums">
            <div
              aria-hidden="true"
              className="relative mx-auto flex h-16 max-w-10 items-end justify-center gap-0.5"
            >
              <span
                className="absolute inset-x-0 border-t border-dashed border-slate-400"
                style={{ bottom: (limit / max) * 100 + "%" }}
              />
              <span
                className="w-1/3 rounded-t bg-slate-500"
                style={{ height: (before / max) * 100 + "%" }}
              />
              <span
                className={
                  "w-1/3 rounded-t " +
                  (after > limit ? "bg-amber-300" : "bg-teal-300")
                }
                style={{ height: (after / max) * 100 + "%" }}
              />
            </div>
            <p className="mt-2 break-words">
              <span className="text-slate-300">{before}</span>→
              <strong
                className={after > limit ? "text-amber-200" : "text-teal-200"}
              >
                {after}
              </strong>
            </p>
            <time
              dateTime={date}
              title={date}
              className="mt-1 block text-slate-300"
            >
              {weekday.format(new Date(date))}
              <br />
              {date.slice(8)}
            </time>
          </div>
        ))}
      </div>
      {over.length > 0 && (
        <p className="mt-3 text-amber-200">
          Over limit on {over.map((d) => d.date).join(", ")}. Manual dates will
          be kept.
        </p>
      )}
      {outside > 0 && (
        <p className="mt-2 text-slate-300">
          Changes beyond this week: {outside}
        </p>
      )}
    </section>
  );
}
