import { shiftDay } from "@/lib/reschedule";
import { priorityLabels, type Task } from "@/lib/tasks";
import { calendarDay } from "@/lib/workspace";

export function ProgressRing({ done, total }: { done: number; total: number }) {
  const percent = total ? Math.round((done * 100) / total) : 0;
  return (
    <div
      role="img"
      aria-label={percent + "% complete"}
      className="float-right grid size-16 place-items-center rounded-full p-1 sm:size-24 sm:p-1.5"
      style={{
        background: "conic-gradient(#67efd4 " + percent + "%,#314355 0)",
      }}
    >
      <div className="grid size-full place-content-center rounded-full bg-slate-950/90 text-center font-semibold sm:text-xl">
        {percent}%
        <span className="hidden text-xs text-slate-300 sm:block">Complete</span>
      </div>
    </div>
  );
}

export function HistorySummary({
  tasks,
  today,
  selected,
  choose,
}: {
  tasks: readonly Task[];
  today: string;
  selected: string;
  choose: (day: string) => void;
}) {
  const counts = new Map<string, number>();
  const totals = { high: 0, medium: 0, low: 0 };
  for (const t of tasks) {
    const day = calendarDay(instant(t));
    counts.set(day, (counts.get(day) ?? 0) + 1);
    totals[t.priority]++;
  }
  let cursor = shiftDay(today, -7);
  const days = [];
  for (let i = 0; i < 7; i++) {
    cursor = shiftDay(cursor, 1);
    days.push({ day: cursor, n: counts.get(cursor) ?? 0 });
  }
  const max = Math.max(1, ...days.map((d) => d.n));
  return (
    <div className="mb-6 grid gap-3 lg:grid-cols-[3fr_2fr]">
      <section aria-label="Last update by day" className="panel p-3 sm:p-5">
        <h2 className="font-semibold">Last update by day</h2>
        <p className="muted">
          {days[0].day} – {today}
        </p>
        <div className="mt-2 grid grid-cols-7 gap-1">
          {days.map(({ day, n }) => (
            <button
              key={day}
              title={day}
              aria-pressed={selected === day}
              onClick={() => choose(selected === day ? "" : day)}
              className="flex flex-col items-center justify-end gap-1 rounded-lg border border-transparent py-2 text-xs hover:bg-slate-800 aria-pressed:border-teal-300 aria-pressed:bg-teal-300/10"
            >
              {n}
              <span className="sr-only">
                {n === 1 ? " task on " : " tasks on "}
                {day.slice(0, 8)}
              </span>
              <span
                className="w-3/5 max-w-10 rounded-t bg-linear-to-t from-teal-700 to-teal-200"
                style={{ height: Math.max(2, (52 * n) / max) }}
              />
              <time dateTime={day} className="text-slate-300">
                {day.slice(8)}
              </time>
            </button>
          ))}
        </div>
      </section>
      <section className="panel p-4" aria-label="Completed by priority">
        <h2 className="font-semibold">Completed by priority</h2>
        <p className="muted">All dates</p>
        <div
          className="my-3 flex h-2 overflow-hidden rounded-full bg-slate-800"
          aria-hidden="true"
        >
          {levels.map((p) => (
            <span
              key={p}
              className={colors[p]}
              style={{ flex: totals[p], backgroundColor: "currentColor" }}
            />
          ))}
        </div>
        {levels.map((p) => (
          <p key={p} className="flex justify-between text-sm leading-6">
            <span>
              <span className={colors[p]}>● </span>
              {priorityLabels[p]}
            </span>
            {totals[p]}
          </p>
        ))}
      </section>
    </div>
  );
}
const levels = ["high", "medium", "low"] as const;
export const colors = {
  high: "text-rose-300",
  medium: "text-amber-300",
  low: "text-sky-300",
};
// FastAPI can serialize a UTC timestamp without its offset.
export function instant(t: Task) {
  const iso = t.updated_at;
  return new Date(/Z$|[+-]\d\d:\d\d$/.test(iso) ? iso : iso + "Z");
}
