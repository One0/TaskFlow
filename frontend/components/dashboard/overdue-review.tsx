import { useLayoutEffect, useRef, useState } from "react";
import { CapacityWeek } from "./capacity-week";
import type { DateChange } from "@/lib/date-plan";
import { SuggestionControls } from "./suggestion-controls";
import { suggestDates } from "@/lib/suggestions";
import { reviewPlan } from "@/lib/overdue-review";
import { shiftDay } from "@/lib/reschedule";
import { deadlineLabel } from "@/lib/deadline";
import type { Task } from "@/lib/tasks";

type Props = {
  tasks: readonly Task[];
  overdue: readonly Task[];
  today: string;
  close: () => void;
  apply: (changes: DateChange[]) => void;
  replacesReport: boolean;
};

export function OverdueReview({
  tasks,
  overdue,
  today,
  close,
  apply,
  replacesReport,
}: Props) {
  const modal = useRef<HTMLDialogElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const [manual, setManual] = useState(new Map<number, string>());
  const [active, setActive] = useState(false);
  const [limit, setLimit] = useState(3);
  const [skipWeekends, setSkipWeekends] = useState(false);
  const suggestions = active
    ? suggestDates(tasks, manual, today, limit, skipWeekends)
    : null;
  const draft = new Map(manual);
  suggestions?.dates.forEach((date, id) => draft.set(id, date));
  const [previewDay, setPreviewDay] = useState<string | null>(null);
  const preview = previewDay !== null;
  const { rows, changes, expired } = reviewPlan(overdue, draft, today);
  const invalid = expired || changes.some(({ date }) => date.length !== 10);
  const shortcuts = [
    ["Today", today],
    ["Tomorrow", shiftDay(today, 1)],
  ] as const;
  useLayoutEffect(() => {
    const node = modal.current!;
    node.showModal();
    return () => node.close();
  }, []);
  useLayoutEffect(() => {
    title.current!.focus();
  }, [preview]);
  function choose(id: number, date: string | null) {
    setManual((previous) => {
      const next = new Map(previous);
      if (date !== null && (date || active)) next.set(id, date);
      else next.delete(id);
      return next;
    });
  }
  function toggleSuggestions() {
    if (active) setManual(new Map([...manual].filter(([, date]) => date)));
    setActive(!active);
  }
  function source(id: number) {
    if (!suggestions) return null;
    if (suggestions.dates.has(id))
      return (
        <p className="mt-1 text-xs text-teal-200">
          Suggested · first available day
        </p>
      );
    if (!manual.has(id))
      return (
        <p className="mt-1 text-xs text-amber-200">
          No space in 7 days · unchanged
        </p>
      );
    return (
      <p className="mt-1 text-xs text-slate-300">
        {manual.get(id) ? "Manual date" : "Skipped"}
      </p>
    );
  }
  function dismiss() {
    if (
      !changes.length ||
      window.confirm(
        "Discard your draft dates? Your tasks will stay unchanged.",
      )
    )
      close();
  }
  return (
    <dialog
      ref={modal}
      aria-labelledby="review-title"
      aria-describedby="review-hint"
      onCancel={(event) => {
        event.preventDefault();
        if (preview) setPreviewDay(null);
        else dismiss();
      }}
      className="panel m-auto w-[min(42rem,95vw)] max-h-[94dvh] overflow-y-auto p-0 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm"
    >
      <form
        className="flex max-h-[92dvh] flex-col"
        onSubmit={(event) => {
          event.preventDefault();
          if (!preview) setPreviewDay(today);
        }}
      >
        <header className="border-b border-slate-700 px-4 py-4 sm:px-6">
          <p className="mb-1 text-xs font-semibold tracking-widest text-teal-300">
            DATE PLANNER
          </p>
          <h2
            id="review-title"
            tabIndex={-1}
            ref={title}
            className="text-xl font-semibold"
          >
            {preview ? "Plan preview" : "Overdue review"}
          </h2>
          <p id="review-hint" className="mt-1 text-sm text-slate-300">
            {preview
              ? "Review the dates. Apply saves each task separately."
              : "All overdue tasks, oldest first. Pick dates to preview without saving."}
          </p>
          <p role="status" className="mt-2 text-sm text-teal-200">
            {changes.length} planned · {rows.length - changes.length} unchanged
            {suggestions && (
              <span className="block text-xs text-slate-300">
                {suggestions.dates.size} suggested · {suggestions.overflow}{" "}
                without a free slot
              </span>
            )}
          </p>
          {invalid && (
            <p role="alert" className="mt-2 text-sm text-rose-200">
              Choose a date from today through 9999-12-31.
            </p>
          )}
        </header>
        {preview ? (
          <div key="preview" className="min-h-24 overflow-y-auto px-4 sm:px-6">
            <CapacityWeek
              tasks={tasks}
              changes={changes}
              today={today}
              limit={limit}
            />
            {previewDay !== today && (
              <p role="alert" className="text-amber-200">
                Day changed. Edit and preview again.
              </p>
            )}
            {replacesReport && (
              <p className="text-amber-200">
                Applying replaces the previous results and Undo.
              </p>
            )}
            <ol className="divide-y divide-slate-700">
              {changes.map(({ task, date }) => (
                <li className="py-4" key={task.id}>
                  <p className="break-words font-semibold">{task.title}</p>
                  {source(task.id)}
                  <div className="mt-2 flex flex-wrap items-center gap-2 text-sm tabular-nums">
                    <span className="text-rose-200">From {task.due_date}</span>
                    <span aria-hidden="true">→</span>
                    <span className="rounded-lg bg-teal-400/10 px-2 py-1 text-teal-200">
                      To {date}
                    </span>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        ) : (
          <div key="edit" className="min-h-24 overflow-y-auto px-4 sm:px-6">
            <SuggestionControls
              active={active}
              limit={limit}
              skipWeekends={skipWeekends}
              onLimit={setLimit}
              onWeekends={setSkipWeekends}
              toggle={toggleSuggestions}
            />
            <ol className="divide-y divide-slate-700">
              {rows.map((task) => {
                const value = draft.get(task.id) ?? "";
                return (
                  <li key={task.id} className="py-4">
                    <p className="break-words font-semibold">{task.title}</p>
                    {source(task.id)}
                    <p className="mt-1 text-sm text-rose-200">
                      {task.due_date} · {deadlineLabel(task, today).label} ·{" "}
                      {task.priority} priority
                    </p>
                    <div
                      role="group"
                      aria-label={task.title}
                      className="mt-3 flex flex-wrap items-center gap-2"
                    >
                      <input
                        aria-label={`New date for ${task.title}`}
                        type="date"
                        min={today}
                        max="9999-12-31"
                        className="field min-h-11 w-full min-w-0 sm:w-44"
                        value={value}
                        onChange={(e) => choose(task.id, e.currentTarget.value)}
                        aria-invalid={Boolean(
                          value && (value < today || value.length !== 10),
                        )}
                      />
                      {shortcuts.map(([label, date]) => (
                        <button
                          type="button"
                          key={label}
                          aria-pressed={value === date}
                          className="min-h-11 rounded-lg border border-slate-700 px-2 text-sm hover:border-teal-400 aria-pressed:border-teal-300 aria-pressed:bg-teal-400/10 aria-pressed:text-teal-200"
                          onClick={() => choose(task.id, date)}
                        >
                          {label}
                        </button>
                      ))}
                      <button
                        type="button"
                        disabled={!value}
                        onClick={() => choose(task.id, "")}
                        className="min-h-11 px-1 text-sm text-slate-300"
                      >
                        Reset
                      </button>
                      {active && manual.has(task.id) && (
                        <button
                          className="min-h-11 text-sm text-teal-200"
                          type="button"
                          onClick={() => choose(task.id, null)}
                        >
                          Use suggestion
                        </button>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        )}
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-700 px-4 py-3 sm:px-6">
          {!preview && (
            <button
              className="secondary min-h-11 px-2"
              type="button"
              onClick={dismiss}
            >
              {changes.length ? "Discard draft" : "Cancel"}
            </button>
          )}
          {/* Keep the edit click from submitting the newly rendered form action. */}
          {preview ? (
            <>
              <button
                key="edit-draft"
                type="button"
                className="secondary min-h-11 px-3"
                onClick={() => setPreviewDay(null)}
              >
                Edit draft
              </button>
              <button
                type="button"
                className="action min-h-11 px-3"
                disabled={invalid || previewDay !== today || !changes.length}
                onClick={() => apply(changes)}
              >
                Apply plan
              </button>
            </>
          ) : (
            <button
              key="preview-plan"
              type="submit"
              className="action min-h-11 px-3"
              disabled={!changes.length || invalid}
            >
              Preview plan
            </button>
          )}
        </footer>
      </form>
    </dialog>
  );
}
