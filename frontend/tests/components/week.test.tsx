import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture as task } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const first = "2027-01-01",
  second = "2027-01-02";
const a = task({ title: "Write", due_date: first, priority: "low" });
const b = task({ id: 2, title: "Review", due_date: first, priority: "high" });
const button = (name: string) => screen.getByRole("button", { name });
const reply = (value: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(value));
async function start(rows = [a, b]) {
  const user = userEvent.setup();
  reply(rows);
  render(<Dashboard />);
  await user.click(
    await screen.findByRole("button", { name: "Upcoming " + rows.length }),
  );
  return user;
}
it("counts the whole range independently of filters", async () => {
  const user = await start([a, b, task({ id: 3, due_date: "2027-01-08" })]);
  const load = within(screen.getByRole("region", { name: "Weekly workload" }));
  expect(load.getByRole("status")).toHaveTextContent(
    "2 open · All days within limit",
  );
  await user.click(button("High 1"));
  await user.selectOptions(load.getByLabelText("Daily task limit"), "1");
  expect(load.getByRole("status")).toHaveTextContent(
    "2 open · Over limit: 2027-01-01 (+1)",
  );
});
