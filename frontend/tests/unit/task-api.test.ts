import { describe, expect, it, vi } from "vitest";

import { api, type TaskInput } from "@/lib/tasks";
import { createTaskFixture } from "../fixtures/tasks";

// Expected wire payloads are independent of the production toInput helper.
const payload: TaskInput = {
  title: "Review API contracts",
  description: "Verify the request body",
  status: "todo",
  priority: "high",
  due_date: "2026-12-20",
};

function expectRequest(path: string, method: string, body?: TaskInput) {
  const fetchMock = vi.mocked(globalThis.fetch);
  expect(fetchMock).toHaveBeenCalledTimes(1);
  expect(fetchMock).toHaveBeenCalledWith(path, {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

describe("Task API client", () => {
  // UT-020
  it("lists tasks using a GET request without a body", async () => {
    const tasks = [createTaskFixture()];
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(tasks));
    await expect(api.list()).resolves.toEqual(tasks);
    expectRequest("/api/tasks", "GET");
  });

  // UT-021
  it("creates a task using the exact POST payload", async () => {
    const created = createTaskFixture({ ...payload, id: 8 });
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(created, { status: 201 }));
    await expect(api.create(payload)).resolves.toEqual(created);
    expectRequest("/api/tasks", "POST", payload);
  });

  // UT-022
  it("updates a task using the exact PUT payload and task ID", async () => {
    const update: TaskInput = { ...payload, status: "in_progress", due_date: null };
    const updated = createTaskFixture({ ...update, id: 8 });
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(updated));
    await expect(api.update(8, update)).resolves.toEqual(updated);
    expectRequest("/api/tasks/8", "PUT", update);
  });

  // UT-023
  it("handles a 204 deletion response without parsing JSON", async () => {
    const response = new Response(null, { status: 204 });
    const json = vi.spyOn(response, "json");
    vi.mocked(fetch).mockResolvedValueOnce(response);
    await expect(api.remove(8)).resolves.toBeUndefined();
    expect(json).not.toHaveBeenCalled();
    expectRequest("/api/tasks/8", "DELETE");
  });

  // UT-024
  it("preserves a string error detail returned by the API", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ detail: "Task not found" }, { status: 404 }),
    );
    await expect(api.update(8, payload)).rejects.toThrow("Task not found");
    expectRequest("/api/tasks/8", "PUT", payload);
  });

  // UT-025
  it("uses a fallback message for structured validation details", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json({ detail: [{ loc: ["body", "title"], msg: "Required" }] }, { status: 422 }),
    );
    await expect(api.create(payload)).rejects.toThrow("Request failed (422). Check your input.");
    expectRequest("/api/tasks", "POST", payload);
  });

  // UT-026
  it("uses a fallback message when the error body is JSON null", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json(null, { status: 500 }));
    await expect(api.list()).rejects.toThrow("Request failed (500). Check your input.");
    expectRequest("/api/tasks", "GET");
  });

  // UT-027
  it("uses a fallback message when an HTTP error has a non-JSON body", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("Bad gateway", { status: 502 }));
    await expect(api.list()).rejects.toThrow("Request failed (502). Check your input.");
    expectRequest("/api/tasks", "GET");
  });

  // UT-028
  it("propagates a network failure without silently retrying", async () => {
    const error = new Error("Network unavailable");
    vi.mocked(fetch).mockRejectedValueOnce(error);
    await expect(api.list()).rejects.toBe(error);
    expectRequest("/api/tasks", "GET");
  });

  // UT-029
  it("rejects a malformed JSON success response", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(new Response("not JSON", { status: 200 }));
    await expect(api.list()).rejects.toMatchObject({ name: "SyntaxError" });
    expectRequest("/api/tasks", "GET");
  });
});

it("sends the snapshot revision on guarded writes", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(createTaskFixture()));
  await api.update(1, payload, "original");
  expect(fetch).toHaveBeenCalledWith("/api/tasks/1", expect.objectContaining({
    headers: expect.objectContaining({ "X-Task-Revision": "original" }),
  }));
});

it("guards deletion without attaching a request body", async () => {
  vi.mocked(fetch).mockResolvedValueOnce(new Response(null, { status: 204 }));
  await api.remove(7, "r7");
  expect(fetch).toHaveBeenCalledWith("/api/tasks/7", expect.objectContaining({
    method: "DELETE", body: undefined,
    headers: expect.objectContaining({ "X-Task-Revision": "r7" }),
  }));
});
