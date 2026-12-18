
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import Dashboard from "@/components/dashboard";

describe("Dashboard", () => {
  it("renders the empty workspace when no tasks exist", async () => {
    vi.mocked(fetch).mockResolvedValueOnce(
      Response.json([]),
    );

    render(<Dashboard />);

    expect(
      screen.getByRole("heading", {
        name: "Make progress visible.",
      }),
    ).toBeInTheDocument();

    expect(
      await screen.findByText("Your workspace is clear"),
    ).toBeInTheDocument();

    expect(
      screen.getByRole("button", {
        name: /new task/i,
      }),
    ).toBeEnabled();

    expect(fetch).toHaveBeenCalledWith(
      "/api/tasks",
      expect.objectContaining({
        method: "GET",
        cache: "no-store",
      }),
    );
  });

  it("displays an error when the backend is unavailable", async () => {
    vi.mocked(fetch).mockRejectedValueOnce(
      new Error("API unavailable"),
    );

    render(<Dashboard />);

    expect(
      await screen.findByRole("alert"),
    ).toHaveTextContent("API unavailable");
  });
});
