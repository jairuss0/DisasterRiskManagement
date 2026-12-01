/**
 * Small helpers for API tests (Playwright `request` fixture).
 *
 * Endpoint PATHS below are the files known to exist in the application.
 * HTTP methods, parameters and JSON shapes are NOT assumed here; they will be
 * added per test after the PHP source is reviewed.
 */
import { APIResponse, expect } from '@playwright/test';

/**
 * Known API endpoint files, relative to BASE_URL (no leading slash, so the
 * XAMPP subfolder setup keeps working).
 */
export const API = {
  auth: 'api/auth.php',
  incidents: 'api/incidents.php',
  layers: 'api/layers.php',
  search: 'api/search.php',
  dashboard: 'api/dashboard.php',
  reports: 'api/reports.php',
  users: 'api/users.php',
  notifications: 'api/notifications.php',
  auditLog: 'api/audit_log.php',
  hotspots: 'api/hotspots.php',
  forecast: 'api/forecast.php',
  reportedCases: 'api/reported_cases.php',
} as const;

/**
 * Asserts the response is JSON and returns the parsed body.
 * Gives a readable failure (status + first part of the body) when the server
 * returns HTML, e.g. a PHP warning or error page, instead of JSON.
 */
export async function expectJson(response: APIResponse): Promise<unknown> {
  const contentType = response.headers()['content-type'] ?? '';
  const text = await response.text();
  expect(
    contentType,
    `Expected JSON from ${response.url()} (HTTP ${response.status()}), got "${contentType}". Body starts with: ${text.slice(0, 200)}`,
  ).toContain('application/json');
  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`Response from ${response.url()} is not valid JSON. Body starts with: ${text.slice(0, 200)}`);
  }
}

/**
 * Asserts a response did not succeed, i.e. the request was refused.
 * The exact expected status (401, 403, a JSON error flag, a redirect...) must
 * be confirmed from the source; use a stricter assertion once known.
 */
export function expectNotSuccessful(response: APIResponse): void {
  expect(response.ok(), `Expected ${response.url()} to refuse the request, got HTTP ${response.status()}`).toBeFalsy();
}
