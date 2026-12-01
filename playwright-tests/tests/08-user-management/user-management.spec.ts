/**
 * Module 8: User Management
 * Source files: admin/users.php, api/users.php
 *
 * All tests are skipped until the source is reviewed. They are listed now so
 * the plan is visible in the report; none of them can pass without real assertions.
 */
import { test } from '../../fixtures/test-fixtures';

const NEEDS_SOURCE = 'Pending source review of admin/users.php and api/users.php (role checks, list/search, create/edit, activation)';

test.describe('User management', () => {
  test('admin can open the user management page', async ({ credentialsFor }) => {
    credentialsFor('admin');
    test.skip(true, NEEDS_SOURCE);
  });

  test('resident and DRRMO cannot open user management', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });

  test('users are listed and searchable', async ({ credentialsFor }) => {
    credentialsFor('admin');
    test.skip(true, NEEDS_SOURCE);
  });

  test('admin can create and edit a test user', async ({ credentialsFor, requireDataChanges }) => {
    credentialsFor('admin');
    requireDataChanges(); // creates/changes records: test database only
    test.skip(true, NEEDS_SOURCE);
  });

  test('role assignment is restricted to permitted roles', async ({ credentialsFor }) => {
    credentialsFor('admin');
    test.skip(true, NEEDS_SOURCE);
  });

  test('admin can deactivate and reactivate a test user', async ({ credentialsFor, requireDataChanges }) => {
    credentialsFor('admin');
    requireDataChanges(); // creates/changes records: test database only
    test.skip(true, NEEDS_SOURCE);
  });

  test('duplicate username or email is rejected', async ({ credentialsFor }) => {
    credentialsFor('admin');
    test.skip(true, NEEDS_SOURCE);
  });

  test('non-admin cannot change users by calling api/users.php directly', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });
});
