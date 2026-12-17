"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { api, emptyTask, priorities, priorityLabels, statuses, statusLabels, toInput,
  type Priority, type Status, type Task, type TaskInput } from "@/lib/tasks";

const priorityStyles: Record<Priority, string> = {
  high: "bg-rose-400/10 text-rose-300", medium: "bg-amber-400/10 text-amber-300", low: "bg-sky-400/10 text-sky-300",
};
const statusStyles: Record<Status, string> = {
  todo: "bg-slate-400/10 text-slate-300", in_progress: "bg-indigo-400/10 text-indigo-300", done: "bg-emerald-400/10 text-emerald-300",
};
const message = (error: unknown) => error instanceof Error ? error.message : "Something went wrong.";

export default function Dashboard() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState<Status | "all">("all");
  const [priority, setPriority] = useState<Priority | "all">("all");
  const [editor, setEditor] = useState<TaskInput | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  const load = useCallback(async () => {
    setLoading(true); setError("");
    try { setTasks(await api.list()); }
    catch (err) { setError(message(err)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => {
    let active = true;
    api.list().then(items => { if (active) setTasks(items); })
      .catch(err => { if (active) setError(message(err)); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  const done = tasks.filter(task => task.status === "done").length;
  const progress = tasks.length ? Math.round(done / tasks.length * 100) : 0;
  const visible = tasks.filter(task =>
    (filter === "all" || task.status === filter) &&
    (priority === "all" || task.priority === priority) &&
    `${task.title} ${task.description}`.toLowerCase().includes(search.trim().toLowerCase()));
  const stats = [{ name: "Total tasks", value: tasks.length, color: "text-slate-100" },
    { name: "To do", value: tasks.filter(t => t.status === "todo").length, color: "text-sky-300" },
    { name: "In progress", value: tasks.filter(t => t.status === "in_progress").length, color: "text-indigo-300" },
    { name: "Completed", value: done, color: "text-emerald-300" }];

  function openEditor(task?: Task) {
    setError(""); setNotice("");
    setEditingId(task?.id ?? null); setEditor(task ? toInput(task) : { ...emptyTask });
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const payload = { ...editor, title: editor.title.trim() };
      const item = editingId === null ? await api.create(payload) : await api.update(editingId, payload);
      setTasks(old => editingId === null ? [item, ...old] : old.map(t => t.id === item.id ? item : t));
      setEditor(null); setNotice(editingId === null ? "Task created." : "Task updated.");
    } catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  async function toggle(task: Task) {
    setBusy(true); setError(""); setNotice("");
    try {
      const item = await api.update(task.id, { ...toInput(task), status: task.status === "done" ? "todo" : "done" });
      setTasks(old => old.map(t => t.id === item.id ? item : t));
      setNotice("Status updated.");
    } catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }
  async function remove(task: Task) {
    if (!window.confirm(`Delete “${task.title}”? This cannot be undone.`)) return;
    setBusy(true); setError(""); setNotice("");
    try { await api.remove(task.id); setTasks(old => old.filter(t => t.id !== task.id)); setNotice("Task deleted."); }
    catch (err) { setError(message(err)); }
    finally { setBusy(false); }
  }

  return <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-8">
    <header className="flex items-center justify-between border-b border-slate-800 py-5">
      <div className="flex items-center gap-3"><span aria-hidden="true" className="grid size-10 place-items-center rounded-xl bg-indigo-400 text-xl font-black text-slate-950">✓</span>
        <div><p className="text-lg font-bold tracking-tight">TaskFlow<span className="text-indigo-300">.</span></p><p className="text-xs text-slate-400">PERSONAL WORKSPACE</p></div></div>
      <span className="rounded-full border border-slate-700 px-3 py-1 text-xs text-slate-400">v0.1.1</span>
    </header>
    <main className="pt-9">
      <div className="mb-7 flex flex-wrap items-end justify-between gap-4">
        <div><p className="mb-2 text-xs font-semibold tracking-widest text-indigo-300">YOUR OVERVIEW</p><h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Make progress visible.</h1><p className="mt-2 text-slate-400">Organize your work. Focus on what matters.</p></div>
        <button className="action" disabled={busy || loading || editor !== null} onClick={() => openEditor()}>+ New task</button>
      </div>
      <section aria-label="Task statistics" className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {stats.map(stat => <div className="panel p-5" key={stat.name}><p className="muted">{stat.name}</p><p className={`mt-3 text-3xl font-bold tabular-nums ${stat.color}`}>{loading ? "—" : stat.value}</p></div>)}
      </section>
      <section className="panel mt-4 p-5" aria-label="Completion progress">
        <div className="mb-3 flex justify-between text-sm"><span className="font-semibold">Overall progress</span><span className="text-indigo-300">{progress}%</span></div>
        <progress className="h-2 w-full overflow-hidden rounded-full accent-indigo-400" value={progress} max={100} aria-label="Completed tasks" />
        <p className="mt-2 muted">{done} of {tasks.length} tasks completed</p>
      </section>
      {error && <div role="alert" className="mt-5 rounded-lg border border-rose-500/40 bg-rose-950/30 p-3 text-sm text-rose-200">{error}</div>}
      {notice && <p role="status" className="mt-4 text-sm text-emerald-300">{notice}</p>}
      {editor && <section className="panel mt-6 p-5 sm:p-6" aria-labelledby="editor-title">
        <h2 id="editor-title" className="mb-4 text-xl font-semibold">{editingId === null ? "Create task" : "Edit task"}</h2>
        <form onSubmit={save} className="space-y-4">
          <label className="block text-sm">Title<input className="field mt-1" required maxLength={160} value={editor.title} onChange={e => setEditor({ ...editor, title: e.target.value })} /></label>
          <label className="block text-sm">Description<textarea className="field mt-1" rows={3} maxLength={4000} value={editor.description} onChange={e => setEditor({ ...editor, description: e.target.value })} /></label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="text-sm">Status<select className="field mt-1" value={editor.status} onChange={e => setEditor({ ...editor, status: e.target.value as Status })}>{statuses.map(s => <option key={s} value={s}>{statusLabels[s]}</option>)}</select></label>
            <label className="text-sm">Priority<select className="field mt-1" value={editor.priority} onChange={e => setEditor({ ...editor, priority: e.target.value as Priority })}>{priorities.map(p => <option key={p} value={p}>{priorityLabels[p]}</option>)}</select></label>
            <label className="text-sm">Due date<input className="field mt-1" type="date" value={editor.due_date ?? ""} onChange={e => setEditor({ ...editor, due_date: e.target.value || null })} /></label>
          </div>
          <div className="flex gap-2"><button className="action" disabled={busy || !editor.title.trim()} type="submit">{busy ? "Saving…" : "Save task"}</button><button type="button" className="secondary" disabled={busy} onClick={() => setEditor(null)}>Cancel</button></div>
        </form>
      </section>}
      <section className="mt-8" aria-labelledby="tasks-heading">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3"><h2 id="tasks-heading" className="text-xl font-semibold">Your tasks <span className="ml-1 text-sm font-normal text-slate-400">{visible.length}</span></h2><button className="secondary" disabled={busy || loading || editor !== null} onClick={() => void load()}>Refresh</button></div>
        <div className="mb-4 grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
          <input aria-label="Search tasks" className="field" placeholder="Search tasks…" value={search} onChange={e => setSearch(e.target.value)} />
          <select aria-label="Filter by status" className="field" value={filter} onChange={e => setFilter(e.target.value as Status | "all")}><option value="all">All statuses</option>{statuses.map(s => <option value={s} key={s}>{statusLabels[s]}</option>)}</select>
          <select aria-label="Filter by priority" className="field" value={priority} onChange={e => setPriority(e.target.value as Priority | "all")}><option value="all">All priorities</option>{priorities.map(p => <option value={p} key={p}>{priorityLabels[p]}</option>)}</select>
        </div>
        {loading ? <p role="status" className="panel p-8 text-center muted">Loading tasks…</p> : visible.length === 0 ? <div className="panel p-10 text-center"><p className="text-lg font-semibold">{tasks.length ? "No matching tasks" : "Your workspace is clear"}</p><p className="mt-2 muted">{tasks.length ? "Try a different filter." : "Create your first task to get started."}</p></div> : <ul className="space-y-3">
          {visible.map(task => <li key={task.id} className="panel flex flex-wrap items-start gap-4 p-4 sm:p-5">
            <button type="button" role="checkbox" aria-checked={task.status === "done"} aria-label={`Complete ${task.title}`} disabled={busy || editor !== null} onClick={() => void toggle(task)} className={`mt-1 grid size-6 shrink-0 place-items-center rounded-md border ${task.status === "done" ? "border-emerald-400 bg-emerald-400 text-slate-950" : "border-slate-600"}`}>{task.status === "done" ? "✓" : ""}</button>
            <div className="min-w-0 flex-1"><h3 className={`break-words font-semibold ${task.status === "done" ? "line-through text-slate-400" : ""}`}>{task.title}</h3>{task.description && <p className="mt-1 whitespace-pre-wrap break-words muted">{task.description}</p>}
              <div className="mt-3 flex flex-wrap items-center gap-2 text-xs"><span className={`rounded-md px-2 py-1 ${statusStyles[task.status]}`}>{statusLabels[task.status]}</span><span className={`rounded-md px-2 py-1 ${priorityStyles[task.priority]}`}>{priorityLabels[task.priority]} priority</span>{task.due_date && <time className="text-slate-400" dateTime={task.due_date}>Due {task.due_date}</time>}</div></div>
            <div className="flex gap-2"><button className="secondary" disabled={busy || editor !== null} onClick={() => openEditor(task)} aria-label={`Edit ${task.title}`}>Edit</button><button className="secondary hover:text-rose-300" disabled={busy || editor !== null} onClick={() => void remove(task)} aria-label={`Delete ${task.title}`}>Delete</button></div>
          </li>)}
        </ul>}
      </section>
    </main>
    <footer className="mt-12 border-t border-slate-800 pt-4 text-xs text-slate-500">TaskFlow · Open source · Built for focused work.</footer>
  </div>;
}
