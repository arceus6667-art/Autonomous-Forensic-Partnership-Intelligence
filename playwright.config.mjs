import { defineConfig, devices } from '@playwright/test';

const target = process.env.AFPI_TEST_BASE_URL;
const executablePath = process.env.AFPI_TEST_CHROMIUM_PATH;
const port = Number(process.env.AFPI_TEST_PORT ?? 3106);
const baseURL = target || 'http://127.0.0.1:' + port;

export default defineConfig({
  testDir: './tests/browser',
  retries: 0,
  timeout: 45_000,
  use: { baseURL, launchOptions: executablePath ? { executablePath } : {}, trace: 'retain-on-failure', acceptDownloads: true, timezoneId: 'America/Los_Angeles', reducedMotion: 'reduce' },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: target ? undefined : {
    command: 'node node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ' + port,
    url: baseURL,
    reuseExistingServer: false,
    timeout: 30_000,
  },
});
