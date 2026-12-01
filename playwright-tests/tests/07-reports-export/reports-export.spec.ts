/**
 * Module 7: Reports and Export
 * Source files: api/reports.php (+ the page that triggers it)
 *
 * All tests are skipped until the source is reviewed. They are listed now so
 * the plan is visible in the report; none of them can pass without real assertions.
 */
import { test } from '../../fixtures/test-fixtures';

const NEEDS_SOURCE = 'Pending source review of api/reports.php and the page that calls it (parameters, export formats, file names)';

test.describe('Reports and export', () => {
  test('report is generated for valid filters', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('date range filter limits the results', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('export downloads a file of the expected type', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('empty results are handled gracefully', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('invalid parameters return a clear error', async () => {
    test.skip(true, NEEDS_SOURCE);
  });

  test('unauthorized roles cannot generate reports', async ({ credentialsFor }) => {
    credentialsFor('resident');
    test.skip(true, NEEDS_SOURCE);
  });
});
