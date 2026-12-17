
import "@testing-library/jest-dom/vitest";

import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

beforeEach(() => {
  // Prevent accidental HTTP requests to a real backend.
  vi.stubGlobal(
    "fetch",
    vi.fn().mockRejectedValue(
      new Error("Unexpected network request in test"),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});
