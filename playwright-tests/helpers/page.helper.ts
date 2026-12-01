/**
 * Generic page checks that do not depend on any application selector.
 */
import { Page, expect } from '@playwright/test';

/**
 * Fails if the page shows typical PHP error output.
 * PHP prints these when display_errors is on, e.g. "Fatal error: ..." or
 * "Warning: Undefined variable ...".
 */
export async function expectNoPhpErrors(page: Page): Promise<void> {
  const body = page.locator('body');
  await expect(body).not.toContainText(/(Fatal error|Parse error|Warning|Notice|Deprecated):\s/);
  await expect(body).not.toContainText(/Uncaught (Exception|Error|PDOException)/);
}

/**
 * Opens a page by RELATIVE path (e.g. 'login.php') and checks the HTTP status.
 * Never pass a leading slash: it would break the XAMPP subfolder base URL.
 */
export async function openPage(page: Page, relativePath: string): Promise<void> {
  if (relativePath.startsWith('/')) {
    throw new Error(`Use a relative path without a leading slash: '${relativePath.slice(1)}'`);
  }
  const response = await page.goto(relativePath);
  expect(response, `No response when opening ${relativePath}`).not.toBeNull();
  expect(response!.status(), `Unexpected HTTP status for ${relativePath}`).toBeLessThan(400);
}
