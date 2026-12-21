import { useLayoutEffect, useRef, useState } from "react";
import { openLoad, shiftDay } from "@/lib/reschedule";
import type { Task } from "@/lib/tasks";

type Props = {
  task: Task;
  initialDate?: string;
  tasks: readonly Task[];
  today: string;
  busy: boolean;
  save: (task: Task, date: string | null) => Promise<void>;
  close: () => void;
};

export function RescheduleDialog({
  task,
  initialDate,
  tasks,
  today,
  busy,
  save,
  close,
}: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef(false);
  const [custom, setCustom] = useState(initialDate ?? task.due_date ?? "");
  const [failure, setFailure] = useState("");
  const choices = [
    ["Today", today],
    ["Tomorrow", shiftDay(today, 1)],
    ["In a week", shiftDay(today, 7)],
  ] as const;

  useLayoutEffect(() => {
    const node = dialog.current!;
    node.showModal();
    return () => node.close();
  }, []);

  async function submit(date: string | null) {
    if (pending.current) return;
    pending.current = true;
    setFailure("");
    try {
      await save(task, date);
      close();
    } catch (error) {
      setFailure(
        error instanceof Error
          ? error.message
          : "Could not change the due date.",
      );
    } finally {
      pending.current = false;
    }
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="schedule-heading"
      aria-describedby="schedule-task"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending.current) close();
      }}
      className="panel m-auto max-h-[92dvh] w-[min(28rem,94vw)] overflow-y-auto p-5 text-slate-100 shadow-2xl backdrop:bg-slate-950/75 backdrop:backdrop-blur-sm"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="schedule-heading" className="text-xl font-semibold">
          Reschedule
        </h2>
        <button
          type="button"
          className="secondary min-h-11"
          disabled={busy}
          onClick={close}
        >
          Cancel
        </button>
      </div>
      <p id="schedule-task" className="mt-3 break-words font-medium">
        {task.title}
      </p>
      <p className="muted mt-1">Current date · {task.due_date ?? "None"}</p>
      <p className="muted mt-4">Other open tasks across the workspace</p>
      <div className="mt-2 grid gap-2">
        {choices.map(([name, date]) => (
          <button
            type="button"
            key={name}
            disabled={busy || date === task.due_date}
            onClick={() => void submit(date)}
            className="flex items-center justify-between gap-2 rounded-xl border border-slate-700 bg-slate-900/60 px-3 py-2 text-left enabled:hover:border-teal-300"
          >
            <span className="text-sm font-semibold">
              {name}
              <time
                dateTime={date}
                className="block text-xs font-normal tabular-nums text-slate-300"
              >
                {date}
              </time>
            </span>
            <span className="rounded-full bg-teal-400/10 px-2 py-1 text-xs font-medium text-teal-200">
              {openLoad(tasks, task.id, date)} open
            </span>
          </button>
        ))}
      </div>
      <form
        className="mt-4 border-t border-slate-700 pt-4"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(custom);
        }}
      >
        <label className="block text-sm font-medium">
          Custom date
          <input
            className="field mt-2 w-full min-w-0"
            type="date"
            required
            min="1000-01-01"
            max="9999-12-31"
            disabled={busy}
            value={custom}
            onChange={(e) => setCustom(e.target.value)}
          />
        </label>
        <p aria-live="polite" className="muted mt-2">
          {custom &&
            `${openLoad(tasks, task.id, custom)} other open on this date`}
        </p>
        {failure && (
          <p role="alert" className="mt-3 break-words text-sm text-rose-200">
            {failure}
          </p>
        )}
        {busy && (
          <p role="status" className="mt-3 text-sm text-teal-200">
            Saving date…
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <button
            className="min-h-11 px-1 text-sm text-rose-200"
            type="button"
            disabled={busy || task.due_date === null}
            onClick={() => void submit(null)}
          >
            Remove date
          </button>
          <button
            type="submit"
            className="action min-h-11"
            disabled={busy || !custom || custom === task.due_date}
          >
            Apply date
          </button>
        </div>
      </form>
    </dialog>
  );
}
