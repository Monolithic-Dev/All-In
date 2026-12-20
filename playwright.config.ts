import { defineConfig, devices } from "@playwright/test";

const useProductionServer =
  process.env.PLAYWRIGHT_SERVER_MODE === "production" || process.env.CI === "true";

export default defineConfig({
  testDir: "./tests/e2e",
  timeout: 30_000,
  // Supabase-backed fixture journeys can legitimately take several seconds
  // per transactional request over the remote development connection.
  expect: { timeout: 15_000 },
  // E2E cases share one CI PostgreSQL database. Serial execution prevents
  // desktop/mobile projects from mutating the same fixture state concurrently.
  workers: 1,
  fullyParallel: false,
  // A stuck browser or dev server must fail the workflow, never hold a runner.
  globalTimeout: 12 * 60 * 1000,
  use: {
    baseURL: "http://127.0.0.1:3000",
    // Local fallback for machines where Playwright's managed Chromium download
    // is blocked; CI leaves this unset and uses the managed browser binary.
    // Set PLAYWRIGHT_EXECUTABLE_PATH for Brave or another installed Chromium
    // browser; otherwise PLAYWRIGHT_CHANNEL can select Chrome/Edge.
    launchOptions: {
      executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined,
    },
    channel: process.env.PLAYWRIGHT_EXECUTABLE_PATH
      ? undefined
      : process.env.PLAYWRIGHT_CHANNEL || undefined,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  webServer: {
    command:
      useProductionServer
        ? "node node_modules/next/dist/bin/next start"
        : "node node_modules/next/dist/bin/next dev",
    url: "http://127.0.0.1:3000",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    // Chromium mobile emulation keeps local and CI coverage on one installed browser.
    // The six-context journey is a stateful desktop acceptance rehearsal, not a
    // viewport test; running it twice multiplies DB contention and CI time.
    {
      name: "mobile",
      testIgnore: "**/six-context-journey.spec.ts",
      use: { ...devices["Pixel 5"] },
    },
  ],
});
