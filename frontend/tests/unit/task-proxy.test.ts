// @vitest-environment node

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DELETE, GET, POST, PUT } from "@/app/api/tasks/[[...path]]/route";

type Method = "GET" | "POST" | "PUT" | "DELETE";
const origin = "http://backend.test:8000";
const payload = JSON.stringify({ title: "Review proxy tests" });

function context(path?: string[]) {
  return { params: Promise.resolve(path === undefined ? {} : { path }) };
}

function request(method: Method, body?: string, headers?: HeadersInit) {
  return new NextRequest("http://taskflow.test/api/tasks?ignored=1", {
    method,
    body,
    headers,
  });
}

function mockResponse(body: unknown, status = 200) {
  vi.mocked(fetch).mockResolvedValueOnce(Response.json(body, { status }));
}

function expectForward(url: string, method: Method, body?: string) {
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(fetch).toHaveBeenCalledWith(url, {
    method,
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body,
    cache: "no-store",
    signal: expect.any(AbortSignal),
    redirect: "error",
  });
}

async function expectError(response: Response, status: number, detail: string) {
  expect(response.status).toBe(status);
  expect(response.headers.get("content-type")).toContain("application/json");
  expect(await response.json()).toEqual({ detail });
}

describe("Task API route handler — mocked upstream", () => {
  beforeEach(() => {
    vi.stubEnv("API_ORIGIN", origin);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // PX-001
  it("GETs the collection using the default local upstream", async () => {
    vi.stubEnv("API_ORIGIN", undefined);
    mockResponse([{ id: 1, title: "Review" }]);

    const result = await GET(request("GET"), context());

    expectForward("http://127.0.0.1:8000/tasks", "GET");
    expect(result.status).toBe(200);
    expect(result.headers.get("content-type")).toBe("application/json");
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.json()).toEqual([{ id: 1, title: "Review" }]);
  });

  // PX-002
  it("uses the configured upstream and does not forward arbitrary headers or query parameters", async () => {
    vi.stubEnv("API_ORIGIN", `${origin}/`);
    mockResponse({ id: 42 });
    const incoming = request("GET", undefined, {
      Authorization: "Bearer synthetic-test-value",
      Cookie: "session=synthetic-test-value",
      "X-Forwarded-Host": "other.test",
      Accept: "text/plain",
    });

    const result = await GET(incoming, context(["42"]));

    expectForward(`${origin}/tasks/42`, "GET");
    expect(await result.json()).toEqual({ id: 42 });
  });

  // PX-003
  it("forwards a POST body and preserves the 201 response", async () => {
    mockResponse({ id: 7 }, 201);

    const result = await POST(request("POST", payload, { "sec-fetch-site": "same-origin" }), context([]));

    expectForward(`${origin}/tasks`, "POST", payload);
    expect(result.status).toBe(201);
    expect(await result.json()).toEqual({ id: 7 });
  });

  // PX-004
  it("forwards a PUT body to the selected task", async () => {
    mockResponse({ id: 7 });

    const result = await PUT(request("PUT", payload), context(["7"]));

    expectForward(`${origin}/tasks/7`, "PUT", payload);
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual({ id: 7 });
  });

  // PX-005
  it("returns a bodyless 204 for DELETE without reading the upstream body", async () => {
    const upstream = new Response(null, { status: 204 });
    const readBody = vi.spyOn(upstream, "text");
    vi.mocked(fetch).mockResolvedValueOnce(upstream);

    const result = await DELETE(request("DELETE"), context(["7"]));

    expectForward(`${origin}/tasks/7`, "DELETE");
    expect(result.status).toBe(204);
    expect(result.body).toBeNull();
    expect(await result.text()).toBe("");
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(readBody).not.toHaveBeenCalled();
  });

  // PX-006–008
  it.each([404, 422, 503])("preserves upstream HTTP %i and JSON detail", async (status) => {
    const detail = { detail: [{ msg: "Synthetic upstream error" }] };
    mockResponse(detail, status);

    const result = await GET(request("GET"), context(["1"]));

    expectForward(`${origin}/tasks/1`, "GET");
    expect(result.status).toBe(status);
    expect(result.headers.get("cache-control")).toBe("no-store");
    expect(await result.json()).toEqual(detail);
  });

  // PX-009–016: direct handler parameters, not a routing-engine test.
  it.each([
    { label: "zero", path: ["0"] },
    { label: "negative ID", path: ["-1"] },
    { label: "leading zero", path: ["01"] },
    { label: "non-numeric ID", path: ["abc"] },
    { label: "parent segment", path: [".."] },
    { label: "query-like ID", path: ["1?x=2"] },
    { label: "absolute URL", path: ["https://other.test"] },
    { label: "multiple segments", path: ["1", "2"] },
  ])("rejects $label without an upstream call", async ({ path }) => {
    const result = await GET(request("GET"), context(path));

    await expectError(result, 404, "Not found");
    expect(fetch).not.toHaveBeenCalled();
  });

  // PX-017–019
  it.each([
    { method: "POST" as const, handler: POST },
    { method: "PUT" as const, handler: PUT },
    { method: "DELETE" as const, handler: DELETE },
  ])("blocks cross-site $method before reading or forwarding", async ({ method, handler }) => {
    const incoming = request(method, method === "DELETE" ? undefined : payload, {
      "Sec-Fetch-Site": "cross-site",
    });
    const readBody = vi.spyOn(incoming, "text");
    const result = await handler(incoming, context(["1"]));

    await expectError(result, 403, "Cross-site request denied");
    expect(readBody).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });

  // PX-020
  it("preserves the current policy allowing cross-site GET", async () => {
    mockResponse([]);

    const result = await GET(request("GET", undefined, { "sec-fetch-site": "cross-site" }), context());

    expectForward(`${origin}/tasks`, "GET");
    expect(result.status).toBe(200);
    expect(await result.json()).toEqual([]);
  });

  // PX-021: characterization, not proof of authorization.
  it("preserves the current policy allowing a same-site write", async () => {
    mockResponse({ id: 7 }, 201);

    const result = await POST(request("POST", payload, { "sec-fetch-site": "same-site" }), context());

    expectForward(`${origin}/tasks`, "POST", payload);
    expect(result.status).toBe(201);
  });

  // PX-022
  it("accepts a request body of exactly 32768 UTF-8 bytes", async () => {
    const body = "a".repeat(32_768);
    mockResponse({ id: 1 }, 201);

    const result = await POST(request("POST", body), context());

    expectForward(`${origin}/tasks`, "POST", body);
    expect(result.status).toBe(201);
  });

  // PX-023
  it("rejects a PUT body one byte over the size limit", async () => {
    const result = await PUT(request("PUT", "a".repeat(32_769)), context(["1"]));

    await expectError(result, 413, "Request too large");
    expect(fetch).not.toHaveBeenCalled();
  });

  // PX-024
  it("counts UTF-8 bytes rather than JavaScript string length", async () => {
    const body = "é".repeat(16_385);
    expect(body.length).toBe(16_385);
    expect(new TextEncoder().encode(body).length).toBe(32_770);

    const result = await POST(request("POST", body), context());

    await expectError(result, 413, "Request too large");
    expect(fetch).not.toHaveBeenCalled();
  });

  // PX-025
  it("forwards an empty POST body for backend validation", async () => {
    mockResponse({ detail: "Body required" }, 422);

    const result = await POST(request("POST", ""), context());

    expectForward(`${origin}/tasks`, "POST", "");
    await expectError(result, 422, "Body required");
  });

  // PX-026: deterministic timeout simulation, no ten-second sleep.
  it("configures the ten-second timeout and maps an aborted upstream to 502", async () => {
    const signal = AbortSignal.abort(new DOMException("Synthetic timeout", "TimeoutError"));
    const timeout = vi.spyOn(AbortSignal, "timeout").mockReturnValue(signal);
    vi.mocked(fetch).mockImplementationOnce(async (_input, options) => {
      throw options?.signal?.reason;
    });

    const result = await GET(request("GET"), context());

    expect(timeout).toHaveBeenCalledExactlyOnceWith(10_000);
    expect(fetch).toHaveBeenCalledTimes(1);
    expect(fetch).toHaveBeenCalledWith(`${origin}/tasks`, expect.objectContaining({ signal, redirect: "error" }));
    await expectError(result, 502, "API unavailable. Is the backend running?");
  });

  // PX-027
  it("returns a generic 502 without leaking upstream failure details", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(new Error("synthetic internal upstream details"));

    const result = await GET(request("GET"), context());

    expectForward(`${origin}/tasks`, "GET");
    await expectError(result, 502, "API unavailable. Is the backend running?");
  });

  // PX-028
  it("returns 502 if the upstream response body cannot be read", async () => {
    const upstream = Response.json({ id: 1 });
    vi.spyOn(upstream, "text").mockRejectedValueOnce(new Error("Synthetic stream failure"));
    vi.mocked(fetch).mockResolvedValueOnce(upstream);

    const result = await GET(request("GET"), context());

    expectForward(`${origin}/tasks`, "GET");
    await expectError(result, 502, "API unavailable. Is the backend running?");
  });

  // PX-029
  it("returns 502 if the incoming body cannot be read, without forwarding", async () => {
    const incoming = request("POST", payload);
    vi.spyOn(incoming, "text").mockRejectedValueOnce(new Error("Synthetic read failure"));

    const result = await POST(incoming, context());

    await expectError(result, 502, "API unavailable. Is the backend running?");
    expect(fetch).not.toHaveBeenCalled();
  });
});

it("forwards the revision and preserves conflicts", async () => {
  mockResponse({ detail: "Task changed" }, 409);
  const response = await PUT(request("PUT", payload, { "X-Task-Revision": "old" }), context(["1"]));
  expect(response.status).toBe(409);
  expect(vi.mocked(fetch).mock.calls[0][1]?.headers).toHaveProperty("X-Task-Revision", "old");
});
