
/**
 * Module 1: Authentication - Login
 * Source files: login.php, api/auth.php
 */
import { test, expect } from '../../fixtures/test-fixtures';
import { LoginPage } from '../../pages/LoginPage';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { API } from '../../helpers/api.helper';

test.describe('Login page', () => {
  test('login page loads without HTTP or PHP errors', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();

    await expect(page).toHaveURL(/login\.php/);
    await expect(loginPage.loginForm).toBeVisible();
    await expectNoPhpErrors(page);
  });

  test('shows username and password fields and a submit button', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();

    await expect(loginPage.identifierInput).toBeVisible();
    await expect(loginPage.identifierInput).toHaveAttribute(
      'name',
      'identifier',
    );

    await expect(loginPage.passwordInput).toBeVisible();
    await expect(loginPage.passwordInput).toHaveAttribute(
      'name',
      'password',
    );
    await expect(loginPage.passwordInput).toHaveAttribute(
      'type',
      'password',
    );

    await expect(loginPage.submitButton).toBeVisible();
    await expect(loginPage.submitButton).toContainText('Log In');
  });

  test('shows validation messages when submitted empty', async ({ page }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.submitButton.click();

    await expect(loginPage.identifierInput).toHaveClass(/is-invalid/);
    await expect(loginPage.passwordInput).toHaveClass(/is-invalid/);

    await expect(
      page.getByText('Enter your email or username.', { exact: true }),
    ).toBeVisible();

    await expect(
      page.getByText('Enter your password.', { exact: true }),
    ).toBeVisible();

    // Client-side validation should prevent an API request.
    await expect(loginPage.errorMessage).toHaveClass(/d-none/);
  });

  test('password visibility toggle shows and hides the password', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.passwordInput.fill('TestPassword123');

    await expect(loginPage.passwordInput).toHaveAttribute(
      'type',
      'password',
    );

    await loginPage.passwordToggle.click();

    await expect(loginPage.passwordInput).toHaveAttribute('type', 'text');
    await expect(loginPage.passwordToggle).toHaveAttribute(
      'aria-label',
      'Hide password',
    );

    await loginPage.passwordToggle.click();

    await expect(loginPage.passwordInput).toHaveAttribute(
      'type',
      'password',
    );
    await expect(loginPage.passwordToggle).toHaveAttribute(
      'aria-label',
      'Show password',
    );
  });

  test('rejects a non-existent username with an error message', async ({
    page,
  }) => {
    const loginPage = new LoginPage(page);

    await loginPage.goto();

    const nonexistentIdentifier =
      `pw-nonexistent-Date.now()-{Math.random()
        .toString(36)
        .slice(2)}@example.invalid`;

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/auth.php?action=login') &&
        response.request().method() === 'POST',
    );

    await loginPage.login(
      nonexistentIdentifier,
      'InvalidTestPassword123!',
    );

    const response = await responsePromise;

    expect(response.status()).toBe(401);

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.errorMessage).toHaveText(
      'Invalid credentials.',
    );

    await expect(loginPage.passwordInput).toHaveValue('');
    await expect(page).toHaveURL(/login\.php/);
  });

  test('resident logs in and is redirected to the resident landing page', async ({
    page,
    credentialsFor,
  }) => {
    const credentials = credentialsFor('resident');
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(credentials.username, credentials.password);

    await expect(page).toHaveURL(/\/index\.php(?:[?#].*)?$/);
    await expectNoPhpErrors(page);
  });

  test('DRRMO user logs in and is redirected to the DRRMO landing page', async ({
    page,
    credentialsFor,
  }) => {
    const credentials = credentialsFor('drrmo');
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(credentials.username, credentials.password);

    await expect(page).toHaveURL(/\/dashboard\.php(?:[?#].*)?$/);
    await expectNoPhpErrors(page);
  });

  test('admin logs in and is redirected to the admin landing page', async ({
    page,
    credentialsFor,
  }) => {
    const credentials = credentialsFor('admin');
    const loginPage = new LoginPage(page);

    await loginPage.goto();
    await loginPage.login(credentials.username, credentials.password);

    await expect(page).toHaveURL(/\/admin\/index\.php(?:[?#].*)?$/);
    await expectNoPhpErrors(page);
  });
  
  test('inactive account cannot log in', async ({
    page,
  }) => {
    const username = process.env.TEST_INACTIVE_USERNAME;
    const password = process.env.TEST_INACTIVE_PASSWORD;

    test.skip(
      !username || !password,
      'Configure TEST_INACTIVE_USERNAME and TEST_INACTIVE_PASSWORD for a dedicated inactive test account.',
    );

    const loginPage = new LoginPage(page);

    await loginPage.goto();

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/auth.php?action=login') &&
        response.request().method() === 'POST',
    );

    await loginPage.login(username!, password!);

    const response = await responsePromise;

    expect(response.status()).toBe(403);

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.errorMessage).toHaveText(
      'This account has been deactivated. Contact an administrator.',
    );

    await expect(page).toHaveURL(/login\.php/);
  });

  test('locked account cannot log in', async ({
    page,
  }) => {
    const username = process.env.TEST_LOCKED_USERNAME;
    const password = process.env.TEST_LOCKED_PASSWORD;

    test.skip(
      !username || !password,
      'Configure TEST_LOCKED_USERNAME and TEST_LOCKED_PASSWORD for a dedicated locked test account.',
    );

    // Lock the account first: api/auth.php locks it for LOCKOUT_MINUTES (10)
    // after MAX_LOGIN_ATTEMPTS (5) wrong passwords. If it is already locked,
    // these just return 423 and the lock stays in place.
    const MAX_LOGIN_ATTEMPTS = 5;
    for (let i = 0; i < MAX_LOGIN_ATTEMPTS; i++) {
      const res = await page.request.post(`${API.auth}?action=login`, {
        data: { identifier: username, password: `wrong-${password}` },
      });
      expect([401, 423]).toContain(res.status());
    }

    const loginPage = new LoginPage(page);

    await loginPage.goto();

    const responsePromise = page.waitForResponse(
      (response) =>
        response.url().includes('/api/auth.php?action=login') &&
        response.request().method() === 'POST',
    );

    // Even the CORRECT password must be refused while locked.
    await loginPage.login(username!, password!);

    const response = await responsePromise;

    expect(response.status()).toBe(423);

    await expect(loginPage.errorMessage).toBeVisible();
    await expect(loginPage.errorMessage).toHaveText(
      'Account temporarily locked due to repeated failed attempts. Try again later.',
    );

    await expect(page).toHaveURL(/login\.php/);
  });



  
});


