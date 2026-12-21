import { useEffect, useRef, useState } from "react";
import {
  priorities,
  priorityLabels,
  type Task,
  type Priority,
} from "@/lib/tasks";
import { views, type View } from "@/lib/workspace";

type Props = {
  undo?: () => void;
  disabled: boolean;
  tasks: readonly Task[];
  create: () => void;
  edit: (task: Task) => void;
  navigate: (view: View, priority?: Priority) => void;
  sort: () => void;
};
export function Commands(props: Props) {
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function shortcut(e: KeyboardEvent) {
      if (
        e.defaultPrevented ||
        e.isComposing ||
        e.repeat ||
        e.getModifierState("AltGraph") ||
        (e.altKey && e.target instanceof Element &&
          e.target.closest('input, textarea, select, [contenteditable], [role="textbox"]')) ||
        (e.altKey && (e.ctrlKey || e.metaKey)) ||
        e.shiftKey ||
        document.querySelector("dialog[open]")
      )
        return;
      const key =
        e.code === "KeyN" ? "n" : e.code === "KeyK" ? "k" : e.key.toLowerCase();
      if (
        (key === "k" && (e.ctrlKey || e.metaKey || e.altKey)) ||
        (key === "n" && e.altKey)
      ) {
        e.preventDefault();
        if (key === "n") document.getElementById("create-task")!.click();
        else trigger.current!.click();
      }
    }
    document.addEventListener("keydown", shortcut);
    return () => document.removeEventListener("keydown", shortcut);
  }, []);
  return (
    <>
      <button
        className="secondary commands"
        ref={trigger}
        aria-haspopup="dialog"
        aria-keyshortcuts="Meta+k Control+k Alt+k"
        aria-label="Commands — Command palette"
        disabled={props.disabled}
        onClick={() => setOpen(true)}
      >
        ⌘ <span>Commands</span>
      </button>
      {open && (
        <Palette
          {...props}
          close={() => {
            setOpen(false);
            trigger.current!.focus();
          }}
        />
      )}
    </>
  );
}
function Palette({
  undo,
  create,
  edit,
  navigate,
  tasks,
  sort,
  close,
}: Props & { close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    dialog.querySelector("input")!.focus();
    return () => dialog.close();
  }, []);
  const terms = query.trim().toLowerCase().split(/\s+/);
  const items = [
    ...(undo
      ? [{ kind: "Action", label: "Undo status change", run: undo }]
      : []),
    { kind: "Action", label: "New task", run: create },
    { kind: "Sort", label: "All tasks by priority", run: sort },
    ...views.map((view) => ({
      kind: "View",
      label: view,
      run: () => navigate(view),
    })),
    ...priorities.map((priority) => ({
      kind: "Filter",
      label: priorityLabels[priority] + " priority",
      run: () => navigate("All Tasks", priority),
    })),
    ...tasks.map((task) => ({
      kind: "Edit #" + task.id,
      label: task.title,
      run: () => edit(task),
    })),
  ].filter((item) =>
    terms.every((term) =>
      (item.label + " " + item.kind).toLowerCase().includes(term),
    ),
  );
  const active = items.length ? index % items.length : 0;
  useEffect(() => {
    document
      .getElementById("cmd-" + active)
      ?.scrollIntoView?.({ block: "nearest" });
  }, [active, query]);
  function select(i: number) {
    ref.current!.close();
    close();
    items[i].run();
  }
  return (
    <dialog
      ref={ref}
      aria-label="Commands — Command palette"
      className="panel m-auto w-[min(94vw,36rem)] p-4 text-slate-100 backdrop:bg-black/70 backdrop:backdrop-blur-sm"
      onCancel={close}
    >
      <div className="flex items-center gap-2">
        <input
          className="field min-w-0"
          role="combobox"
          aria-expanded="true"
          aria-controls="commands-list"
          aria-autocomplete="list"
          aria-activedescendant={items.length ? "cmd-" + active : undefined}
          aria-label="Search commands and tasks"
          placeholder="Search commands and tasks…"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIndex(0);
          }}
          onKeyDown={(e) => {
            if (!items.length || e.nativeEvent.isComposing) return;
            if (e.key === "Enter") {
              e.preventDefault();
              select(active);
            }
            if (e.key === "ArrowDown" || e.key === "ArrowUp") {
              e.preventDefault();
              setIndex(active + (e.key === "ArrowDown" ? 1 : items.length - 1));
            }
          }}
        />
        <button className="secondary" onClick={close}>
          Close
        </button>
      </div>
      <div
        role="listbox"
        aria-label="Results"
        id="commands-list"
        className="my-3 max-h-[50dvh] overflow-y-auto"
      >
        {items.map(({ label, kind }, i) => (
          <div
            id={"cmd-" + i}
            key={kind + label}
            role="option"
            aria-selected={i === active}
            onClick={() => select(i)}
            className="flex min-h-12 cursor-pointer items-center justify-between gap-2 rounded-lg px-3 hover:bg-slate-800 aria-selected:bg-teal-950 aria-selected:text-teal-200"
          >
            <span className="wrap-anywhere">{label}{" "}</span>
            <small className="shrink-0 text-slate-300">{kind}</small>
          </div>
        ))}
      </div>
      <p className="muted" role="status">
        {items.length
          ? items.length + " results · ↑ ↓ navigate · Enter select"
          : "No matching commands or tasks"}
      </p>
    </dialog>
  );
}
