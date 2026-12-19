type Props = {
  active: boolean;
  limit: number;
  skipWeekends: boolean;
  onLimit: (value: number) => void;
  onWeekends: (value: boolean) => void;
  toggle: () => void;
};
export function SuggestionControls({
  active,
  limit,
  skipWeekends,
  onLimit,
  onWeekends,
  toggle,
}: Props) {
  return (
    <section
      aria-label="Smart suggestions"
      className="mt-4 rounded-xl border border-teal-300/25 bg-teal-400/5 p-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold text-teal-200">Smart suggestions</p>
        <span className="text-xs text-slate-300">
          Next 7 days · starting today
        </span>
      </div>
      <p className="mt-1 text-sm text-slate-300">
        Highest priority first, then oldest deadline. Open tasks and manual
        dates count toward the limit.
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <label className="flex items-center gap-2 text-sm">
          Daily limit
          <select
            className="field min-h-11 w-auto"
            value={limit}
            onChange={(event) => onLimit(Number(event.target.value))}
          >
            {Array.from({ length: 9 }, (_, i) => (
              <option key={i} value={i + 1}>
                {i + 1}
              </option>
            ))}
          </select>
        </label>
        <label className="flex min-h-11 items-center gap-2 text-sm">
          <input
            type="checkbox"
            className="size-4 accent-teal-300"
            checked={skipWeekends}
            onChange={(event) => onWeekends(event.target.checked)}
          />
          Skip weekends
        </label>
        <button
          type="button"
          className="secondary min-h-11 grow border-teal-400/40 text-teal-200"
          onClick={toggle}
        >
          {active ? "Clear suggestions" : "Suggest dates"}
        </button>
      </div>
      {active && (
        <p className="mt-2 text-xs text-teal-100">
          Dates update as you edit. Reset skips a task. Manual dates stay fixed.
        </p>
      )}
    </section>
  );
}
