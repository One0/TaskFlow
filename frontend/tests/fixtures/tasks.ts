
import type { Task } from "@/lib/tasks";

export function createTaskFixture(
  overrides: Partial<Task> = {},
): Task {
  return {
    id: 1,
    title: "Implement frontend tests",
    description: "Improve TaskFlow testing coverage",
    status: "todo",
    priority: "medium",
    due_date: null,
    created_at: "2026-12-17T10:00:00Z",
    updated_at: "2026-12-17T10:00:00Z",
    ...overrides,
  };
}
