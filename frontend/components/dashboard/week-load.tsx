import { balanceWeek } from "@/lib/balance";
import { capacityWeek } from "@/lib/date-plan";
import type { Task } from "@/lib/tasks";

const short = new Intl.DateTimeFormat("en", {
  weekday: "short",
  timeZone: "UTC",
});

export function WeekLoad({
  tasks,
  start,
  limit,
  setLimit,
  disabled,
  jump,
  review,
}: {
  tasks: readonly Task[];
  start: string;
  limit: number;
  disabled: boolean;
  jump: (date: string) => void;
  review: (button: HTMLButtonElement) => void;
  setLimit: (value: number) => void;
}) {
  const days = capacityWeek(tasks, [], start);
  const count = balanceWeek(tasks, start, limit, true).moves.length;
  const max = Math.max(limit, ...days.map((d) => d.before));
  const over = days.filter((d) => d.before > limit);
  return (
    <section
      aria-label="Weekly workload"
      className="panel mt-5 bg-gradient-to-br from-teal-400/5 to-indigo-500/5 p-3 sm:p-5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold">Weekly workload</h2>
          <p className="text-xs text-slate-300">
            All open tasks · Select a day to open Week
          </p>
        </div>
        <label className="flex items-center gap-2 text-sm">
          Daily task limit
          <select
            className="min-h-11 rounded-lg border border-slate-600 bg-slate-900 px-3"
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
      <div className="mt-4 grid grid-cols-7 gap-1">
        {days.map(({ date, before }) => (
          <button
            type="button"
            disabled={disabled}
            key={date}
            onClick={() => jump(date)}
            className="min-w-0 rounded-lg py-1 text-center text-xs tabular-nums hover:bg-teal-300/10 focus-visible:bg-teal-300/10"
          >
            <strong
              className={before > limit ? "text-amber-200" : "text-teal-200"}
            >
              {before}
            </strong>
            <span
              aria-hidden="true"
              className="relative my-2 flex h-16 items-end justify-center"
            >
              <span
                className="absolute inset-x-0 border-t border-dashed border-slate-400"
                style={{ bottom: (limit / max) * 100 + "%" }}
              />
              <span
                className={
                  "w-3/5 max-w-12 rounded-t-md bg-gradient-to-t " +
                  (before > limit
                    ? "from-orange-500 to-amber-200"
                    : "from-teal-700 to-teal-200")
                }
                style={{ height: (before / max) * 100 + "%" }}
              />
            </span>{" "}
            <time dateTime={date}>
              {short.format(new Date(date))} <br />
              {date.slice(8)}
            </time>{" "}
            <span className="sr-only">
              · Open {date} · Limit {limit}
            </span>
          </button>
        ))}
      </div>
      <p role="status" className="mt-4 text-sm text-slate-200">
        {start} – {days[6].date} · {days.reduce((n, d) => n + d.before, 0)} open
        ·{" "}
        {over.length ? (
          <span className="text-amber-200">
            Over limit:{" "}
            {over
              .map((d) => d.date + " (+" + (d.before - limit) + ")")
              .join(", ")}
          </span>
        ) : (
          "All days within limit"
        )}
      </p>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-300/20 bg-violet-400/10 p-3">
        <p className="text-sm text-violet-100" id="balance-summary">
          {count
            ? count +
              " suggested " +
              (count === 1 ? "move" : "moves") +
              " · Weekdays only"
            : over.length
              ? "No weekday moves available. Review weekend options."
              : "No changes needed."}
        </p>
        <button
          type="button"
          aria-describedby="balance-summary"
          aria-haspopup="dialog"
          className="min-h-11 rounded-xl bg-violet-200 px-4 text-sm font-semibold text-slate-950 hover:bg-violet-100"
          disabled={disabled}
          onClick={(event) => review(event.currentTarget)}
        >
          Smart Balance
        </button>
      </div>
    </section>
  );
}
