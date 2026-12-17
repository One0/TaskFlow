
import { describe, expect, it } from "vitest";

import {
  emptyTask,
  priorities,
  statuses,
  toInput,
  type Task,
} from "@/lib/tasks";

describe("Task defaults", () => {
  it("provides an empty task with safe default values", () => {
    expect(emptyTask).toEqual({
      title: "",
      description: "",
      status: "todo",
      priority: "medium",
      due_date: null,
    });
  });
});

describe("Task enums", () => {
  it("provides all supported task statuses", () => {
    expect(statuses).toEqual([
      "todo",
      "in_progress",
      "done",
    ]);
  });

  it("provides all supported task priorities", () => {
    expect(priorities).toEqual([
      "low",
      "medium",
      "high",
    ]);
  });
});

describe("toInput", () => {
  it("removes server-managed fields from a task", () => {
    const task: Task = {
      id: 1,
      title: "Implement frontend tests",
      description: "Configure Vitest for TaskFlow",
      status: "in_progress",
      priority: "high",
      due_date: "2026-12-20",
      created_at: "2026-12-17T10:00:00Z",
      updated_at: "2026-12-17T12:00:00Z",
    };

    expect(toInput(task)).toEqual({
      title: "Implement frontend tests",
      description: "Configure Vitest for TaskFlow",
      status: "in_progress",
      priority: "high",
      due_date: "2026-12-20",
    });
  });

  it("preserves a missing due date", () => {
    const task: Task = {
      ...emptyTask,
      id: 2,
      title: "Read project documentation",
      created_at: "2026-12-17T10:00:00Z",
      updated_at: "2026-12-17T10:00:00Z",
    };

    expect(toInput(task).due_date).toBeNull();
  });
});
