import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./e2e",
  workers: 1,
  retries: 0,
  timeout: 45000,
  use: {
    baseURL: process.env.AW_TEST_URL,
    channel: process.env.AW_BROWSER || undefined,
    viewport: { width: 1440, height: 1000 },
    acceptDownloads: true,
  },
});
