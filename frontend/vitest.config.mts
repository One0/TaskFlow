
import { dirname } from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

const rootDirectory = dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  plugins: [react()],

  resolve: {
    alias: {
      "@": rootDirectory,
    },
  },

  test: {
    environment: "jsdom",
    globals: false,

    setupFiles: ["./tests/setup.ts"],

    include: [
      "tests/unit/**/*.test.{ts,tsx}",
      "tests/components/**/*.test.{ts,tsx}",
    ],

    isolate: true,
    clearMocks: true,
    restoreMocks: true,
    unstubGlobals: true,

    passWithNoTests: false,

    testTimeout: 5_000,
    hookTimeout: 5_000,

    coverage: {
      provider: "v8",
      reportsDirectory: "./coverage",
      reporter: ["text", "html", "json-summary", "lcovonly"],
      clean: true,
      reportOnFailure: true,
      include: [
        "app/**/*.{ts,tsx}",
        "components/**/*.{ts,tsx}",
        "lib/**/*.{ts,tsx}",
      ],
      exclude: ["**/*.d.ts"],
      // Enforce global quality plus per-file floors for critical code.
      thresholds: {
        statements: 95,
        branches: 95,
        functions: 95,
        lines: 95,
        "lib/**/*.{ts,tsx}": {
          perFile: true,
          statements: 90,
          branches: 90,
          functions: 90,
          lines: 90,
        },
        "components/dashboard{.tsx,/**/*.{ts,tsx}}": {
          perFile: true,
          statements: 95,
          branches: 95,
          functions: 95,
          lines: 95,
        },
        "app/api/tasks/**/route.ts": {
          perFile: true,
          statements: 100,
          branches: 100,
          functions: 100,
          lines: 100,
        },
      },
    },
  },
});
