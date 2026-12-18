import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Home from "@/app/page";

describe("Home page", () => {
  // CT-025
  it("renders the real dashboard and loads the task collection", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(Response.json([]));
    render(<Home />);

    expect(screen.getByRole("heading", { name: "Make progress visible." })).toBeInTheDocument();
    expect(await screen.findByText("Your workspace is clear")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /new task/i })).toBeEnabled();
    expect(fetch).toHaveBeenCalledExactlyOnceWith("/api/tasks", expect.objectContaining({ method: "GET" }));
  });
});
