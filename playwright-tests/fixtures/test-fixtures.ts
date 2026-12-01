/**
 * Shared Playwright fixtures.
 *
 * Import `test` and `expect` from here instead of '@playwright/test':
 *
 *   import { test, expect } from '../../fixtures/test-fixtures';
 *
 * Fixtures provided:
 *   - credentialsFor(role): returns that role's credentials from .env,
 *     or SKIPS the test with a clear reason if they are not configured.
 *   - requireDataChanges(): SKIPS the test unless ALLOW_DATA_CHANGES=true,
 *     protecting shared/production data from tests that create or change records.
 *
 * Logged-in page fixtures (residentPage, drrmoPage, adminPage) will be added
 * here after helpers/auth.helper.ts is implemented from the real login code.
 */
import { test as base } from '@playwright/test';
import { Credentials, Role, getCredentials, missingCredentialsMessage } from '../test-data/users';

type Fixtures = {
  credentialsFor: (role: Role) => Credentials;
  requireDataChanges: () => void;
};

export const test = base.extend<Fixtures>({
  credentialsFor: async ({}, use) => {
    await use((role: Role) => {
      const credentials = getCredentials(role);
      test.skip(!credentials, missingCredentialsMessage(role));
      return credentials as Credentials;
    });
  },

  requireDataChanges: async ({}, use) => {
    await use(() => {
      test.skip(
        process.env.ALLOW_DATA_CHANGES !== 'true',
        'This test creates or changes records. Set ALLOW_DATA_CHANGES=true only when using a disposable test database.',
      );
    });
  },
});

export { expect } from '@playwright/test';
