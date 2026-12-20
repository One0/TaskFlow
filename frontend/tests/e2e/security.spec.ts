import { expect, listTasks, seedTask, test } from "./fixtures";

test("E2E-010: rejects invalid task schema in the real FastAPI backend", async ({ request }) => {
  const response = await request.post("/api/tasks", {
    data: { title: "Test", status: "unknown" },
  });
  expect(response.status()).toBe(422);
  expect(await listTasks(request)).toEqual([]);
});

test("E2E-011: blocks cross-site writes and leaves storage unchanged", async ({ request }) => {
  const original = await seedTask(request, { title: "Keep me" });
  const headers = { "Sec-Fetch-Site": "cross-site" };
  const path = `/api/tasks/${original.id}`;
  expect((await request.post("/api/tasks", {
    headers, data: { title: "Rejected creation" },
  })).status()).toBe(403);
  expect((await request.put(path, {
    headers, data: { title: "Rejected update" },
  })).status()).toBe(403);
  expect((await request.delete(path, { headers })).status()).toBe(403);
  expect(await listTasks(request)).toEqual([original]);
});

test("E2E-012: rejects an invalid route and an oversized request through Next.js", async ({ request }) => {
  expect((await request.get("/api/tasks/not-an-id")).status()).toBe(404);
  const response = await request.post("/api/tasks", {
    headers: { "Content-Type": "application/json" },
    data: "x".repeat(32_769),
  });
  expect(response.status()).toBe(413);
  expect(await listTasks(request)).toEqual([]);
});

test("E2E-013: renders markup-like task content as text, not HTML", async ({ page, request }) => {
  const title = "<b>Literal task title</b>";
  await seedTask(request, { title });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: title })).toBeVisible();
  await expect(page.locator("b").filter({ hasText: "Literal task title" })).toHaveCount(0);
});

test("E2E-014: returns the expected HTTP security headers", async ({ request }) => {
  const response = await request.get("/");
  expect(response.status()).toBe(200);
  expect(response.headers()).toMatchObject({
    "x-content-type-options": "nosniff",
    "referrer-policy": "no-referrer",
    "x-frame-options": "DENY",
  });
  expect(response.headers()["x-powered-by"]).toBeUndefined();

  const api = await request.get("/api/tasks");
  expect(api.status()).toBe(200);
  expect(api.headers()["cache-control"]).toContain("no-store");
});

test("conflicting delete preserves storage and returns a safe error", async ({ request }) => {
  const task = await seedTask(request, { title: "Keep" });
  const result = await request.delete("/api/tasks/" + task.id, {
    headers: { "X-Task-Revision": "outdated" },
  });
  expect(result.status()).toBe(409);
  expect(await result.json()).toEqual({ detail: "Task changed. Refresh before continuing." });
  expect(await listTasks(request)).toEqual([task]);
});
