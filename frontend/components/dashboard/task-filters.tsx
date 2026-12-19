import {
  priorities,
  priorityLabels,
  statuses,
  statusLabels,
  type Priority,
  type Status,
} from "@/lib/tasks";
import type { TaskFilters } from "@/lib/task-selectors";
export function TaskFilterBar({
  filters,
  onChange,
}: {
  filters: TaskFilters;
  onChange: (filters: TaskFilters) => void;
}) {
  const { search, status: filter, priority } = filters;
  return (
    <div className="mb-4 grid gap-2 sm:grid-cols-[2fr_1fr_1fr]">
      <input
        aria-label="Search tasks"
        className="field"
        placeholder="Search tasks…"
        value={search}
        onChange={(e) => onChange({ ...filters, search: e.target.value })}
      />
      <select
        aria-label="Filter by status"
        className="field"
        value={filter}
        onChange={(e) =>
          onChange({ ...filters, status: e.target.value as Status | "all" })
        }
      >
        <option value="all">All statuses</option>
        {statuses.map((s) => (
          <option value={s} key={s}>
            {statusLabels[s]}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter by priority"
        className="field"
        value={priority}
        onChange={(e) =>
          onChange({ ...filters, priority: e.target.value as Priority | "all" })
        }
      >
        <option value="all">All priorities</option>
        {priorities.map((p) => (
          <option value={p} key={p}>
            {priorityLabels[p]}
          </option>
        ))}
      </select>
    </div>
  );
}
