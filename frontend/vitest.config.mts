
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
  },
});
