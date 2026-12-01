/**
 * Playwright configuration
 * ------------------------
 * Docs: https://playwright.dev/docs/test-configuration
 *
 * Environment variables are loaded from a `.env` file in THIS folder
 * (playwright-tests/) using the `dotenv` package. Playwright does NOT load
 * .env files on its own, which is why dotenv is imported here.
 */
import { defineConfig, devices } from '@playwright/test';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '.env') });

/**
 * BASE_URL must point to the folder that contains index.php, login.php, etc.
 *
 *   PHP built-in server:  BASE_URL=http://localhost:8000
 *   XAMPP subfolder:      BASE_URL=http://localhost/<your-folder-name>
 *
 * A trailing slash is always added. This matters for the XAMPP subfolder case:
 * tests navigate with RELATIVE paths such as page.goto('login.php')
 * (no leading slash), which resolve against the base URL:
 *
 *   http://localhost/MyApp/  +  'login.php'   ->  http://localhost/MyApp/login.php   (correct)
 *   http://localhost/MyApp/  +  '/login.php'  ->  http://localhost/login.php         (WRONG)
 */
function normalizeBaseUrl(raw: string): string {
  const trimmed = raw.trim();
  return trimmed.endsWith('/') ? trimmed : `${trimmed}/`;
}

// Fallback is only a convenience for the PHP built-in server. Set BASE_URL in .env.
const BASE_URL = normalizeBaseUrl(process.env.BASE_URL || 'http://localhost:8000');

// Firefox and WebKit are off by default. Set ENABLE_ALL_BROWSERS=true in .env
// (and run `npx playwright install firefox webkit`) to turn them on.
const enableAllBrowsers = process.env.ENABLE_ALL_BROWSERS === 'true';

// UI tests run in browser projects; API tests run in their own project.
const uiTestIgnore = ['**/api/**'];

export default defineConfig({
  testDir: './tests',

  // Tests must not depend on each other's order.
  fullyParallel: true,

  // Fail the run if a stray `test.only` was committed.
  forbidOnly: !!process.env.CI,

  retries: process.env.CI ? 2 : 0,

  // Run serially locally to avoid overloading a local XAMPP/MySQL setup
  // and to reduce conflicts on shared test accounts.
  workers: 1,

  // Max time for a single test.
  timeout: 30_000,

  // Max time for a single expect() assertion to become true.
  expect: { timeout: 10_000 },

  // Where screenshots, videos and traces are saved.
  outputDir: 'test-results',

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],

  use: {
    baseURL: BASE_URL,
    screenshot: 'only-on-failure',
    trace: 'retain-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 15_000,
    launchOptions: { slowMo: 500 },
  },

  projects: [
    {
      name: 'chromium',
      testIgnore: uiTestIgnore,
      use: { ...devices['Desktop Chrome'] },
    },
    ...(enableAllBrowsers
      ? [
          // Branded browsers: use the Chrome / Edge installed on this machine.
          { name: 'chrome', testIgnore: uiTestIgnore, use: { ...devices['Desktop Chrome'], channel: 'chrome' } },
          { name: 'edge', testIgnore: uiTestIgnore, use: { ...devices['Desktop Edge'], channel: 'msedge' } },
          { name: 'firefox', testIgnore: uiTestIgnore, use: { ...devices['Desktop Firefox'] } },
          { name: 'webkit', testIgnore: uiTestIgnore, use: { ...devices['Desktop Safari'] } },
        ]
      : []),
    {
      // API tests use Playwright's `request` fixture; no browser is needed.
      name: 'api',
      testMatch: '**/api/**/*.spec.ts',
    },
  ],

  // This framework never starts the PHP app automatically.
  // Start XAMPP or `php -S localhost:8000` yourself before running tests.
});
