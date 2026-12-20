import { defineConfig, devices } from "@playwright/test";

const frontendURL = "http://127.0.0.1:3037";
const backendURL = "http://127.0.0.1:8037";

export default defineConfig({
  testDir: "./tests/e2e",
  testMatch: "**/*.spec.ts",
  fullyParallel: false,
  // All cases share one disposable SQLite database, reset before each case.
  workers: 1,
  forbidOnly: true,
  retries: 0,
  timeout: 30_000,
  expect: { timeout: 10_000 },
  reporter: [
    ["list"],
    ["html", { open: "never" }],
    ["junit", { outputFile: "test-results/junit.xml" }],
  ],
  outputDir: "test-results",
  use: {
    baseURL: frontendURL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", testMatch: "**/smoke.spec.ts", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", testMatch: "**/smoke.spec.ts", use: { ...devices["iPhone 13"] } },
    { name: "touch", testMatch: "**/smoke.spec.ts", use: { ...devices["Pixel 7"] } },
  ],
  webServer: [
    {
      command: "uv run --locked --extra dev --python 3.13 python scripts/e2e_server.py",
      cwd: "../backend",
      url: `${backendURL}/health`,
      reuseExistingServer: false,
      timeout: 120_000,
      gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
    },
    {
      command: process.env.E2E_PRODUCTION === "1"
        ? "node .next/standalone/server.js"
        : "npm run dev -- --hostname 127.0.0.1 --port 3037",
      url: frontendURL,
      env: { HOSTNAME: "127.0.0.1", PORT: "3037", API_ORIGIN: backendURL, NEXT_TELEMETRY_DISABLED: "1" },
      reuseExistingServer: false,
      timeout: 120_000,
      gracefulShutdown: { signal: "SIGTERM", timeout: 5_000 },
    },
  ],
});
