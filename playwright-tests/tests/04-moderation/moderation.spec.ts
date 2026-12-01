/**
 * Module 4: Moderation
 * Source files: admin/moderation.php, api/incidents.php (?action=pending|all|detail|moderate)
 *
 * From the source:
 *   - Moderation is ADMIN ONLY (require_role(['admin']) / api_require_role(['admin'])).
 *     DRRMO users get 403 like residents.
 *   - Approve / Decline act immediately: there is NO confirmation dialog.
 *   - Only 'pending' reports can be moderated; a second decision returns 404.
 */
import { type APIRequestContext } from '@playwright/test';
import { test, expect } from '../../fixtures/test-fixtures';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { API, expectJson } from '../../helpers/api.helper';
import { loginAs } from '../../helpers/auth.helper';
import { ModerationPage } from '../../pages/ModerationPage';
import { type Credentials, RUN_ID, TEST_RECORD_PREFIX } from '../../test-data/users';

type Report = { id: number; description: string; status: string; moderation_note: string | null };

/**
 * Submits a pending report as the resident, through a SEPARATE API session
 * (the `request` fixture), so the browser page can stay logged in as admin.
 */
async function createPendingReport(request: APIRequestContext, resident: Credentials, label: string): Promise<Report> {
  const login = await request.post(`${API.auth}?action=login`, {
    data: { identifier: resident.username, password: resident.password },
  });
  expect(login.ok(), 'resident API login').toBeTruthy();

  const description = `${TEST_RECORD_PREFIX} moderation ${label} ${RUN_ID}-${Date.now()}`;
  const submit = await request.post(`${API.incidents}?action=submit`, {
    multipart: {
      hazard_type: 'Flooding',
      severity: 'moderate',
      description,
      latitude: '14.7617571',
      longitude: '121.0486638',
      barangay_id: '174',
    },
  });
  expect(((await expectJson(submit)) as { status: string }).status).toBe('pending');

  const mine = (await expectJson(await request.get(`${API.incidents}?action=mine`))) as { incidents: Report[] };
  const report = mine.incidents.find((r) => r.description === description);
  expect(report, 'created report not found').toBeTruthy();
  return report!;
}

/** Reads the report back from the resident's own list (same API session). */
async function reportAsResident(request: APIRequestContext, id: number): Promise<Report> {
  const mine = (await expectJson(await request.get(`${API.incidents}?action=mine`))) as { incidents: Report[] };
  return mine.incidents.find((r) => r.id === id)!;
}

test.describe('Moderation', () => {
  test('admin can open the moderation page', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const moderation = new ModerationPage(page);
    await moderation.goto();
    await expectNoPhpErrors(page);

    await expect(page.getByRole('heading', { name: 'Alerts & Incidents', level: 1 })).toBeVisible();
    await expect(moderation.queueCount).toHaveText(/^\d+$/);
    await expect(moderation.allReportsBody).not.toContainText('Loading…');
    await expect(moderation.allReportsBody).not.toContainText('Failed to load.');
  });

  test('resident cannot open the moderation page', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    const res = await page.goto(ModerationPage.path);
    expect(res!.status()).toBe(403);
    await expect(page.getByRole('heading', { name: 'Not Authorized' })).toBeVisible();
  });

  test('DRRMO user cannot open the moderation page (admin only)', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const res = await page.goto(ModerationPage.path);
    expect(res!.status()).toBe(403);
    await expect(page.getByRole('heading', { name: 'Not Authorized' })).toBeVisible();
  });

  test('guest is sent to the login page', async ({ page }) => {
    await page.goto(ModerationPage.path);
    await expect(page).toHaveURL(/login\.php/);
  });

  test('pending reports are listed', async ({ page, request, credentialsFor, requireDataChanges }) => {
    requireDataChanges(); // creates a pending report
    const report = await createPendingReport(request, credentialsFor('resident'), 'listed');

    await loginAs(page, 'admin', credentialsFor('admin'));
    const pending = (await expectJson(await page.request.get(`${API.incidents}?action=pending`))) as { incidents: Report[] };

    const moderation = new ModerationPage(page);
    await moderation.goto();

    // Counter matches the API, and the new report has a full card.
    await expect(moderation.queueCount).toHaveText(String(pending.incidents.length));
    const card = moderation.queueCard(report.description);
    await expect(card).toBeVisible();
    await expect(card).toContainText('Flooding');
    await expect(card).toContainText('moderate', { ignoreCase: true });
    await expect(card).toContainText('Barangay 174');
    await expect(card.getByRole('button', { name: 'Approve' })).toBeVisible();
    await expect(card.getByRole('button', { name: 'Decline' })).toBeVisible();
    await expect(card.getByPlaceholder('Optional note')).toBeVisible();

    // Also in the "All Reports" table, marked Pending.
    await expect(moderation.reportRow(report.id)).toContainText('Pending');
  });

  test('approving a report updates its status and publishes it', async ({ page, request, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    const report = await createPendingReport(request, credentialsFor('resident'), 'approve');

    await loginAs(page, 'admin', credentialsFor('admin'));
    const moderation = new ModerationPage(page);
    await moderation.goto();

    // Approve has no confirmation dialog: fail if one ever appears unexpectedly.
    let dialogShown = false;
    page.on('dialog', async (d) => { dialogShown = true; await d.dismiss(); });

    const card = moderation.queueCard(report.description);
    await card.getByPlaceholder('Optional note').fill('Verified by Playwright');
    await card.getByRole('button', { name: 'Approve' }).click();

    await expect(card).toHaveCount(0); // leaves the queue
    await expect(moderation.reportRow(report.id)).toContainText('Approved');
    expect(dialogShown, 'an error alert was shown').toBe(false);

    // Stored: approved, with the note, and now on the public map feed.
    const stored = await reportAsResident(request, report.id);
    expect(stored).toMatchObject({ status: 'approved', moderation_note: 'Verified by Playwright' });
    const publicList = (await expectJson(await request.get(`${API.incidents}?action=list`))) as { incidents: { id: number }[] };
    expect(publicList.incidents.map((i) => i.id)).toContain(report.id);
  });

  test('declining a report updates its status and keeps it off the map', async ({ page, request, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    const report = await createPendingReport(request, credentialsFor('resident'), 'decline');

    await loginAs(page, 'admin', credentialsFor('admin'));
    const moderation = new ModerationPage(page);
    await moderation.goto();

    const card = moderation.queueCard(report.description);
    await card.getByPlaceholder('Optional note').fill('Duplicate report');
    await card.getByRole('button', { name: 'Decline' }).click();

    await expect(card).toHaveCount(0);
    await expect(moderation.reportRow(report.id)).toContainText('Declined');

    const stored = await reportAsResident(request, report.id);
    expect(stored).toMatchObject({ status: 'declined', moderation_note: 'Duplicate report' });
    const publicList = (await expectJson(await request.get(`${API.incidents}?action=list`))) as { incidents: { id: number }[] };
    expect(publicList.incidents.map((i) => i.id)).not.toContain(report.id);
  });

  test('a report cannot be moderated twice, and invalid decisions are refused', async ({
    page, request, credentialsFor, requireDataChanges,
  }) => {
    requireDataChanges();
    const report = await createPendingReport(request, credentialsFor('resident'), 'twice');
    await loginAs(page, 'admin', credentialsFor('admin'));
    const moderate = (data: object) => page.request.post(`${API.incidents}?action=moderate`, { data });

    // Invalid input: 422, report untouched.
    for (const data of [{ id: report.id, decision: 'maybe' }, { id: 0, decision: 'approve' }, { decision: 'approve' }]) {
      const res = await moderate(data);
      expect(res.status(), JSON.stringify(data)).toBe(422);
    }
    expect((await reportAsResident(request, report.id)).status).toBe('pending');

    // First decision wins; a second one is refused.
    expect((await moderate({ id: report.id, decision: 'decline' })).status()).toBe(200);
    const again = await moderate({ id: report.id, decision: 'approve' });
    expect(again.status()).toBe(404);
    expect(((await expectJson(again)) as { error: string }).error).toBe('Report not found or already moderated.');
    expect((await reportAsResident(request, report.id)).status).toBe('declined');
  });

  test('All Reports table can be filtered by status and text', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const moderation = new ModerationPage(page);
    await moderation.goto();

    for (const [label, badge] of [['Approved', 'Approved'], ['Declined', 'Declined'], ['Pending', 'Pending']] as const) {
      await moderation.statusFilter(label).click();
      await expect(moderation.statusFilter(label)).toHaveClass(/active/);
      await expect(moderation.allReportsBody).not.toContainText('Loading…');
      const rows = moderation.allReportsBody.locator('tr:has(td.small)');
      // Every listed row has the selected status.
      for (const row of await rows.all()) {
        await expect(row).toContainText(badge);
      }
    }

    await moderation.statusFilter('All').click();
    await moderation.alertSearch.fill('zzz-no-such-barangay');
    await expect(moderation.allReportsBody).toContainText('No reports match.');
  });

  test('report detail opens from the All Reports table', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const moderation = new ModerationPage(page);
    await moderation.goto();

    const firstRow = moderation.allReportsBody.locator('tr', { has: page.getByRole('button', { name: 'View' }) }).first();
    test.skip((await firstRow.count()) === 0, 'No reports in the database to open.');
    const hazard = (await firstRow.locator('td').nth(1).innerText()).trim();

    await firstRow.getByRole('button', { name: 'View' }).click();
    await expect(moderation.detailModal).toBeVisible();
    await expect(page.locator('#alertDetailTitle')).toContainText(hazard);
    await expect(moderation.detailModal).toContainText('Timeline');
    await expect(moderation.detailModal).toContainText('Report submitted');
  });

  test('resident cannot approve or reject by calling the moderation action directly', async ({
    page, request, credentialsFor, requireDataChanges,
  }) => {
    requireDataChanges();
    const report = await createPendingReport(request, credentialsFor('resident'), 'direct');

    // Resident (the reporter) tries to approve their own report.
    for (const decision of ['approve', 'decline']) {
      const res = await request.post(`${API.incidents}?action=moderate`, { data: { id: report.id, decision } });
      expect(res.status(), `resident ${decision}`).toBe(403);
    }
    // DRRMO is refused too.
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const drrmo = await page.request.post(`${API.incidents}?action=moderate`, { data: { id: report.id, decision: 'approve' } });
    expect(drrmo.status(), 'DRRMO approve').toBe(403);
    // Guest is refused (no session).
    await page.context().clearCookies();
    const guest = await page.request.post(`${API.incidents}?action=moderate`, { data: { id: report.id, decision: 'approve' } });
    expect(guest.status(), 'guest approve').toBe(401);

    expect((await reportAsResident(request, report.id)).status).toBe('pending');
  });
});
