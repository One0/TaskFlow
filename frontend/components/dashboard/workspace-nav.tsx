import { useEffect, useRef, useState } from "react";
import { priorities, priorityLabels, type Task } from "@/lib/tasks";
import { views, type View, type groupTasks } from "@/lib/workspace";
import type { TaskFilters } from "@/lib/task-selectors";

const paths: Record<View, string> = {
  Overview: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  "All Tasks": "M9 6h12M9 12h12M9 18h12M3 5l1 1 2-2M3 11l1 1 2-2M3 17l1 1 2-2",
  Today: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M9 14h3v3H9z",
  Upcoming: "M4 5h16v16H4z M8 3v4m8-4v4M4 10h16M10 13l3 2-3 2",
  Overdue: "M12 3a9 9 0 1 0 .01 0M12 7v6m0 3v.1",
  Completed: "M21 12a9 9 0 1 1-5-8M8 11l4 4 9-10",
  Analytics: "M4 20v-8M12 20V4M20 20V9",
};
function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

type Props = {
  create: () => void;
  locked: boolean;
  groups: ReturnType<typeof groupTasks>;
  view: View | null;
  scope: readonly Task[];
  priority: TaskFilters["priority"];
  loading: boolean;
  onView: (view: View) => void;
  onPriority: (priority: TaskFilters["priority"]) => void;
};

export function WorkspaceNav({
  create,
  locked,
  groups,
  scope,
  view,
  priority,
  loading,
  onView,
  onPriority,
}: Props) {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const media = window.matchMedia?.("(max-width: 42rem)");
    if (!media) return;
    const panel = document.getElementById("workspace-panel")!;
    let last = document.activeElement;
    const remember = () => {
      last = document.activeElement;
    };
    function resize(event: MediaQueryListEvent) {
      if (event.matches && panel.contains(last)) trigger.current!.focus();
      if (
        !event.matches &&
        (last === trigger.current || last?.closest(".dock"))
      )
        (
          panel.querySelector<HTMLButtonElement>("[aria-current]") ??
          panel.querySelector("button")!
        ).focus();
      setOpen(false);
    }
    document.addEventListener("focusin", remember);
    media.addEventListener("change", resize);
    return () => {
      media.removeEventListener("change", resize);
      document.removeEventListener("focusin", remember);
    };
  }, []);
  function close() {
    setOpen(false);
    if (open) trigger.current?.focus();
  }
  return (
    <>
      {" "}
      <aside
        className="workspace-side"
        onKeyDown={(event) => {
          if (event.key === "Escape") close();
        }}
      >
        <div className="workspace-brand">
          <svg width="33" height="33" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M1 22L13 34 39 5H27L13 21 8 16Z" fill="#52e3ca" />
            <path d="M1 9L13 21 19 14 12 6H4Z" fill="#a0ffe8" />
            <path d="M13 21L13 34 23 23Z" fill="#0ab19f" />
          </svg>
          <strong className="nav-caption">TaskFlow</strong>
          <button
            ref={trigger}
            className="workspace-toggle"
            aria-expanded={open}
            aria-controls="workspace-panel"
            onClick={() => setOpen(!open)}
          >
            <Icon path="M3 5h18M3 12h18M3 19h18" /> Menu
          </button>
        </div>
        <div id="workspace-panel" data-open={open}>
          <nav aria-label="Workspace">
            <p>Workspace</p>
            {views.map((name) => (
              <button
                key={name}
                title={name}
                aria-current={name === view ? "page" : undefined}
                onClick={() => {
                  close();
                  onView(name);
                }}
              >
                <Icon path={paths[name]} />
                <strong className="nav-caption font-normal">{name}</strong>{" "}
                {name !== "Overview" && name !== "Analytics" && (
                  <span className={name === "Overdue" ? "text-rose-300" : ""}>
                    {loading ? "—" : groups[name].length}
                  </span>
                )}
              </button>
            ))}
          </nav>
          <div role="group" aria-label="Quick priority filters">
            <p>Priority</p>
            {[...priorities].reverse().map((level) => (
              <button
                key={level}
                title={priorityLabels[level]}
                data-priority={level}
                aria-pressed={priority === level}
                onClick={() => {
                  close();
                  onPriority(priority === level ? "all" : level);
                }}
              >
                <Icon path="M5 22V4c6-5 8 4 15-1v11c-7 5-9-4-15 1" />
                <strong className="nav-caption font-normal">
                  {priorityLabels[level]}
                </strong>{" "}
                <span>
                  {loading
                    ? "—"
                    : scope.filter((t) => t.priority === level).length}
                </span>
              </button>
            ))}
          </div>
        </div>
      </aside>
      <nav className="dock" aria-label="Quick navigation">
        {(["Today", "Upcoming", "Add", "Completed", "More"] as const).map(
          (name) => {
            if (name === "Add")
              return (
                <button
                  key={name}
                  disabled={loading || locked}
                  className="dock-add"
                  aria-label="Quick create"
                  onClick={create}
                >
                  <Icon path="M12 3v18M3 12h18" />
                </button>
              );
            if (name === "More")
              return (
                <button
                  key={name}
                  aria-expanded={open}
                  aria-controls="workspace-panel"
                  onClick={() => {
                    setOpen(!open);
                    trigger.current!.focus();
                  }}
                >
                  <Icon path="M3 12h2m6 0h2m6 0h2" />
                  More
                </button>
              );
            return (
              <button
                key={name}
                aria-current={view === name ? "page" : undefined}
                onClick={() => {
                  setOpen(false);
                  onView(name);
                }}
              >
                <Icon path={paths[name]} />
                {name === "Completed" ? "Done" : name}
              </button>
            );
          },
        )}
      </nav>
    </>
  );
}
