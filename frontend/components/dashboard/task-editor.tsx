import { useState } from "react";
import {
  priorities,
  priorityLabels,
  statuses,
  statusLabels,
  type Priority,
  type Status,
} from "@/lib/tasks";
import type { TaskInput } from "@/lib/tasks";
import type { FormEvent } from "react";
type EditorProps = {
  editor: TaskInput;
  editingId: number | null;
  busy: boolean;
  setEditor: (draft: TaskInput | null) => void;
  save: (event: FormEvent<HTMLFormElement>) => void;
};
export function TaskEditor({
  editor,
  editingId,
  busy,
  setEditor,
  save,
}: EditorProps) {
  const [initial] = useState(editor);
  function cancel() {
    if (
      !busy &&
      (JSON.stringify(initial) === JSON.stringify(editor) ||
        window.confirm("Discard unsaved changes?"))
    )
      setEditor(null);
  }
  return (
    <section className="panel mt-6 p-5 sm:p-6" aria-labelledby="editor-title">
      <h2 id="editor-title" className="mb-4 text-xl font-semibold">
        {editingId === null ? "Create task" : "Edit task"}
      </h2>
      <form
        onKeyDown={(event) => {
          if (
            event.key === "Escape" &&
            !event.nativeEvent.isComposing &&
            !event.defaultPrevented
          ) {
            event.preventDefault();
            cancel();
          }
        }}
        onSubmit={save}
        className="space-y-4"
      >
        <label className="block text-sm">
          Title
          <input
            className="field mt-1"
            autoFocus
            required
            maxLength={160}
            value={editor.title}
            onChange={(e) => setEditor({ ...editor, title: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          Description
          <textarea
            className="field mt-1"
            rows={3}
            maxLength={4000}
            value={editor.description}
            onChange={(e) =>
              setEditor({ ...editor, description: e.target.value })
            }
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label className="text-sm">
            Status
            <select
              className="field mt-1"
              value={editor.status}
              onChange={(e) =>
                setEditor({ ...editor, status: e.target.value as Status })
              }
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {statusLabels[s]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Priority
            <select
              className="field mt-1"
              value={editor.priority}
              onChange={(e) =>
                setEditor({ ...editor, priority: e.target.value as Priority })
              }
            >
              {priorities.map((p) => (
                <option key={p} value={p}>
                  {priorityLabels[p]}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm">
            Due date
            <input
              className="field mt-1"
              type="date"
              value={editor.due_date ?? ""}
              onChange={(e) =>
                setEditor({ ...editor, due_date: e.target.value || null })
              }
            />
          </label>
        </div>
        <div className="flex gap-2">
          <button
            className="action"
            disabled={busy || !editor.title.trim()}
            type="submit"
          >
            {busy ? "Saving…" : "Save task"}
          </button>
          <button
            type="button"
            className="secondary"
            disabled={busy}
            onClick={cancel}
          >
            Cancel
          </button>
        </div>
      </form>
    </section>
  );
}
