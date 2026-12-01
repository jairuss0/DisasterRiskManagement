/**
 * Integration: incident approval workflow
 * Source files: login.php, report-incident.php, admin/moderation.php, api/incidents.php
 *
 * Planned flow (only steps the application actually supports will be implemented):
 *   1. Resident logs in.
 *   2. Resident submits a test incident (description marked with TEST_INCIDENT_MARKER).
 *   3. DRRMO/admin moderator opens the moderation page.
 *   4. Moderator approves (or rejects) that exact incident.
 *   5. The new status is shown correctly (moderation list, resident view, public map).
 *   6. Cleanup: remove ONLY the incident created in step 2, if a safe way exists.
 *
 * Each role uses its own browser context so sessions never mix.
 */
import { test } from '../../fixtures/test-fixtures';

const NEEDS_SOURCE =
  'Pending: login helper, report-incident.php form, admin/moderation.php actions, and how approved incidents appear publicly.';

test.describe('Incident approval flow', () => {
  test('resident report approved by a moderator shows the approved status', async ({ credentialsFor, requireDataChanges }) => {
    credentialsFor('resident');
    credentialsFor('drrmo');
    requireDataChanges();
    test.skip(true, NEEDS_SOURCE);
  });

  test('resident report rejected by a moderator shows the rejected status and is not public', async ({ credentialsFor, requireDataChanges }) => {
    credentialsFor('resident');
    credentialsFor('drrmo');
    requireDataChanges();
    test.skip(true, NEEDS_SOURCE);
  });
});
