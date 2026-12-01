/**
 * Test user data.
 *
 * Credentials come ONLY from environment variables (.env). Nothing real is
 * stored in this file.
 */

export type Role = 'resident' | 'drrmo' | 'admin';

export interface Credentials {
  username: string;
  password: string;
}

/** Maps each role to its .env variable names. */
const ENV_KEYS: Record<Role, { username: string; password: string }> = {
  resident: { username: 'TEST_RESIDENT_USERNAME', password: 'TEST_RESIDENT_PASSWORD' },
  drrmo: { username: 'TEST_DRRMO_USERNAME', password: 'TEST_DRRMO_PASSWORD' },
  admin: { username: 'TEST_ADMIN_USERNAME', password: 'TEST_ADMIN_PASSWORD' },
};

/** Returns credentials for a role, or null if they are not configured in .env. */
export function getCredentials(role: Role): Credentials | null {
  const keys = ENV_KEYS[role];
  const username = process.env[keys.username]?.trim();
  const password = process.env[keys.password];
  if (!username || !password) return null;
  return { username, password };
}

/** Human-readable explanation used when a test is skipped for missing credentials. */
export function missingCredentialsMessage(role: Role): string {
  const keys = ENV_KEYS[role];
  return `No ${role} test account configured. Set ${keys.username} and ${keys.password} in .env.`;
}

/**
 * Prefix for every username/email created by tests.
 * Makes test records easy to find and lets cleanup touch ONLY test-created data.
 */
export const TEST_RECORD_PREFIX = 'pwtest';

/**
 * Run ID used for unique values. Set TEST_RUN_ID in .env to reproduce a run;
 * otherwise the timestamp of this run is used (printed in usernames, so it can
 * be traced back).
 */
export const RUN_ID = process.env.TEST_RUN_ID?.trim() || String(Date.now());

/**
 * Builds a unique, readable username for registration tests.
 * Example: uniqueUsername('reg') -> 'pwtest_reg_1729000000000'
 *
 * TODO: confirm allowed username length/characters in register.php / api/auth.php.
 */
export function uniqueUsername(label: string): string {
  return `${TEST_RECORD_PREFIX}_${label}_${RUN_ID}`;
}

/**
 * Builds a unique email. Uses the reserved `example.test` domain so no
 * real mailbox can ever receive anything.
 */
export function uniqueEmail(label: string): string {
  return `${TEST_RECORD_PREFIX}.${label}.${RUN_ID}@example.test`;
}
