import type { Task } from "./tasks";

export type TaskStatistics = {
  total: number;
  todo: number;
  inProgress: number;
  done: number;
  progress: number;
};

/** Calculate global task statistics in a single pass. */
export function getTaskStatistics(tasks: readonly Task[]): TaskStatistics {
  let todo = 0;
  let inProgress = 0;
  let done = 0;

  for (const task of tasks) {
    switch (task.status) {
      case "todo":
        todo += 1;
        break;
      case "in_progress":
        inProgress += 1;
        break;
      case "done":
        done += 1;
        break;
    }
  }

  const total = tasks.length;
  const progress = total === 0 ? 0 : Math.round((done / total) * 100);

  return { total, todo, inProgress, done, progress };
}
