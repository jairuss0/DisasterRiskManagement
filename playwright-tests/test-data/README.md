# test-data/

Test data lives here, separate from the PHP application.

| File | Purpose |
|------|---------|
| `users.ts` | Reads role credentials from `.env`; builds unique usernames/emails for registration tests. |
| `incidents.ts` | Marker text for test-created incidents. Real field data will be added after `report-incident.php` is reviewed. |

## Rules

- **No real credentials or personal data.** Credentials come from `.env` only.
- Every record a test creates starts with the `pwtest` prefix (usernames,
  emails, incident descriptions). Cleanup code may only touch records with
  this prefix that were created by the current test.
- Emails use the reserved `example.test` domain so nothing is ever delivered.
- Unique values use `TEST_RUN_ID` (from `.env`) or the run's timestamp, so a
  failing run can be reproduced by setting the same `TEST_RUN_ID`.

## Test accounts you need to create manually

Create these in a **local/test** database (not production). Tests needing a
role are skipped automatically when its credentials are missing.

| Role | .env variables | Used for |
|------|----------------|----------|
| Resident | `TEST_RESIDENT_USERNAME`, `TEST_RESIDENT_PASSWORD` | login, incident reporting, access-restriction tests |
| DRRMO | `TEST_DRRMO_USERNAME`, `TEST_DRRMO_PASSWORD` | moderation, dashboard, hotspots, forecast |
| Admin | `TEST_ADMIN_USERNAME`, `TEST_ADMIN_PASSWORD` | user management, audit log, admin-only checks |

Use accounts dedicated to testing. Invalid-login tests use **non-existent**
usernames so they cannot lock these accounts.
