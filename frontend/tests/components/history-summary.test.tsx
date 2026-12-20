import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
it("combines calendar and priority filters without changing totals or retaining hidden selections", async () => {
  const user = userEvent.setup();
  const local = new Date(2026, 11, 30, 12).toISOString();
  const a = task({
    title: "A",
    updated_at: local,
    status: "done",
    priority: "high",
  });
  const b = task({
    ...a,
    id: 2,
    title: "B",
    updated_at: new Date(2026, 11, 29, 12).toISOString(),
    priority: "low",
  });
  vi.mocked(fetch).mockResolvedValueOnce(Response.json([a, b]));
  render(<Dashboard />);
  await user.click(await screen.findByRole("button", { name: "Completed 2" }));
  const button = (name: string) => screen.getByRole("button", { name });
  const day = screen.getByRole("button", { name: /1 *task on 2026-12- *30/ });
  await user.click(button("Select"));
  await user.click(button("Select visible"));
  await user.click(day);
  expect(screen.getAllByRole("listitem")).toHaveLength(1);
  expect(button("Select")).toBeEnabled();
  await user.click(day);
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
  await user.click(day);
  await user.click(button("2026-12-30 ×"));
  await user.click(day);
  await user.click(
    within(screen.getByRole("group", { name: "History priority" })).getByText(
      "Low",
    ),
  );
  expect(screen.getByText("No matching tasks")).toBeVisible();
  expect(day).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("img", { name: "100% complete" })).toBeVisible();
  await user.click(button("Clear filters"));
  expect(screen.getAllByRole("listitem")).toHaveLength(2);
});
