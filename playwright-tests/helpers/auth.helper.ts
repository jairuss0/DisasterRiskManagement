/**
 * Authentication helpers. Logs in and out exactly like a real user does:
 *   - login:  login.php form -> api/auth.php?action=login -> redirect by role
 *   - logout: user dropdown "Logout" link -> confirm modal (assets/js/main.js)
 *             -> logout.php (destroys the session) -> index.php
 */
import { Page, expect } from '@playwright/test';
import { Credentials, Role } from '../test-data/users';
import { LoginPage } from '../pages/LoginPage';

/** Landing page api/auth.php redirects each role to after login. */
export const LANDING: Record<Role, RegExp> = {
  resident: /\/index\.php$/,
  drrmo: /\/dashboard\.php$/,
  admin: /\/admin\/index\.php$/,
};

/** Logs in through the real login page and waits for the role's landing page. */
export async function loginAs(page: Page, role: Role, credentials: Credentials): Promise<void> {
  const loginPage = new LoginPage(page);
  await loginPage.goto();
  await loginPage.login(credentials.username, credentials.password);
  await expect(page, `Login as ${role} did not reach its landing page`).toHaveURL(LANDING[role]);
}

/**
 * Logs out through the UI: opens the user dropdown (public navbar or admin
 * header), clicks "Logout", confirms the modal, and waits for index.php.
 */
export async function logout(page: Page): Promise<void> {
  const userMenu = page.locator('.dropdown:has(a[href$="/logout.php"]) > [data-bs-toggle="dropdown"]').first();
  await userMenu.click();
  await page.locator('.dropdown-menu.show a[href$="/logout.php"]').click();

  const confirm = page.locator('#logoutConfirmModal');
  await expect(confirm).toBeVisible();
  await expect(confirm).toContainText('Are you sure you want to log out?');
  await confirm.locator('#logoutConfirmBtn').click();

  await expect(page).toHaveURL(/\/index\.php$/);
}
