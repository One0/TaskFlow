"use client";
import { useState } from "react";
import { filterTasks, type TaskFilters } from "@/lib/task-selectors";
import { getTaskStatistics } from "@/lib/task-statistics";
import { TaskSummary } from "./dashboard/task-summary";
import { TaskEditor } from "./dashboard/task-editor";
import { TaskFilterBar } from "./dashboard/task-filters";
import { TaskList } from "./dashboard/task-list";
import { useTaskWorkspace } from "./dashboard/use-task-workspace";

export default function Dashboard() {
  const {
    tasks,
    loading,
    busy,
    error,
    notice,
    editor,
    editingId,
    setEditor,
    load,
    openEditor,
    save,
    toggle,
    remove,
  } = useTaskWorkspace();
  const [filters, setFilters] = useState<TaskFilters>({
    search: "",
    status: "all",
    priority: "all",
  });
  const visible = filterTasks(tasks, filters);
  const locked = busy || editor !== null;
  return (
    <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-8">
      <header className="flex items-center justify-between border-b border-slate-800 py-5">
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="grid size-10 place-items-center rounded-xl bg-indigo-400 text-xl font-black text-slate-950"
          >
            ✓
          </span>
          <div>
            <p className="text-lg font-bold tracking-tight">
              TaskFlow<span className="text-indigo-300">.</span>
            </p>
            <p className="text-xs text-slate-400">PERSONAL WORKSPACE</p>
          </div>
        </div>
        <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">
          v0.1.1
        </span>
      </header>
      <main className="pt-9">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-semibold tracking-widest text-indigo-300">
              YOUR OVERVIEW
            </p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              Make progress visible.
            </h1>
            <p className="mt-2 text-slate-400">
              Organize your work. Focus on what matters.
            </p>
          </div>
          <button
            className="action"
            disabled={loading || locked}
            onClick={() => openEditor()}
          >
            + New task
          </button>
        </div>

        <TaskSummary statistics={getTaskStatistics(tasks)} loading={loading} />
        {error && (
          <div
            role="alert"
            className="mt-5 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-sm text-rose-200"
          >
            {error}
          </div>
        )}
        {notice && (
          <p role="status" className="mt-4 text-sm text-emerald-300">
            {notice}
          </p>
        )}

        {editor && (
          <TaskEditor
            editor={editor}
            editingId={editingId}
            busy={busy}
            setEditor={setEditor}
            save={save}
          />
        )}
        <section className="mt-8" aria-labelledby="tasks-heading">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <h2 id="tasks-heading" className="text-xl font-semibold">
              Your tasks{" "}
              <span className="ml-1 text-sm font-normal text-slate-400">
                {visible.length}
              </span>
            </h2>
            <button
              className="secondary"
              disabled={loading || locked}
              onClick={() => void load()}
            >
              Refresh
            </button>
          </div>

          <TaskFilterBar filters={filters} onChange={setFilters} />
          <TaskList
            visible={visible}
            total={tasks.length}
            loading={loading}
            disabled={locked}
            openEditor={openEditor}
            toggle={toggle}
            remove={remove}
          />
        </section>
      </main>
      <footer className="mt-12 border-t border-slate-800 pt-4 text-xs text-slate-500">
        TaskFlow · Open source · Built for focused work.
      </footer>
    </div>
  );
}
