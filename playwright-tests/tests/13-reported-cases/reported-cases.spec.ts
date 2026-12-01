/**
 * Module 13: Reported Cases
 * Source files: api/reported_cases.php (shown in admin/hotspots.php)
 *
 * All tests are skipped until the source is reviewed. They are listed now so
 * the plan is visible in the report; none of them can pass without real assertions.
 */
import { test } from '../../fixtures/test-fixtures';

const NEEDS_SOURCE = 'Pending source review of api/reported_cases.php and its section in admin/hotspots.php. Historical data is imported MANUALLY with database/import_historical_cases.php; tests never run the import.';

test.describe('Reported cases', () => {
  test('reported cases load on the hotspot page', async ({ credentialsFor }) => {
    credentialsFor('drrmo');
    test.skip(true, NEEDS_SOURCE);
  });

  test('each record has the expected fields and valid values', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('search and filters work (if available)', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('empty data is handled without errors', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('guest and resident requests to the API are refused', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });

  test('totals are consistent with the listed records', async () => {
    test.skip(true, NEEDS_SOURCE);
  });
});
