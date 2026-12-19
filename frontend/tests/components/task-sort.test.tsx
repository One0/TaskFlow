import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";

const rows = [
  task({ id: 9, title: "Audit 10", priority: "high", due_date: "2099-12-31" }),
  task({ id: 1, title: "Audit 2", priority: "high", due_date: "2099-01-01" }),
  task({ id: 4, title: "Review", status: "done" }),
];

async function setup() {
  const user = userEvent.setup();
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(rows));
  render(<Dashboard />);
  await screen.findByRole("heading", { name: "Review" });
  return { user, order: screen.getByRole("combobox", { name: "Sort tasks" }) };
}

function titles() {
  return screen
    .getAllByRole("listitem")
    .map((row) => within(row).getByRole("heading").textContent);
}

it("combines search, priority and navigation without changing counters or issuing writes", async () => {
  const { user, order } = await setup();
  expect(order).toHaveValue("default");
  expect(within(order).getAllByRole("option")).toHaveLength(11);
  await user.selectOptions(order, "Title · A to Z");
  await user.type(
    screen.getByRole("textbox", { name: "Search tasks" }),
    "audit",
  );
  await user.click(screen.getByRole("button", { name: "High 2" }));
  expect(titles()).toEqual(["Audit 2", "Audit 10"]);
  expect(screen.getByRole("progressbar")).toHaveValue(33);
  await user.click(screen.getByRole("button", { name: "Upcoming 2" }));
  expect(order).toHaveValue("az");
  expect(titles()).toEqual(["Audit 2", "Audit 10"]);
  await user.selectOptions(order, "Default order");
  // Upcoming keeps January before December even in API order.
  expect(titles()).toEqual(["Audit 2", "Audit 10"]);
  await user.click(screen.getByRole("button", { name: "All Tasks 3" }));
  await user.type(
    screen.getByRole("textbox", { name: "Search tasks" }),
    "audit",
  );
  expect(titles()).toEqual(["Audit 10", "Audit 2"]);
  expect(fetch).toHaveBeenCalledTimes(1);
});

it("resorts the new response after refresh and resets to its original order", async () => {
  const { user, order } = await setup();
  await user.selectOptions(order, "Due date · Latest first");
  const updated = { ...rows[1], due_date: "2100-01-01" };
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json([rows[2], rows[0], updated]),
  );
  await user.click(screen.getByRole("button", { name: "Refresh" }));
  await screen.findByText("Due 2100-01-01");
  expect(titles()).toEqual(["Audit 2", "Audit 10", "Review"]);
  await user.selectOptions(order, "default");
  expect(titles()).toEqual(["Review", "Audit 10", "Audit 2"]);
  expect(fetch).toHaveBeenCalledTimes(2);
});

it("moves a completed task after the server confirms the change", async () => {
  const { user, order } = await setup();
  await user.selectOptions(order, "Status · Done first");
  expect(titles()).toEqual(["Review", "Audit 2", "Audit 10"]);
  vi.mocked(fetch).mockResolvedValueOnce(
    Response.json({ ...rows[1], status: "done" }),
  );
  await user.click(screen.getByRole("checkbox", { name: "Complete Audit 2" }));
  await screen.findByText("Status updated.");
  expect(titles()).toEqual(["Audit 2", "Review", "Audit 10"]);
  expect(screen.getByRole("progressbar")).toHaveValue(67);
});
