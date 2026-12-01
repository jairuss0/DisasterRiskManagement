/**
 * Module 9: Notifications
 * Source files: api/notifications.php (+ UI that shows them)
 *
 * All tests are skipped until the source is reviewed. They are listed now so
 * the plan is visible in the report; none of them can pass without real assertions.
 */
import { test } from '../../fixtures/test-fixtures';

const NEEDS_SOURCE = 'Pending source review of api/notifications.php and the UI that displays notifications';

test.describe('Notifications', () => {
  test('notifications load for a logged-in user', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });

  test('empty notification state is shown', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('marking a notification as read updates its state (if supported)', async ({ credentialsFor, requireDataChanges }) => {
    credentialsFor('resident');
    requireDataChanges(); // creates/changes records: test database only
    test.skip(true, NEEDS_SOURCE);
  });

  test('guest request to the notifications API is refused', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('invalid requests return a clear error', async () => {
    test.skip(true, NEEDS_SOURCE);
  });
});
