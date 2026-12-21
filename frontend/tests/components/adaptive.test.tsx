import {
  renderHook,
  act,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { useTaskWorkspace } from "@/components/dashboard/use-task-workspace";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import Dashboard from "@/components/dashboard";
import { createTaskFixture } from "../fixtures/tasks";
import { installModalClock } from "../fixtures/modal-clock";
installModalClock();
const before = createTaskFixture({ title: "Ship", status: "in_progress" });
const saved = { ...before, status: "done" };
const btn = (name: string) => screen.getByRole("button", { name });
const respond = (row: unknown) =>
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(row));
async function setup() {
  respond([before]);
  render(<Dashboard />);
  await screen.findByText("Ship");
  return userEvent.setup();
}
const input = () =>
  screen.getByRole("combobox", { name: "Search commands and tasks" });
const palette = () => btn("Commands — Command palette");
const check = () => screen.getByRole("checkbox", { name: "Complete Ship" });
it("filters commands, wraps the active option and dispatches views and edits", async () => {
  const user = await setup();
  await user.keyboard("{Control>}k{/Control}");
  expect(input()).toHaveFocus();
  await user.type(input(), "missing{Enter}");
  expect(screen.getByText(/No matching commands/)).toBeVisible();
  await user.clear(input());
  await user.type(input(), "priority{ArrowUp}");
  expect(input()).toHaveAttribute("aria-activedescendant", "cmd-3");
  await user.keyboard("{ArrowDown}{Enter}");
  expect(screen.getByRole("option", { name: /High first/ })).toHaveProperty(
    "selected",
    true,
  );
  await user.click(palette());
  await user.click(screen.getByRole("option", { name: /High priority/ }));
  expect(screen.getByLabelText("Filter by priority")).toHaveValue("high");
  await user.click(palette());
  await user.click(screen.getByRole("option", { name: /Today\s*View/ }));
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  await user.click(palette());
  await user.type(input(), "Ship{Enter}");
  expect(screen.getByLabelText("Title")).toHaveValue("Ship");
  await user.keyboard("{Escape}");
  expect(palette()).toHaveFocus();
  await user.click(palette());
  await user.click(btn("Close"));
  expect(palette()).toHaveFocus();
  expect(vi.mocked(fetch).mock.calls.map((c) => c[1]?.method)).toEqual(["GET"]);
  expect(fetch).toHaveBeenCalledTimes(1);
});
it("preserves dirty drafts, supports quick actions and falls back when a row disappears", async () => {
  const user = await setup();
  await user.click(btn("Edit Ship"));
  await user.type(screen.getByLabelText("Title"), " draft");
  vi.spyOn(window, "confirm")
    .mockReturnValueOnce(false)
    .mockReturnValueOnce(true);
  await user.keyboard("{Escape}");
  expect(screen.getByLabelText("Title")).toHaveValue("Ship draft");
  await user.click(btn("Today 0"));
  await user.click(btn("Cancel"));
  expect(screen.getByRole("heading", { level: 1 })).toHaveFocus();
  const dock = within(
    screen.getByRole("navigation", { name: "Quick navigation" }),
  );
  await user.click(dock.getByText("More"));
  expect(btn("Menu")).toHaveFocus();
  await user.click(dock.getByText("Done"));
  expect(btn("Completed 0")).toHaveAttribute("aria-current", "page");
  await user.click(btn("Quick create"));
  await user.keyboard("{Escape}");
  expect(btn("Quick create")).toHaveFocus();
});
it("tracks focus across compact and full navigation and cleans up the listener", async () => {
  const media = new EventTarget();
  vi.stubGlobal("matchMedia", () => media);
  const resize = (matches: boolean) =>
    act(() => {
      media.dispatchEvent(Object.assign(new Event("change"), { matches }));
    });
  const user = await setup();
  btn("Overview").focus();
  resize(true);
  expect(btn("Menu")).toHaveFocus();
  resize(false);
  expect(btn("Overview")).toHaveFocus();
  await user.click(btn("Due Now"));
  btn("Menu").focus();
  resize(false);
  expect(btn("Overview")).toHaveFocus();
  palette().focus();
  resize(true);
  resize(false);
  expect(palette()).toHaveFocus();
});
it("revalidates status changes and restores in-progress through the palette", async () => {
  const user = await setup();
  respond(saved);
  await user.click(check());
  respond(saved);
  respond(before);
  await user.click(palette());
  await user.click(screen.getByRole("option", { name: /Undo status/ }));
  expect(await screen.findByText("Status restored.")).toBeVisible();
  expect(check()).not.toBeChecked();
  expect(
    JSON.parse(String(vi.mocked(fetch).mock.calls.at(-1)![1]!.body)).status,
  ).toBe("in_progress");
});
it("rejects stale reads and unexpected writes and allows retry on network errors", async () => {
  const user = await setup();
  respond(saved);
  await user.click(check());
  vi.mocked(fetch).mockRejectedValueOnce(new Error("Offline"));
  await user.click(btn("Undo status change"));
  expect(await screen.findByText("Offline")).toBeVisible();
  respond(saved);
  respond(saved);
  await user.click(btn("Undo status change"));
  expect(await screen.findByText(/Unexpected response/)).toBeVisible();
  respond({ ...saved, title: "Changed" });
  await user.click(btn("Undo status change"));
  expect(await screen.findByText(/Task changed/)).toBeVisible();
  expect(fetch).toHaveBeenCalledTimes(6);
  expect(screen.queryByText("Undo status change")).toBeNull();
  fireEvent.keyDown(document, { key: "k", shiftKey: true, ctrlKey: true });
  expect(screen.queryByRole("dialog")).toBeNull();
});
it("ignores undo without a receipt and keeps unrelated rows intact", async () => {
  const other = createTaskFixture({ id: 42 });
  respond([before, other]);
  const { result } = renderHook(useTaskWorkspace);
  await act(async () => {
    await result.current.undoStatus();
  });
  expect(fetch).toHaveBeenCalledTimes(1);
  respond(saved);
  await act(async () => {
    await result.current.toggle(before);
  });
  respond(saved);
  respond(before);
  await act(async () => {
    await result.current.undoStatus();
  });
  expect(result.current.tasks).toEqual([before, other]);
});
it("opens a dated task or the matching Week lane from the Today outlook", async () => {
  const user = userEvent.setup();
  respond(
    Array.from({ length: 5 }, (_, i) =>
      createTaskFixture({
        id: i + 1,
        title: "Future " + i,
        due_date: "2027-01-01",
      }),
    ),
  );
  render(<Dashboard />);
  await user.click(await screen.findByRole("button", { name: "Today 0" }));
  const panel = within(
    screen.getByRole("region", { name: "Planning outlook" }),
  );
  await user.click(panel.getAllByRole("button", { name: /Future/ })[0]);
  expect(screen.getByLabelText("Title")).toHaveValue("Future 0");
  await user.click(btn("Cancel"));
  await user.click(
    panel.getByRole("button", { name: "Open 2027-01-01 · 5 tasks" }),
  );
  expect(screen.getByRole("region", { name: "2027-01-01" })).toHaveFocus();
});

it("leaves international text input alone and keeps Ctrl+K available", async () => {
  const user = await setup();
  const field = screen.getByLabelText("Search tasks");
  await user.type(field, "dzie");
  for (const [code, key] of [["KeyN", "ń"], ["KeyK", "ķ"]]) {
    expect(fireEvent.keyDown(field, { code, key, altKey: true })).toBe(true);
    expect(field).toHaveFocus();
  }
  expect(fireEvent.keyDown(document, { code: "KeyN", key: "ń", ctrlKey: true, altKey: true })).toBe(true);
  const event = new KeyboardEvent("keydown", { key: "n", altKey: true, cancelable: true });
  vi.spyOn(event, "getModifierState").mockReturnValue(true);
  expect(fireEvent(document, event)).toBe(true);
  await user.keyboard("ń");
  expect(field).toHaveValue("dzień");
  await user.keyboard("{Control>}k{/Control}");
  expect(input()).toHaveFocus();
});
