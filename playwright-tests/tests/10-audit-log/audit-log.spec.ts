/**
 * Module 10: Audit Log
 * Source files: admin/logs.php, api/audit_log.php
 *
 * All tests are skipped until the source is reviewed. They are listed now so
 * the plan is visible in the report; none of them can pass without real assertions.
 */
import { test } from '../../fixtures/test-fixtures';

const NEEDS_SOURCE = 'Pending source review of admin/logs.php and api/audit_log.php (role check, columns, filters)';

test.describe('Audit log', () => {
  test('authorized user can open the audit log', async ({ credentialsFor }) => {
    credentialsFor('admin');
    test.skip(true, NEEDS_SOURCE);
  });

  test('resident cannot open the audit log', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });

  test('log entries are listed and can be filtered', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('date range filter limits the entries', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('recorded actions show the correct user, action and time', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('guest request to the audit log API is refused', async () => {
    test.skip(true, NEEDS_SOURCE);
  });
});
