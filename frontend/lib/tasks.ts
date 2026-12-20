export const statuses = ["todo", "in_progress", "done"] as const;
export const priorities = ["low", "medium", "high"] as const;
export type Status = (typeof statuses)[number];
export type Priority = (typeof priorities)[number];
export type TaskInput = {
  title: string; description: string; status: Status; priority: Priority; due_date: string | null;
};
export type Task = TaskInput & { revision?: string; id: number; created_at: string; updated_at: string };
export const statusLabels: Record<Status, string> = { todo: "To do", in_progress: "In progress", done: "Done" };
export const priorityLabels: Record<Priority, string> = { low: "Low", medium: "Medium", high: "High" };
export const emptyTask: TaskInput = { title: "", description: "", status: "todo", priority: "medium", due_date: null };

async function request<T>(path = "", method = "GET", body?: TaskInput, revision?: string): Promise<T> {
  const response = await fetch(`/api/tasks${path}`, {
    method, cache: "no-store", headers: { "Content-Type": "application/json", ...(revision ? { "X-Task-Revision": revision } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    const error = await response.json().catch(() => null);
    throw new Error(typeof error?.detail === "string" ? error.detail : `Request failed (${response.status}). Check your input.`);
  }
  return (response.status === 204 ? undefined : await response.json()) as T;
}
export const api = {
  list: () => request<Task[]>(),
  get: (id: number) => request<Task>(`/${id}`),
  create: (body: TaskInput) => request<Task>("", "POST", body),
  update: (id: number, body: TaskInput, revision?: string) => request<Task>(`/${id}`, "PUT", body, revision),
  remove: (id: number, revision?: string) => request<void>(`/${id}`, "DELETE", undefined, revision),
};
export function toInput(task: Task): TaskInput {
  const { title, description, status, priority, due_date } = task;
  return { title, description, status, priority, due_date };
}
