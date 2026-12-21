import { useLayoutEffect, useRef } from "react";
import { undoChanges, type Outcome } from "@/lib/date-plan";

export type Report = { rows: Outcome[]; undoing: boolean };
const labels = {
  saved: "Updated",
  matched: "Already set",
  conflict: "Changed elsewhere",
  unconfirmed: "Not confirmed",
};
export function PlanReport({
  report,
  disabled,
  today,
  retry,
  undo,
  dismiss,
}: {
  report: Report;
  disabled: boolean;
  today: string;
  retry: () => void;
  undo: () => void;
  dismiss: () => void;
}) {
  const heading = useRef<HTMLParagraphElement>(null);
  useLayoutEffect(() => {
    heading.current!.focus();
  }, [report]);
  const { rows, undoing } = report;
  const saved = undoChanges(rows).length;
  const pending = rows.filter((row) => row.state === "unconfirmed");
  const stale = !undoing && pending.some((row) => row.date < today);
  const conflicts = rows.filter((row) => row.state === "conflict").length;
  return (
    <section
      className="panel mt-5 border-teal-400/30 p-4 text-sm"
      aria-label="Date changes"
    >
      <p
        ref={heading}
        tabIndex={-1}
        role="status"
        className="font-semibold text-teal-200"
      >
        {undoing ? "Undo" : "Plan"} · {saved} of {rows.length}{" "}
        {undoing ? "restored" : "updated"}
      </p>
      {conflicts > 0 && (
        <p className="mt-2 text-amber-200">
          Changed elsewhere: {conflicts}. Newer edits were kept.
        </p>
      )}
      {pending.length > 0 && (
        <p className="mt-2 text-amber-200">
          Not confirmed: {pending.length}.{" "}
          {stale
            ? "Dates have passed. Refresh and review again."
            : "Retry checks each task before writing."}
        </p>
      )}
      <details className="mt-3" open={conflicts + pending.length > 0}>
        <summary className="cursor-pointer">Results by task</summary>
        {rows.map((row) => (
          <p key={row.task.id} className="mt-2 break-words text-slate-300">
            {row.task.title} · {row.date} · {labels[row.state]}
          </p>
        ))}
      </details>
      {!undoing && saved > 0 && (
        <p className="mt-3 text-xs text-slate-300">
          Undo is available for confirmed changes until reload or the next plan.
        </p>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {!undoing && saved > 0 && (
          <button
            type="button"
            className="action min-h-11"
            disabled={disabled}
            onClick={undo}
          >
            Undo plan
          </button>
        )}
        {pending.length > 0 && !stale && (
          <button
            type="button"
            className="secondary min-h-11"
            disabled={disabled}
            onClick={retry}
          >
            Retry unconfirmed
          </button>
        )}
        <button
          type="button"
          className="secondary min-h-11"
          disabled={disabled}
          onClick={dismiss}
        >
          Dismiss results
        </button>
      </div>
    </section>
  );
}
