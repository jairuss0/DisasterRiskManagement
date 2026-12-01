/**
 * Module 1: Authentication - Logout and session handling
 * Source files: logout.php, includes/auth.php (require_login / require_role),
 *               includes/navbar.php, includes/admin_header.php, assets/js/main.js
 *
 * Access rules (includes/auth.php):
 *   - guest on a protected page        -> redirect to login.php
 *   - logged in but wrong role         -> HTTP 403 + 403.php ("Not Authorized")
 */
import { test, expect } from '../../fixtures/test-fixtures';
import { LANDING, loginAs, logout } from '../../helpers/auth.helper';

const LOGOUT_LINK = 'a[href$="/logout.php"]';

/** Pages and the roles allowed on each (from require_role() in each file). */
const PROTECTED_PAGES = {
  'dashboard.php': ['drrmo', 'admin'],
  'report-incident.php': ['resident', 'drrmo', 'admin'],
  'admin/index.php': ['admin'],
  'admin/moderation.php': ['admin'],
  'admin/users.php': ['admin'],
  'admin/logs.php': ['admin'],
  'admin/data-management.php': ['admin'],
  'admin/hotspots.php': ['drrmo', 'admin'],
} as const;

const ADMIN_ONLY = Object.entries(PROTECTED_PAGES)
  .filter(([, roles]) => roles.length === 1 && roles[0] === 'admin')
  .map(([path]) => path);

test.describe('Logout and session', () => {
  test('logged-in user can log out and is returned to a public page', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    await expect(page.locator(LOGOUT_LINK).first()).toBeAttached();

    await logout(page);

    // Back on the public map, shown as a guest.
    await expect(page).toHaveURL(/\/index\.php$/);
    await expect(page.locator('#map')).toBeVisible();
    await expect(page.locator(LOGOUT_LINK)).toHaveCount(0);
    await expect(page.locator('a[href$="/login.php"]').first()).toBeVisible();
  });

  test('cancelling the logout confirmation keeps the user logged in', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));

    await page.locator('.dropdown:has(a[href$="/logout.php"]) > [data-bs-toggle="dropdown"]').first().click();
    await page.locator(`.dropdown-menu.show ${LOGOUT_LINK}`).click();
    const confirm = page.locator('#logoutConfirmModal');
    await expect(confirm).toBeVisible();
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    await expect(confirm).toBeHidden();

    // Still logged in: a protected page opens normally.
    const res = await page.goto('report-incident.php');
    expect(res!.status()).toBe(200);
    await expect(page).toHaveURL(/report-incident\.php/);
  });

  test('after logout, protected pages redirect to login or are refused', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    await page.goto('report-incident.php');
    await expect(page).toHaveURL(/report-incident\.php/);

    await logout(page);

    await page.goto('report-incident.php');
    await expect(page).toHaveURL(/login\.php/);

    // The old session is gone server-side too: the API treats us as a guest.
    const api = await page.request.get('api/layers.php?action=list');
    expect(api.status()).toBe(401);
  });

  test('after logout, the browser back button does not reveal protected content', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    await expect(page).toHaveURL(LANDING.admin);

    await logout(page);
    await page.goBack();

    // Going back must not show the cached admin page: the server re-checks
    // the (destroyed) session and sends the browser to the login page.
    await expect(page).toHaveURL(/login\.php/);
    await expect(page.locator('#loginForm')).toBeVisible();
    await expect(page.locator(LOGOUT_LINK)).toHaveCount(0);
  });
});

test.describe('Access restrictions for guests', () => {
  for (const path of Object.keys(PROTECTED_PAGES)) {
    test(`guest cannot view ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page).toHaveURL(/login\.php/);
      await expect(page.locator('#loginForm')).toBeVisible();
    });
  }
});

test.describe('Role-based authorization', () => {
  test('resident cannot open admin pages or the DRRMO dashboard', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));

    for (const path of [...ADMIN_ONLY, 'dashboard.php', 'admin/hotspots.php']) {
      const res = await page.goto(path);
      expect(res!.status(), `resident opening ${path}`).toBe(403);
      await expect(page.getByRole('heading', { name: 'Not Authorized' })).toBeVisible();
    }
  });

  test('DRRMO user cannot open admin-only pages', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));

    for (const path of ADMIN_ONLY) {
      const res = await page.goto(path);
      expect(res!.status(), `DRRMO opening ${path}`).toBe(403);
      await expect(page.getByRole('heading', { name: 'Not Authorized' })).toBeVisible();
    }
  });

  test('DRRMO user can open the pages DRRMO is allowed to use', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));

    for (const path of ['dashboard.php', 'admin/hotspots.php', 'report-incident.php']) {
      const res = await page.goto(path);
      expect(res!.status(), `DRRMO opening ${path}`).toBe(200);
      await expect(page).toHaveURL(new RegExp(path.replace('.', '\\.')));
    }
  });

  test('admin can open every protected page', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));

    for (const path of Object.keys(PROTECTED_PAGES)) {
      const res = await page.goto(path);
      expect(res!.status(), `admin opening ${path}`).toBe(200);
      await expect(page).toHaveURL(new RegExp(path.replace('.', '\\.')));
    }
  });
});
