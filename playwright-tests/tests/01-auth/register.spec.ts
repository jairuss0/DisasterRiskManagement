
/**
 * Module 1: Authentication - Registration
 * Source files: register.php, api/auth.php
 */

import { test, expect } from '../../fixtures/test-fixtures';
import { RegisterPage } from '../../pages/RegisterPage';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { API, expectJson } from '../../helpers/api.helper';
import { uniqueEmail, uniqueUsername } from '../../test-data/users';

const VALID_PASSWORD = 'PwTest#12345';

test.describe('Registration page', () => {
  test('registration page loads without HTTP or PHP errors', async ({ page }) => {
    const registerPage = new RegisterPage(page);

    await registerPage.goto();

    await expect(page).toHaveURL(/register\.php/);
    await expectNoPhpErrors(page);

    await expect(registerPage.fullName).toBeVisible();
    await expect(registerPage.email).toBeVisible();
    await expect(registerPage.username).toBeVisible();
    await expect(registerPage.password).toBeVisible();
    await expect(registerPage.confirmPassword).toBeVisible();
    await expect(registerPage.submitButton).toBeVisible();
  });

  test('shows validation errors for empty required fields', async ({ page }) => {
    const registerPage = new RegisterPage(page);

    await registerPage.goto();
    await registerPage.submitButton.click();

    await expect(registerPage.fullName).toHaveClass(/is-invalid/);
    await expect(registerPage.email).toHaveClass(/is-invalid/);
    await expect(registerPage.username).toHaveClass(/is-invalid/);
    await expect(registerPage.password).toHaveClass(/is-invalid/);
    await expect(registerPage.confirmPassword).toHaveClass(/is-invalid/);

    await expect(registerPage.errorMessage).toBeHidden();
  });

  test('rejects mismatched password confirmation', async ({ page }) => {
    const registerPage = new RegisterPage(page);

    await registerPage.goto();

    await registerPage.fullName.fill('Playwright Test Resident');
    await registerPage.email.fill(`pwtest_${Date.now()}@example.com`);
    await registerPage.username.fill(`pwtest_${Date.now()}`);
    await registerPage.password.fill('TestPassword123');
    await registerPage.confirmPassword.fill('DifferentPassword123');

    await registerPage.submitButton.click();

    await expect(registerPage.confirmPassword).toHaveClass(/is-invalid/);
    await expect(registerPage.errorMessage).toBeHidden();
  });

  test('rejects passwords shorter than 8 characters', async ({ page }) => {
    const registerPage = new RegisterPage(page);

    await registerPage.goto();

    await registerPage.fullName.fill('Playwright Test Resident');
    await registerPage.email.fill(`pwtest_${Date.now()}@example.com`);
    await registerPage.username.fill(`pwtest_${Date.now()}`);
    await registerPage.password.fill('Test123');
    await registerPage.confirmPassword.fill('Test123');

    await registerPage.submitButton.click();

    await expect(registerPage.password).toHaveClass(/is-invalid/);
  });

  test('rejects a duplicate username', async ({ page, credentialsFor }) => {
    // The server answers 409 before inserting anything, so no data is created.
    const { username } = credentialsFor('resident');
    const registerPage = new RegisterPage(page);

    await registerPage.goto();
    await registerPage.fillForm({
      fullName: 'Playwright Duplicate Username',
      email: uniqueEmail('dupu'),
      username,
      password: VALID_PASSWORD,
    });
    await registerPage.submitButton.click();

    await expect(registerPage.errorMessage).toBeVisible();
    await expect(registerPage.errorMessage).toContainText('already exists');
    await expect(registerPage.successMessage).toBeHidden();
  });

  test('rejects a duplicate email', async ({ page }) => {
    const existingEmail = process.env.TEST_RESIDENT_EMAIL?.trim();
    test.skip(
      !existingEmail,
      'Set TEST_RESIDENT_EMAIL in .env to the email of the existing resident test account.'
    );
    const registerPage = new RegisterPage(page);

    await registerPage.goto();
    await registerPage.fillForm({
      fullName: 'Playwright Duplicate Email',
      email: existingEmail!,
      username: uniqueUsername('dupe'),
      password: VALID_PASSWORD,
    });
    await registerPage.submitButton.click();

    await expect(registerPage.errorMessage).toBeVisible();
    await expect(registerPage.errorMessage).toContainText('already exists');
    await expect(registerPage.successMessage).toBeHidden();
  });

  test('registers a new resident account with valid data', async ({
    page,
    requireDataChanges,
  }) => {
    // Creates a real account (pwtest_ prefix). Only on a disposable test DB.
    requireDataChanges();
    const registerPage = new RegisterPage(page);

    await registerPage.goto();
    await registerPage.fillForm({
      fullName: 'Playwright Test Resident',
      email: uniqueEmail('ok'),
      username: uniqueUsername('ok'),
      password: VALID_PASSWORD,
    });
    await registerPage.submitButton.click();

    await expect(registerPage.successMessage).toContainText('Account created');
    await expect(registerPage.errorMessage).toBeHidden();
    // register.php redirects to the login page after ~1.2s.
    await expect(page).toHaveURL(/login\.php/);
  });
});

test.describe('Registration - role escalation (security)', () => {
  test('public registration does not offer the DRRMO role', async ({ page }) => {
    const registerPage = new RegisterPage(page);

    await registerPage.goto();

    await expect(
      page.locator('select[name="role"] option[value="drrmo"]')
    ).toHaveCount(0);
  });

  for (const role of ['drrmo', 'admin']) {
    test(`server rejects or downgrades role=${role} sent directly to registration API`, async ({
      request,
      requireDataChanges,
    }) => {
      // May create an account if the API is vulnerable, so it needs a test DB.
      requireDataChanges();
      const label = role === 'admin' ? 'esca' : 'escd';
      const username = uniqueUsername(label);

      const reg = await request.post(`${API.auth}?action=register`, {
        data: {
          full_name: `Playwright Escalation ${role}`,
          email: uniqueEmail(label),
          username,
          password: VALID_PASSWORD,
          role,
        },
      });
      if (!reg.ok()) return; // refused outright: secure.

      // Accepted: the account must have been downgraded to resident.
      const login = await request.post(`${API.auth}?action=login`, {
        data: { identifier: username, password: VALID_PASSWORD },
      });
      const body = (await expectJson(login)) as { role?: string };
      expect(body.role, `Self-registered account got role "${body.role}" instead of "resident"`).toBe('resident');
    });
  }
});


