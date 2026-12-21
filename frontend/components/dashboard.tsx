"use client";
import { Commands } from "./dashboard/commands";
import { Analytics } from "./dashboard/analytics";
import { ProgressRing } from "./dashboard/history-summary";
import { CompletedView } from "./dashboard/completed-view";
import { BalanceDialog } from "./dashboard/balance-dialog";
import { flushSync } from "react-dom";
import { WeekBoard } from "./dashboard/week-board";
import { WeekLoad } from "./dashboard/week-load";
import { useLayoutEffect, useRef, useState } from "react";
import { UpcomingTimeline } from "./dashboard/upcoming-timeline";
import { shiftDay } from "@/lib/reschedule";
import type { Task } from "@/lib/tasks";
import { PlanReport } from "./dashboard/plan-report";
import { OverdueReview } from "./dashboard/overdue-review";
import { RescheduleDialog } from "./dashboard/reschedule-dialog";
import { filterTasks, type TaskFilters } from "@/lib/task-selectors";
import { getTaskStatistics } from "@/lib/task-statistics";
import { sortTasks, type TaskOrder } from "@/lib/task-sort";
import { DueNowToggle } from "./dashboard/due-now-toggle";
import { TaskSort } from "./dashboard/task-sort";
import { TodayOutlook, TodayEmpty, TodaySummary } from "./dashboard/today-view";
import { TaskSummary } from "./dashboard/task-summary";
import { TaskEditor } from "./dashboard/task-editor";
import { TaskFilterBar } from "./dashboard/task-filters";
import { TaskList } from "./dashboard/task-list";
import { useTaskWorkspace } from "./dashboard/use-task-workspace";

import { WorkspaceNav } from "./dashboard/workspace-nav";
import { useLocalDay } from "./dashboard/use-local-day";
import { dueNowTasks, groupTasks, type View } from "@/lib/workspace";

const defaults: TaskFilters = { search: "", status: "all", priority: "all" };

export default function Dashboard() {
  const {
    historyChanges,
    undoStatus,
    canUndo,
    tasks,
    listFailed,
    loading,
    busy,
    error,
    notice,
    editor,
    editingId,
    setEditor,
    load,
    openEditor: beginEdit,
    save,
    reschedule,
    planning,
    report,
    setReport,
    applyPlan,
    undoPlan,
    retryPlan,
    toggle,
    remove,
  } = useTaskWorkspace();
  const [filters, setFilters] = useState<TaskFilters>(defaults);
  const [view, setView] = useState<View>("Overview");
  const heading = useRef<HTMLHeadingElement>(null);
  const editorSource = useRef<Element | null>(null);
  function openEditor(...args: Parameters<typeof beginEdit>) {
    editorSource.current = document.activeElement;
    beginEdit(...args);
  }
  useLayoutEffect(() => {
    const source = editorSource.current;
    if (editor || !source) return;
    editorSource.current = null;
    if (source instanceof HTMLButtonElement && source.isConnected)
      source.focus();
    if (document.activeElement !== source || source === document.body)
      heading.current?.focus();
  }, [editor]);
  const [preview, setPreview] = useState<{
    day: string;
    tasks: readonly Task[];
    start: string;
  } | null>(null);
  const [reviewing, setReviewing] = useState(false);
  const [scheduled, setScheduled] = useState<{
    task: Task;
    date?: string;
  } | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);
  useLayoutEffect(() => {
    if (!scheduled && !reviewing && !preview && trigger.current) {
      // The confirmed date may remove the row from the active view.
      const target = trigger.current.isConnected
        ? trigger.current
        : heading.current;
      trigger.current = null;
      target?.focus();
    }
  }, [scheduled, reviewing, preview]);
  const today = useLocalDay();
  const [week, setWeek] = useState(false);
  const [anchor, setAnchor] = useState("");
  const tomorrow = shiftDay(today, 1);
  const [limit, setLimit] = useState(4);
  const groups = groupTasks(tasks, today);
  const [order, setOrder] = useState<TaskOrder>("default");
  const [dueNow, setDueNow] = useState(false);
  const scope = dueNow ? dueNowTasks(tasks, today) : groups[view];
  const upcoming = !dueNow && view === "Upcoming";
  const board = upcoming && week;
  const start = board && anchor > tomorrow ? anchor : tomorrow;
  const end = shiftDay(start, 7);
  const dayCount = upcoming ? new Set(scope.map((t) => t.due_date)).size : 0;
  const activeOrder =
    upcoming && (order === "latest" || order === "earliest")
      ? "default"
      : order;
  const visible = sortTasks(
    filterTasks(
      board
        ? scope.filter((t) => t.due_date! >= start && t.due_date! < end)
        : scope,
      filters,
    ),
    activeOrder,
  );
  const title = dueNow ? "Due Now" : view;
  const locked =
    busy ||
    editor !== null ||
    scheduled !== null ||
    reviewing ||
    preview !== null;
  const completed = title === "Completed";
  const analytics = title === "Analytics";
  const isToday = title === "Today";
  const createTask = () =>
    openEditor(undefined, isToday ? today : upcoming ? start : null);
  function schedule(task: Task, button: HTMLButtonElement, date?: string) {
    trigger.current = button;
    setScheduled({ task, date });
  }
  const listProps = {
    today,
    visible,
    disabled: locked,
    openEditor,
    schedule,
    toggle,
    remove,
  };
  function navigate(next: View, priority: Task["priority"] | "all" = "all") {
    setDueNow(false);
    setView(next);
    setFilters({ ...defaults, priority });
    heading.current?.focus();
  }
  function restoreStatus() {
    heading.current!.focus();
    void undoStatus();
  }
  const overview = !dueNow && view === "Overview";
  return (
    <div className="workspace">
      <a className="skip" href="#workspace-title">
        Skip to main content
      </a>
      <WorkspaceNav
        create={createTask}
        locked={locked}
        groups={groups}
        view={dueNow ? null : view}
        scope={scope}
        priority={filters.priority}
        loading={loading}
        onView={navigate}
        onPriority={(priority) => {
          if (analytics) setView("All Tasks");
          setFilters({ ...filters, priority });
          heading.current?.focus();
        }}
      />
      <header className="workspace-header">
        <span className="text-sm text-slate-400">
          Workspace / <strong className="text-slate-100">{title}</strong>
        </span>
        <Commands
          undo={canUndo ? restoreStatus : undefined}
          disabled={locked || loading}
          tasks={tasks}
          navigate={navigate}
          edit={openEditor}
          create={createTask}
          sort={() => {
            setOrder("high");
            navigate("All Tasks");
          }}
        />
        <button
          id="create-task"
          className="action"
          disabled={loading || locked}
          onClick={createTask}
        >
          + New task
        </button>
      </header>
      <main className="workspace-main">
        <div
          className={
            overview || upcoming || completed || analytics || isToday
              ? "aurora-banner"
              : "mb-6"
          }
        >
          {completed && !loading && !listFailed && (
            <ProgressRing done={scope.length} total={tasks.length} />
          )}
          <h1
            id="workspace-title"
            className="text-3xl font-semibold tracking-tight sm:text-4xl"
            ref={heading}
            tabIndex={-1}
          >
            {overview ? "Make progress visible." : title}
          </h1>
          {analytics && (
            <p className="mt-2 text-slate-200">
              Workspace progress and weekly workload
            </p>
          )}
          {completed && !loading && !listFailed && (
            <p className="mt-2 text-slate-200">
              {scope.length} of {tasks.length} done ·{" "}
              {tasks.length - scope.length} open
            </p>
          )}
          {upcoming && !loading && !listFailed && (
            <p className="mt-2 text-slate-200">
              {scope.length} open {scope.length === 1 ? "task" : "tasks"} ·{" "}
              {dayCount} scheduled {dayCount === 1 ? "day" : "days"}
            </p>
          )}
          {dueNow && (
            <p className="mt-2 text-sm text-slate-300">
              Open tasks due today or earlier · {today}
            </p>
          )}
          {overview && (
            <p className="mt-2 text-slate-200">
              Organize your work. Focus on what matters.
            </p>
          )}
        </div>
        {(overview || isToday) && !loading && !listFailed && (
          <div className="my-4 flex flex-wrap gap-2">
            <button
              className="secondary"
              disabled={locked}
              onClick={() => {
                setView("Upcoming");
                setWeek(true);
                setAnchor(tomorrow);
                setFilters(defaults);
                heading.current?.focus();
              }}
            >
              Plan upcoming week
            </button>
            <button
              className="secondary"
              disabled={locked}
              onClick={() => {
                setView("Analytics");
                setFilters(defaults);
                heading.current?.focus();
              }}
            >
              View analytics
            </button>
            {overview && (
              <button
                className="secondary"
                disabled={locked}
                onClick={() => openEditor(undefined, today)}
              >
                Add for today
              </button>
            )}
          </div>
        )}
        {upcoming && !loading && !listFailed && (
          <>
            <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
              <div
                role="group"
                aria-label="Upcoming view"
                className="flex gap-1 rounded-xl bg-slate-900 p-1"
              >
                {["Timeline", "Week"].map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={week === (mode === "Week")}
                    disabled={locked}
                    className="min-h-11 rounded-lg px-4 text-sm aria-pressed:bg-teal-300 aria-pressed:text-slate-950"
                    onClick={() => setWeek(mode === "Week")}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              {week && (
                <div className="flex flex-wrap gap-2">
                  <button
                    className="secondary min-h-11"
                    aria-label="Previous week"
                    disabled={locked || start === tomorrow}
                    onClick={() => setAnchor(shiftDay(start, -7))}
                  >
                    ←
                  </button>
                  <button
                    className="secondary min-h-11"
                    disabled={locked}
                    onClick={() => setAnchor("")}
                  >
                    Next 7 days
                  </button>
                  <button
                    className="secondary min-h-11"
                    aria-label="Next week"
                    disabled={locked}
                    onClick={() => setAnchor(end)}
                  >
                    →
                  </button>
                </div>
              )}
            </div>
            <WeekLoad
              tasks={scope}
              start={start}
              limit={limit}
              setLimit={setLimit}
              disabled={locked}
              review={(button) => {
                trigger.current = button;
                setPreview({ day: today, tasks: scope, start });
              }}
              jump={(date) => {
                // Commit the board before focusing a lane that may not be mounted yet.
                flushSync(() => {
                  setWeek(true);
                  setAnchor(start);
                });
                document.getElementById("week-" + date)!.focus();
              }}
            />
          </>
        )}
        {upcoming && !loading && listFailed && (
          <p className="panel p-6 text-center">
            Unable to confirm upcoming dates. Use Refresh to try again.
          </p>
        )}
        {isToday && !loading && listFailed && (
          <p className="panel p-6 text-center">
            Unable to confirm today’s schedule. Use Refresh to try again.
          </p>
        )}
        {isToday && !loading && !listFailed && (
          <TodaySummary
            day={today}
            tasks={scope}
            status={filters.status}
            onStatus={(status) => setFilters({ ...filters, status })}
          />
        )}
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

        {canUndo && (
          <button
            className="secondary mt-2"
            disabled={locked || loading}
            onClick={restoreStatus}
          >
            Undo status change
          </button>
        )}
        {planning ? (
          <p className="panel mt-5 p-4 text-teal-200" role="status">
            Checking and updating dates… Keep this page open.
          </p>
        ) : (
          report && (
            <PlanReport
              report={report}
              disabled={loading || locked}
              today={today}
              retry={() => void retryPlan(report)}
              undo={() => {
                if (
                  window.confirm(
                    "Restore the previous dates of confirmed updates? This replaces the current report and retry list.",
                  )
                )
                  void undoPlan(report);
              }}
              dismiss={() => {
                if (
                  window.confirm(
                    "Dismiss these results and clear Undo and retry options?",
                  )
                ) {
                  setReport(null);
                  heading.current?.focus();
                }
              }}
            />
          )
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
        {analytics ? (
          <Analytics
            review={(rangeStart, button) => {
              trigger.current = button;
              setPreview({ day: today, tasks, start: rangeStart });
            }}
            setLimit={setLimit}
            create={(date) => openEditor(undefined, date)}
            tasks={tasks}
            overdue={groups.Overdue}
            today={today}
            limit={limit}
            loading={loading}
            failed={listFailed}
            disabled={locked}
            refresh={load}
          />
        ) : completed ? (
          <CompletedView
            rows={visible}
            count={scope.length}
            filters={filters}
            change={setFilters}
            loading={loading}
            failed={listFailed}
            disabled={locked}
            refresh={load}
            edit={openEditor}
            remove={remove}
            changes={historyChanges}
            today={today}
            tasks={scope}
          />
        ) : (
          <div
            className={
              isToday
                ? "grid gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]"
                : "contents"
            }
          >
            <section className="mt-8 min-w-0" aria-labelledby="tasks-heading">
              <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <h2 id="tasks-heading" className="text-xl font-semibold">
                    {board ? "Week" : upcoming ? "Timeline" : "Your tasks"}{" "}
                    <span className="ml-1 text-sm font-normal text-slate-400">
                      {visible.length}
                    </span>
                  </h2>
                  <DueNowToggle
                    active={dueNow}
                    disabled={loading || locked}
                    onChange={setDueNow}
                  />
                  {groups.Overdue.length > 0 && (
                    <button
                      type="button"
                      className="min-h-11 rounded-xl border border-rose-300/30 bg-rose-400/10 px-3 text-sm font-medium text-rose-200 hover:bg-rose-400/20"
                      aria-haspopup="dialog"
                      disabled={loading || locked}
                      onClick={(event) => {
                        trigger.current = event.currentTarget;
                        setReviewing(true);
                      }}
                    >
                      Review overdue · {groups.Overdue.length}
                    </button>
                  )}
                </div>
                <div className="flex w-full min-w-0 items-center gap-2 sm:w-auto">
                  <TaskSort
                    withinDay={upcoming}
                    order={activeOrder}
                    onChange={setOrder}
                  />
                  <button
                    className="secondary"
                    disabled={loading || locked}
                    onClick={() => void load()}
                  >
                    Refresh
                  </button>
                </div>
              </div>

              {upcoming && (
                <p className="mb-3 text-sm text-slate-400">
                  {board
                    ? "Drag Move to another day or select Move to change the date."
                    : "Earliest day first. Sorting applies within each day."}
                </p>
              )}
              <TaskFilterBar filters={filters} onChange={setFilters} />
              {board && !loading && !listFailed ? (
                <WeekBoard
                  schedule={schedule}
                  start={start}
                  limit={limit}
                  tasks={scope}
                  visible={visible}
                  disabled={locked}
                  edit={openEditor}
                  create={(date) => openEditor(undefined, date)}
                />
              ) : upcoming && !loading ? (
                <UpcomingTimeline
                  {...listProps}
                  total={scope.length}
                  failed={listFailed}
                  create={(date) => openEditor(undefined, date)}
                  clear={() => {
                    setFilters(defaults);
                    heading.current?.focus();
                  }}
                />
              ) : isToday && !loading && visible.length === 0 ? (
                !listFailed && (
                  <TodayEmpty
                    filtered={scope.length > 0}
                    disabled={locked}
                    create={createTask}
                    clear={() => {
                      setFilters(defaults);
                      heading.current?.focus();
                    }}
                  />
                )
              ) : dueNow && !loading && visible.length === 0 ? (
                <div className="panel p-8 text-center">
                  {scope.length > 0 ? (
                    <>
                      <p className="font-semibold">No matching tasks</p>
                      <button
                        className="secondary mt-3"
                        onClick={() => setFilters(defaults)}
                      >
                        Clear filters
                      </button>
                    </>
                  ) : (
                    <>
                      <p className="font-semibold">
                        {error
                          ? "Unable to confirm deadlines"
                          : "Nothing due right now"}
                      </p>
                      <button
                        className="secondary mt-3"
                        onClick={() => {
                          setDueNow(false);
                          heading.current?.focus();
                        }}
                      >
                        Back to {view}
                      </button>
                    </>
                  )}
                </div>
              ) : (
                <TaskList
                  {...listProps}
                  total={tasks.length}
                  loading={loading}
                />
              )}
            </section>
            {isToday && !loading && !listFailed && (
              <TodayOutlook
                tasks={groups.Upcoming}
                start={tomorrow}
                limit={limit}
                disabled={locked}
                edit={openEditor}
                jump={(date) => {
                  flushSync(() => {
                    setWeek(true);
                    setView("Upcoming");
                    setAnchor(tomorrow);
                    setFilters(defaults);
                  });
                  document.getElementById("week-" + date)!.focus();
                }}
              />
            )}
          </div>
        )}
        {preview && (
          <BalanceDialog
            tasks={preview.tasks}
            start={preview.start}
            limit={limit}
            expired={preview.day !== today}
            replacesReport={report !== null}
            close={() => setPreview(null)}
            apply={(changes) => {
              trigger.current = null;
              setPreview(null);
              heading.current?.focus();
              void applyPlan(changes);
            }}
          />
        )}
        {reviewing && (
          <OverdueReview
            replacesReport={report !== null}
            apply={(changes) => {
              trigger.current = null;
              setReviewing(false);
              heading.current?.focus();
              void applyPlan(changes);
            }}
            tasks={tasks}
            overdue={groups.Overdue}
            today={today}
            close={() => setReviewing(false)}
          />
        )}
        {scheduled && (
          <RescheduleDialog
            task={scheduled.task}
            initialDate={scheduled.date}
            tasks={tasks}
            today={today}
            busy={busy}
            save={reschedule}
            close={() => setScheduled(null)}
          />
        )}
      </main>
      <footer className="workspace-footer mt-12 border-t border-slate-800 pt-4 text-xs text-slate-400">
        TaskFlow · Open source · Built for focused work.
      </footer>
    </div>
  );
}
