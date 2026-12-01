/**
 * Incident test data.
 *
 * PLACEHOLDER: the real form fields (names, allowed categories, required
 * fields, coordinate format) must be taken from report-incident.php and the
 * incident API before real data objects are added here.
 */
import { RUN_ID, TEST_RECORD_PREFIX } from './users';

/**
 * Marker placed in the text of every incident created by tests, so testers
 * and cleanup code can recognise automated test records.
 */
export const TEST_INCIDENT_MARKER = `[${TEST_RECORD_PREFIX.toUpperCase()} ${RUN_ID}]`;

/** Description text that clearly identifies an automated test incident. */
export function testIncidentDescription(note = 'Automated Playwright test incident. Safe to delete.'): string {
  return `${TEST_INCIDENT_MARKER} ${note}`;
}

// TODO (after reviewing report-incident.php):
// export const validIncident = { ...real field names and valid values... };
// export const invalidIncidents = [ ...one object per validation rule... ];
