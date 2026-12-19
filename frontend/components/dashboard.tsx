"use client";
import { useRef, useState } from "react";
import { filterTasks, type TaskFilters } from "@/lib/task-selectors";
import { getTaskStatistics } from "@/lib/task-statistics";
import { sortTasks, type TaskOrder } from "@/lib/task-sort";
import { TaskSort } from "./dashboard/task-sort";
import { TaskSummary } from "./dashboard/task-summary";
import { TaskEditor } from "./dashboard/task-editor";
import { TaskFilterBar } from "./dashboard/task-filters";
import { TaskList } from "./dashboard/task-list";
import { useTaskWorkspace } from "./dashboard/use-task-workspace";

import { WorkspaceNav } from "./dashboard/workspace-nav";
import { useLocalDay } from "./dashboard/use-local-day";
import { groupTasks, type View } from "@/lib/workspace";

const defaults: TaskFilters = { search: "", status: "all", priority: "all" };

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
  const [filters, setFilters] = useState<TaskFilters>(defaults);
  const [view, setView] = useState<View>("Overview");
  const heading = useRef<HTMLHeadingElement>(null);
  const today = useLocalDay();
  const groups = groupTasks(tasks, today);
  const [order, setOrder] = useState<TaskOrder>("default");
  const visible = sortTasks(filterTasks(groups[view], filters), order);
  const locked = busy || editor !== null;
  const overview = view === "Overview";
  return (
    <div className="workspace">
      <header className="workspace-header">
        <span className="text-sm text-slate-400">
          Workspace / <strong className="text-slate-100">{view}</strong>
        </span>
        <button
          className="action"
          disabled={loading || locked}
          onClick={() => openEditor()}
        >
          + New task
        </button>
      </header>
      <WorkspaceNav
        groups={groups}
        view={view}
        priority={filters.priority}
        loading={loading}
        onView={(next) => {
          setView(next);
          setFilters(defaults);
          heading.current?.focus();
        }}
        onPriority={(priority) => {
          setFilters({ ...filters, priority });
          heading.current?.focus();
        }}
      />
      <main className="workspace-main">
        <div className={overview ? "aurora-banner" : "mb-6"}>
          <h1
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
            ref={heading}
            tabIndex={-1}
          >
            {overview ? "Make progress visible." : view}
          </h1>
          {overview && (
            <p className="mt-2 text-slate-200">
              Organize your work. Focus on what matters.
            </p>
          )}
        </div>
        {overview && (
          <TaskSummary
            statistics={getTaskStatistics(tasks)}
            loading={loading}
          />
        )}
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
            <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
              <TaskSort order={order} onChange={setOrder} />
              <button
                className="secondary"
                disabled={loading || locked}
                onClick={() => void load()}
              >
                Refresh
              </button>
            </div>
          </div>

          <TaskFilterBar filters={filters} onChange={setFilters} />
          <TaskList
            today={today}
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
      <footer className="workspace-footer mt-12 border-t border-slate-800 pt-4 text-xs text-slate-500">
        TaskFlow · Open source · Built for focused work.
      </footer>
    </div>
  );
}
