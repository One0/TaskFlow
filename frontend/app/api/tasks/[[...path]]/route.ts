import { NextRequest, NextResponse } from "next/server";

type Context = { params: Promise<{ path?: string[] }> };

async function proxy(request: NextRequest, context: Context) {
  const { path = [] } = await context.params;
  if (path.length > 1 || (path.length === 1 && !/^[1-9]\d*$/.test(path[0]))) {
    return NextResponse.json({ detail: "Not found" }, { status: 404 });
  }
  const origin = process.env.API_ORIGIN ?? "http://127.0.0.1:8000";
  const writes = request.method !== "GET";
  if (writes && request.headers.get("sec-fetch-site") === "cross-site") {
    return NextResponse.json({ detail: "Cross-site request denied" }, { status: 403 });
  }
  try {
    const body = ["POST", "PUT"].includes(request.method) ? await request.text() : undefined;
    if (body && new TextEncoder().encode(body).length > 32_768) {
      return NextResponse.json({ detail: "Request too large" }, { status: 413 });
    }
    const revision = request.headers.get("x-task-revision");
    const response = await fetch(`${origin.replace(/\/$/, "")}/tasks${path.length ? `/${path[0]}` : ""}`, {
      method: request.method,
      headers: { "Content-Type": "application/json", Accept: "application/json", ...(revision !== null ? { "X-Task-Revision": revision } : {}) },
      body,
      cache: "no-store",
      signal: AbortSignal.timeout(10_000),
      redirect: "error",
    });
    return new Response(response.status === 204 ? null : await response.text(), {
      status: response.status,
      headers: { "Content-Type": "application/json", "Cache-Control": "no-store" },
    });
  } catch {
    return NextResponse.json({ detail: "API unavailable. Is the backend running?" }, { status: 502 });
  }
}

export { proxy as GET, proxy as POST, proxy as PUT, proxy as DELETE };
