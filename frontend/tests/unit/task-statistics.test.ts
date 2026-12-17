import { describe, expect, it } from "vitest";

import { getTaskStatistics } from "@/lib/task-statistics";
import { createTaskFixture } from "../fixtures/tasks";

describe("getTaskStatistics", () => {
  // UT-014
  it("returns zero counts and progress for an empty collection", () => {
    expect(getTaskStatistics([])).toEqual({
      total: 0,
      todo: 0,
      inProgress: 0,
      done: 0,
      progress: 0,
    });
  });

  // UT-015
  it("counts each status without mutating the input", () => {
    const tasks = Object.freeze([
      Object.freeze(createTaskFixture({ id: 1, status: "todo" })),
      Object.freeze(createTaskFixture({ id: 2, status: "in_progress" })),
      Object.freeze(createTaskFixture({ id: 3, status: "done" })),
      Object.freeze(createTaskFixture({ id: 4, status: "done" })),
    ]);
    const before = tasks.map((task) => ({ ...task }));

    expect(getTaskStatistics(tasks)).toEqual({
      total: 4,
      todo: 1,
      inProgress: 1,
      done: 2,
      progress: 50,
    });
    expect(tasks).toEqual(before);
  });

  // UT-016
  it("rounds one third completed down to 33 percent", () => {
    const tasks = [
      createTaskFixture({ id: 1, status: "done" }),
      createTaskFixture({ id: 2, status: "todo" }),
      createTaskFixture({ id: 3, status: "in_progress" }),
    ];
    expect(getTaskStatistics(tasks).progress).toBe(33);
  });

  // UT-017
  it("rounds two thirds completed up to 67 percent", () => {
    const tasks = [
      createTaskFixture({ id: 1, status: "done" }),
      createTaskFixture({ id: 2, status: "done" }),
      createTaskFixture({ id: 3, status: "todo" }),
    ];
    expect(getTaskStatistics(tasks).progress).toBe(67);
  });

  // UT-018
  it("reports zero percent when no task is completed", () => {
    const tasks = [
      createTaskFixture({ id: 1, status: "todo" }),
      createTaskFixture({ id: 2, status: "in_progress" }),
    ];
    expect(getTaskStatistics(tasks).progress).toBe(0);
  });

  // UT-031
  it("rounds an exact half percentage up", () => {
    const tasks = Array.from({ length: 8 }, (_, index) =>
      createTaskFixture({ id: index + 1, status: index === 0 ? "done" : "todo" }),
    );
    expect(getTaskStatistics(tasks).progress).toBe(13);
  });

  // UT-019
  it("reports 100 percent when all tasks are completed", () => {
    const tasks = [
      createTaskFixture({ id: 1, status: "done" }),
      createTaskFixture({ id: 2, status: "done" }),
    ];
    expect(getTaskStatistics(tasks).progress).toBe(100);
  });
});
