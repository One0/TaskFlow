import { matches, useReopen } from "./use-reopen";
import { runPlan, undoChanges, type DateChange } from "@/lib/date-plan";
import type { Report } from "./plan-report";
import { rescheduleTask } from "@/lib/reschedule";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  api,
  emptyTask,
  toInput,
  type Task,
  type TaskInput,
} from "@/lib/tasks";
const message = (error: unknown) =>
  error instanceof Error ? error.message : "Something went wrong.";

export function useTaskWorkspace() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [listFailed, setListFailed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const historyChanges = useReopen(setTasks, setBusy, setError, setNotice);
  const [editor, setEditor] = useState<TaskInput | null>(null);
  const [editingRevision, setEditingRevision] = useState<string>();
  const [editingId, setEditingId] = useState<number | null>(null);

  const [report, setReport] = useState<Report | null>(null);
  const [planning, setPlanning] = useState(false);
  async function execute(
    changes: DateChange[],
    undoing: boolean,
    previous?: Report,
  ) {
    setPlanning(true);
    setBusy(true);
    setNotice("");
    setError("");
    try {
      const results = await runPlan(changes);
      const updated = new Map(results.map((row) => [row.task.id, row]));
      setTasks((old) =>
        old.map((task) => {
          const row = updated.get(task.id);
          return row && row.state !== "unconfirmed" ? row.current : task;
        }),
      );
      const rows = previous
        ? previous.rows.map((row) => updated.get(row.task.id) ?? row)
        : results;
      setReport({ rows, undoing });
    } finally {
      setBusy(false);
      setPlanning(false);
    }
  }

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      setTasks(await api.list());
      setListFailed(false);
    } catch (err) {
      setListFailed(true);
      setError(message(err));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    let active = true;
    api
      .list()
      .then((items) => {
        if (active) setTasks(items);
      })
      .catch((err) => {
        if (active) {
          setListFailed(true);
          setError(message(err));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  function openEditor(task?: Task, dueDate: string | null = null) {
    setError("");
    setNotice("");
    setEditingRevision(task?.revision);
    setEditingId(task?.id ?? null);
    setEditor(task ? toInput(task) : { ...emptyTask, due_date: dueDate });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const payload = { ...editor, title: editor.title.trim() };
      const item =
        editingId === null
          ? await api.create(payload)
          : await api.update(editingId, payload, editingRevision);
      setTasks((old) =>
        editingId === null
          ? [item, ...old]
          : old.map((t) => (t.id === item.id ? item : t)),
      );
      setEditor(null);
      setNotice(editingId === null ? "Task created." : "Task updated.");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  async function reschedule(task: Task, date: string | null) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const updated = await rescheduleTask(task, date);
      setTasks((old) => old.map((t) => (t.id === task.id ? updated : t)));
      setNotice(date ? `Due date updated to ${date}.` : "Due date removed.");
    } finally {
      setBusy(false);
    }
  }

  const [lastStatus, setLastStatus] = useState<{
    saved: Task;
    previous: Task["status"];
  } | null>(null);
  async function undoStatus() {
    if (!lastStatus || busy) return;
    const { saved, previous } = lastStatus;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const latest = await api.get(saved.id);
      if (!matches(latest, saved)) {
        setLastStatus(null);
        throw new Error("Task changed. Refresh before continuing.");
      }
      const restored = await api.update(saved.id, {
        ...toInput(latest),
        status: previous,
      }, latest.revision);
      if (restored.id !== saved.id || restored.status !== previous)
        throw new Error("Unexpected response. Refresh to check the task.");
      setTasks((old) => old.map((t) => (t.id === saved.id ? restored : t)));
      setLastStatus(null);
      setNotice("Status restored.");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  async function toggle(task: Task) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const item = await api.update(task.id, {
        ...toInput(task),
        status: task.status === "done" ? "todo" : "done",
      }, task.revision);
      setTasks((old) => old.map((t) => (t.id === item.id ? item : t)));
      setLastStatus({ saved: item, previous: task.status });
      setNotice("Status updated.");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }
  async function remove(task: Task) {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`))
      return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await api.remove(task.id, task.revision);
      setTasks((old) => old.filter((t) => t.id !== task.id));
      setNotice("Task deleted.");
    } catch (err) {
      setError(message(err));
    } finally {
      setBusy(false);
    }
  }

  return {
    historyChanges,
    undoStatus,
    canUndo: !!lastStatus && tasks.includes(lastStatus.saved),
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
    openEditor,
    save,
    reschedule,
    planning,
    report,
    setReport,
    applyPlan: (changes: DateChange[]) => execute(changes, false),
    undoPlan: (last: Report) => execute(undoChanges(last.rows), true),
    retryPlan: (last: Report) =>
      execute(
        last.rows.filter((row) => row.state === "unconfirmed"),
        last.undoing,
        last,
      ),
    toggle,
    remove,
  };
}
