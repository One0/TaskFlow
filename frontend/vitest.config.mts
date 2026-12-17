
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
      // Report all application source; enforce the gate only on lib.
      thresholds: {
        "lib/**/*.{ts,tsx}": {
          perFile: true,
          statements: 80,
          branches: 70,
          functions: 80,
          lines: 80,
        },
      },
    },
  },
});
