import { describe, expect, it } from "vitest";

import { filterTasks, type TaskFilters } from "@/lib/task-selectors";
import { createTaskFixture } from "../fixtures/tasks";

const allFilters: TaskFilters = {
  search: "",
  status: "all",
  priority: "all",
};

function sampleTasks() {
  return [
    createTaskFixture({
      id: 1,
      title: "Security audit",
      description: "Review endpoints",
      status: "todo",
      priority: "high",
    }),
    createTaskFixture({
      id: 2,
      title: "Dependency review",
      description: "Complete the audit",
      status: "done",
      priority: "low",
    }),
    createTaskFixture({
      id: 3,
      title: "Write documentation",
      description: "Document the API",
      status: "todo",
      priority: "high",
    }),
    createTaskFixture({
      id: 4,
      title: "Audit findings",
      description: "Review evidence",
      status: "in_progress",
      priority: "high",
    }),
  ];
}

describe("filterTasks", () => {
  // UT-006
  it("returns an empty result for an empty collection", () => {
    expect(filterTasks([], allFilters)).toEqual([]);
  });

  // UT-007
  it("preserves order and does not mutate tasks for a blank search", () => {
    const tasks = Object.freeze(sampleTasks().map((task) => Object.freeze(task)));
    const before = tasks.map((task) => ({ ...task }));
    const result = filterTasks(tasks, { ...allFilters, search: "   " });

    expect(result.map((task) => task.id)).toEqual([1, 2, 3, 4]);
    expect(result).not.toBe(tasks);
    expect(tasks).toEqual(before);
  });

  // UT-008
  it("filters by status", () => {
    const result = filterTasks(sampleTasks(), { ...allFilters, status: "todo" });
    expect(result.map((task) => task.id)).toEqual([1, 3]);
  });

  // UT-009
  it("filters by priority", () => {
    const result = filterTasks(sampleTasks(), { ...allFilters, priority: "high" });
    expect(result.map((task) => task.id)).toEqual([1, 3, 4]);
  });

  // UT-010
  it("trims search text and matches titles case-insensitively", () => {
    const result = filterTasks(sampleTasks(), { ...allFilters, search: "  SECURITY  " });
    expect(result.map((task) => task.id)).toEqual([1]);
  });

  // UT-011
  it("matches text in task descriptions", () => {
    const result = filterTasks(sampleTasks(), { ...allFilters, search: "complete the audit" });
    expect(result.map((task) => task.id)).toEqual([2]);
  });

  // UT-012
  it("combines search, status and priority using AND semantics", () => {
    const result = filterTasks(sampleTasks(), {
      search: "audit",
      status: "todo",
      priority: "high",
    });
    expect(result.map((task) => task.id)).toEqual([1]);
  });

  // UT-030
  it("preserves phrase matching across the title and description boundary", () => {
    const task = createTaskFixture({ title: "Security", description: "audit report" });
    expect(filterTasks([task], { ...allFilters, search: "security audit" })).toEqual([task]);
  });

  // UT-013
  it("returns no matches for an unmatched query", () => {
    const result = filterTasks(sampleTasks(), { ...allFilters, search: "unmatched" });
    expect(result).toEqual([]);
  });
});
