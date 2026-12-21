import { act, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";

import Dashboard from "@/components/dashboard";
import { createTaskFixture } from "../fixtures/tasks";

it("ignores another submit while a create request is pending", async () => {
  const user = userEvent.setup();
  let resolveSave!: (response: Response) => void;
  const pending = new Promise<Response>((resolve) => {
    resolveSave = resolve;
  });
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json([]))
    .mockReturnValueOnce(pending);
  render(<Dashboard />);
  await screen.findByText("Your workspace is clear");
  await user.click(screen.getByRole("button", { name: /new task/i }));
  const title = screen.getByRole("textbox", { name: "Title" });
  await user.type(title, "Review");
  await user.click(screen.getByRole("button", { name: "Save task" }));
  expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled();
  // A programmatic submit can bypass the disabled button.
  fireEvent.submit(title.closest("form")!);
  expect(fetch).toHaveBeenCalledTimes(2);
  await act(async () => {
    resolveSave(Response.json(createTaskFixture({ title: "Review" })));
  });
  expect(await screen.findByRole("heading", { name: "Review" })).toBeVisible();
  expect(screen.getByRole("button", { name: "Refresh" })).toBeEnabled();
});

it("renders task markup as text and preserves the calendar day", async () => {
  const task = createTaskFixture({
    title: "<em>Quarterly report</em>",
    description: "<img src=x alt=unexpected>",
    due_date: "2027-01-01",
  });
  vi.mocked(fetch).mockResolvedValueOnce(Response.json([task]));
  render(<Dashboard />);
  const row = await screen.findByRole("listitem");
  expect(row).toHaveTextContent(task.title);
  expect(row).toHaveTextContent(task.description);
  expect(row.querySelector("em, img")).toBeNull();
  expect(screen.getByText("Due 2027-01-01")).toHaveAttribute(
    "datetime",
    task.due_date,
  );
});
