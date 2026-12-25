import { defineConfig, devices } from "@playwright/test";

const APP_PORT = 3210;
const BACKEND_PORT = 3211;
const APP_URL = `http://localhost:${APP_PORT}`;
const BACKEND_URL = `http://127.0.0.1:${BACKEND_PORT}`;
const LOCAL_HOSTS = ["127.0.0.1", "localhost"];

const databaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!databaseUrl || !LOCAL_HOSTS.includes(new URL(databaseUrl).hostname)) {
  throw new Error("Tes e2e menulis data. NEXT_PUBLIC_SUPABASE_URL harus menunjuk ke Supabase lokal (supabase start).");
}

export default defineConfig({
  testDir: "./e2e",
  outputDir: "./e2e/.results",
  tsconfig: "./e2e/tsconfig.json",
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  workers: 2,
  retries: process.env.CI ? 1 : 0,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  reporter: [[process.env.CI ? "github" : "list"], ["html", { outputFolder: "e2e/.report", open: "never" }]],
  use: {
    baseURL: APP_URL,
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    locale: "id-ID",
    timezoneId: "Asia/Jakarta",
  },
  projects: [
    {
      name: "desktop",
      use: { ...devices["Desktop Chrome"], viewport: { width: 1440, height: 900 } },
    },
    {
      name: "mobile",
      use: { ...devices["Pixel 7"] },
      testMatch: /landing\.spec\.ts/,
    },
  ],
  webServer: [
    {
      command: "go run ./cmd/server",
      cwd: "../backend",
      url: `${BACKEND_URL}/healthz`,
      timeout: 180_000,
      env: { PORT: String(BACKEND_PORT), APP_URL, RESEND_API_KEY: "e2e" },
    },
    {
      command: `npm run build && npm run start -- -p ${APP_PORT}`,
      url: APP_URL,
      timeout: 600_000,
      env: { APP_URL, BACKEND_URL },
    },
  ],
});
