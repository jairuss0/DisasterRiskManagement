/**
 * API: Authentication endpoint (api/auth.php)
 *
 * Runs in the `api` project (no browser). Uses Playwright's `request` fixture,
 * which uses the same BASE_URL as the UI tests.
 *
 * HTTP methods, parameter names and JSON response shapes are NOT assumed.
 * They will be filled in from api/auth.php. No destructive requests are sent.
 */
import { test, expect } from '../../fixtures/test-fixtures';
import { API } from '../../helpers/api.helper';

const NEEDS_SOURCE = 'Pending review of api/auth.php (methods, action parameter, request fields, JSON response format).';

test.describe('api/auth.php', () => {
  // Real check: the endpoint file is reachable and is not a server error.
  // It does not assume which method/parameters are valid, so any 2xx-4xx is accepted
  // (e.g. 400/405 for a bare GET), but a 404 or 5xx fails the test.
  test('endpoint exists and does not return a server error', async ({ request }) => {
    const response = await request.get(API.auth);
    expect(response.status(), 'api/auth.php not found - check BASE_URL').not.toBe(404);
    expect(response.status(), 'api/auth.php returned a server error').toBeLessThan(500);
  });

  test('login with valid credentials returns success JSON', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });

  test('login with a non-existent username returns an error JSON', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('missing parameters return a clear error', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('registration API does not grant the DRRMO role to the public', async ({ requireDataChanges }) => {
    requireDataChanges();
    test.skip(true, `${NEEDS_SOURCE} See the security note in tests/01-auth/register.spec.ts.`);
  });

  test('registration API does not grant the admin role to the public', async ({ requireDataChanges }) => {
    requireDataChanges();
    test.skip(true, NEEDS_SOURCE);
  });
});
