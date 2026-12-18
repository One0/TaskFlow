import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";

import Dashboard from "@/components/dashboard";
import { createTaskFixture } from "../fixtures/tasks";

describe("Dashboard statistics regression", () => {
  // CT-014
  it("keeps global statistics unchanged when visible tasks are filtered", async () => {
    const tasks = [
      createTaskFixture({ id: 1, title: "Review code", status: "todo" }),
      createTaskFixture({ id: 2, title: "Write tests", status: "done" }),
      createTaskFixture({ id: 3, title: "Update docs", status: "in_progress" }),
    ];
    const user = userEvent.setup();
    const fetchMock = vi.mocked(globalThis.fetch);
    fetchMock.mockResolvedValueOnce(Response.json(tasks));

    render(<Dashboard />);

    await screen.findByRole("heading", { name: "Review code" });

    const assertGlobalStatistics = () => {
      const statistics = within(screen.getByRole("region", { name: "Task statistics" }));
      expect(statistics.getByText("3", { exact: true })).toBeInTheDocument();
      expect(statistics.getAllByText("1", { exact: true })).toHaveLength(3);
      expect(screen.getByRole("progressbar", { name: "Completed tasks" }))
        .toHaveAttribute("value", "33");
      expect(screen.getByText("1 of 3 tasks completed")).toBeInTheDocument();
    };

    assertGlobalStatistics();

    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by status" }), "done");

    expect(screen.getByRole("heading", { name: "Write tests" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Review code" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Update docs" })).not.toBeInTheDocument();
    assertGlobalStatistics();

    await user.type(screen.getByRole("textbox", { name: "Search tasks" }), "no matching title");

    expect(screen.getByText("No matching tasks")).toBeInTheDocument();
    assertGlobalStatistics();
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
