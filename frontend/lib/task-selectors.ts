import type { Priority, Status, Task } from "./tasks";

export type TaskFilters = {
  readonly search: string;
  readonly status: Status | "all";
  readonly priority: Priority | "all";
};

/** Select matching tasks without changing their order or the input array. */
export function filterTasks(
  tasks: readonly Task[],
  filters: TaskFilters,
): Task[] {
  const query = filters.search.trim().toLowerCase();

  return tasks.filter(
    (task) =>
      (filters.status === "all" || task.status === filters.status) &&
      (filters.priority === "all" || task.priority === filters.priority) &&
      `${task.title} ${task.description}`.toLowerCase().includes(query),
  );
}
