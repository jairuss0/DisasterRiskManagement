/**
 * Module 3: Incident Reporting
 * Source files: report-incident.php, assets/js/report.js, api/incidents.php, profile.php
 *
 * Rules (from the source):
 *   - client:  description is `required` (native validation), then report.js
 *              requires a pinned location and a hazard type.
 *   - server:  hazard type must be in HAZARD_TYPES, location must be inside
 *              South Caloocan, photo must be JPG/PNG/WEBP <= 5MB.
 *   - Resident/DRRMO reports start as 'pending'; admin reports auto-approve.
 */
import { test, expect } from '../../fixtures/test-fixtures';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { API, expectJson } from '../../helpers/api.helper';
import { loginAs } from '../../helpers/auth.helper';
import { ReportIncidentPage } from '../../pages/ReportIncidentPage';
import { RUN_ID, TEST_RECORD_PREFIX } from '../../test-data/users';

type MyReports = { incidents: { id: number; hazard_type: string; severity: string; description: string; status: string }[] };

/** Valid fields for a direct API submission (inside South Caloocan). */
const VALID_API_REPORT = {
  hazard_type: 'Flooding',
  severity: 'low',
  description: `${TEST_RECORD_PREFIX} API validation probe`,
  latitude: '14.7617571',
  longitude: '121.0486638',
};

test.describe('Incident reporting', () => {
  test('incident report form is displayed to a logged-in resident', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    const reportPage = new ReportIncidentPage(page);
    await reportPage.goto();
    await expectNoPhpErrors(page);

    await expect(page.getByRole('heading', { name: 'Report an Incident' })).toBeVisible();
    await expect(reportPage.pinMap).toHaveClass(/leaflet-container/);
    await expect(reportPage.pinStatus).toHaveText('No location pinned yet — click the map.');
    await expect(reportPage.hazardButton('Flooding')).toBeVisible();
    await expect(reportPage.hazardMore.locator('option[value="Landslide"]')).toHaveCount(1);
    await expect(reportPage.severity).toHaveValue('low');
    // Barangay list is loaded from api/barangays.php.
    await expect(reportPage.barangay.locator('option', { hasText: 'Barangay 174' })).toHaveCount(1);
    await expect(reportPage.description).toBeVisible();
    await expect(reportPage.photo).toBeVisible();
    await expect(reportPage.submitButton).toBeVisible();
    // Residents are told their report goes to review first.
    await expect(page.getByText('reviewed by an Administrator')).toBeVisible();
  });

  test('required fields show validation messages when empty', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    const reportPage = new ReportIncidentPage(page);
    await reportPage.goto();

    let apiCalled = false;
    page.on('request', (req) => {
      if (req.url().includes('action=submit')) apiCalled = true;
    });

    // 1. Empty form: the browser blocks it on the required description.
    await reportPage.submitButton.click();
    expect(await reportPage.description.evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing)).toBe(true);

    // 2. Description filled, no pin: report.js asks for a location.
    await reportPage.description.fill('Something happened');
    await reportPage.submitButton.click();
    await expect(reportPage.errorMessage).toHaveText('Please pin a location on the map first.');

    // 3. Pinned, no hazard type: report.js asks for a hazard type.
    await reportPage.pinLocation();
    await expect(reportPage.pinStatus).toContainText('Pinned at');
    await reportPage.submitButton.click();
    await expect(reportPage.errorMessage).toHaveText('Please choose a hazard type.');

    expect(apiCalled, 'Incomplete reports must be stopped before reaching the server').toBe(false);
  });

  test('invalid inputs are rejected with clear messages', async ({ page, credentialsFor }) => {
    // All of these are refused with 422 BEFORE anything is saved.
    await loginAs(page, 'resident', credentialsFor('resident'));
    const submit = (fields: Record<string, string>, photo?: { name: string; mimeType: string; buffer: Buffer }) =>
      page.request.post(`${API.incidents}?action=submit`, {
        multipart: photo ? { ...fields, photo } : fields,
      });

    const cases: { name: string; fields: Record<string, string>; photo?: Parameters<typeof submit>[1]; error: string }[] = [
      { name: 'missing hazard type', fields: { ...VALID_API_REPORT, hazard_type: '' }, error: 'Please choose a valid hazard type.' },
      { name: 'unknown hazard type', fields: { ...VALID_API_REPORT, hazard_type: 'Alien Invasion' }, error: 'Please choose a valid hazard type.' },
      { name: 'missing location', fields: { ...VALID_API_REPORT, latitude: '', longitude: '' }, error: 'A map location is required.' },
      {
        name: 'location outside South Caloocan',
        fields: { ...VALID_API_REPORT, latitude: '10.3157', longitude: '123.8854' },
        error: 'The pinned location is outside South Caloocan and cannot be submitted.',
      },
      {
        name: 'photo that is not an image',
        fields: VALID_API_REPORT,
        photo: { name: 'fake.jpg', mimeType: 'image/jpeg', buffer: Buffer.from('this is plain text, not a JPEG') },
        error: 'Only JPG, PNG, or WEBP photos are allowed.',
      },
    ];

    for (const c of cases) {
      const res = await submit(c.fields, c.photo);
      expect(res.status(), c.name).toBe(422);
      expect(((await expectJson(res)) as { error: string }).error, c.name).toBe(c.error);
    }

    // The same server message reaches the user in the UI (outside-area pin).
    const reportPage = new ReportIncidentPage(page);
    await reportPage.goto();
    await reportPage.selectHazard('Fire');
    await reportPage.description.fill('Outside the area');
    await page.evaluate(() => {
      // Simulate a pin outside the area (the map itself can be panned anywhere).
      (document.getElementById('latitude') as HTMLInputElement).value = '10.3157000';
      (document.getElementById('longitude') as HTMLInputElement).value = '123.8854000';
    });
    await reportPage.submitButton.click();
    await expect(reportPage.errorMessage).toHaveText('The pinned location is outside South Caloocan and cannot be submitted.');
  });

  test('valid incident is submitted successfully', async ({ page, credentialsFor, requireDataChanges }) => {
    requireDataChanges(); // creates a pending report: test database only
    await loginAs(page, 'resident', credentialsFor('resident'));
    const reportPage = new ReportIncidentPage(page);
    await reportPage.goto();

    await reportPage.fillValidReport({
      hazard: 'Fire',
      severity: 'high',
      barangay: 'Barangay 174',
      description: `${TEST_RECORD_PREFIX} UI submit ${RUN_ID}`,
    });
    await expect(reportPage.hazardTypeInput).toHaveValue('Fire');
    await reportPage.submitButton.click();

    await expect(reportPage.successMessage).toHaveText('Report submitted and is now pending Administrator review.');
    await expect(reportPage.errorMessage).toBeHidden();
    // The form resets for the next report.
    await expect(reportPage.description).toHaveValue('');
    await expect(reportPage.pinStatus).toHaveText('No location pinned yet — click the map.');
  });

  test('submitted data is stored and shown correctly', async ({ page, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    await loginAs(page, 'resident', credentialsFor('resident'));
    const reportPage = new ReportIncidentPage(page);
    const description = `${TEST_RECORD_PREFIX} stored check ${RUN_ID}-${Date.now()}`;

    await reportPage.goto();
    await reportPage.fillValidReport({ hazard: 'Landslide', severity: 'critical', barangay: 'Barangay 174', description });
    await reportPage.submitButton.click();
    await expect(reportPage.successMessage).toBeVisible();

    // Stored: the resident's own report list returns exactly what was entered.
    const mine = (await expectJson(await page.request.get(`${API.incidents}?action=mine`))) as MyReports;
    const saved = mine.incidents.find((r) => r.description === description);
    expect(saved, 'New report not found in action=mine').toBeTruthy();
    expect(saved).toMatchObject({ hazard_type: 'Landslide', severity: 'critical', status: 'pending' });

    // Shown: the "My Reports" table on profile.php lists it.
    await page.goto('profile.php');
    const row = page.locator('#myReportsTable tbody tr', { hasText: 'Landslide' }).first();
    await expect(row).toBeVisible();
    await expect(row).toContainText('critical', { ignoreCase: true });
    await expect(row).toContainText('Pending Review');
  });

  test('duplicate submission is prevented (form resets after submit)', async ({ page, credentialsFor, requireDataChanges }) => {
    // The server has no duplicate check; the UI prevents re-sending the same
    // report by clearing the form and pin after a successful submit.
    requireDataChanges();
    await loginAs(page, 'resident', credentialsFor('resident'));
    const reportPage = new ReportIncidentPage(page);
    const description = `${TEST_RECORD_PREFIX} dup check ${RUN_ID}-${Date.now()}`;

    await reportPage.goto();
    await reportPage.fillValidReport({ hazard: 'Accident', severity: 'moderate', barangay: 'Barangay 174', description });
    await reportPage.submitButton.click();
    await expect(reportPage.successMessage).toBeVisible();

    // Clicking Submit again does not send the report a second time: the form
    // was cleared, so the browser blocks it on the now-empty description.
    let resubmitted = false;
    page.on('request', (req) => {
      if (req.url().includes('action=submit')) resubmitted = true;
    });
    await reportPage.submitButton.click();
    expect(await reportPage.description.evaluate((el: HTMLTextAreaElement) => el.validity.valueMissing)).toBe(true);
    expect(resubmitted, 'Second click must not send the report again').toBe(false);

    const mine = (await expectJson(await page.request.get(`${API.incidents}?action=mine`))) as MyReports;
    expect(mine.incidents.filter((r) => r.description === description)).toHaveLength(1);
  });

  test('new report has the expected initial status (pending for residents)', async ({ page, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    await loginAs(page, 'resident', credentialsFor('resident'));
    const description = `${TEST_RECORD_PREFIX} status check ${RUN_ID}-${Date.now()}`;

    const res = await page.request.post(`${API.incidents}?action=submit`, {
      multipart: { ...VALID_API_REPORT, description },
    });
    const body = (await expectJson(res)) as { ok: boolean; status: string; message: string };
    expect(res.status()).toBe(200);
    expect(body).toMatchObject({ ok: true, status: 'pending' });

    // Pending reports are NOT on the public map yet.
    const publicList = (await expectJson(await page.request.get(`${API.incidents}?action=list`))) as {
      incidents: { description: string }[];
    };
    expect(publicList.incidents.map((i) => i.description)).not.toContain(description);
  });

  test("another user cannot view or edit a resident's report", async ({ page, credentialsFor }) => {
    // Find one of the resident's own reports.
    await loginAs(page, 'resident', credentialsFor('resident'));
    const residentReports = (await expectJson(await page.request.get(`${API.incidents}?action=mine`))) as MyReports;
    test.skip(residentReports.incidents.length === 0, 'The resident test account has no reports yet.');
    const report = residentReports.incidents[0];

    // Residents cannot use the admin detail/edit endpoints, even for their own report.
    for (const [method, url] of [
      ['GET', `${API.incidents}?action=detail&id=${report.id}`],
      ['GET', `${API.incidents}?action=all`],
      ['GET', `${API.incidents}?action=pending`],
    ] as const) {
      expect((await page.request.fetch(url, { method })).status(), `resident ${url}`).toBe(403);
    }
    const moderate = await page.request.post(`${API.incidents}?action=moderate`, {
      data: { id: report.id, decision: 'approve' },
    });
    expect(moderate.status(), 'resident cannot approve/edit a report').toBe(403);

    // A different (non-admin) user: the report is not in their list, and the
    // detail/moderate endpoints are refused.
    await page.context().clearCookies();
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const otherReports = (await expectJson(await page.request.get(`${API.incidents}?action=mine`))) as MyReports;
    expect(otherReports.incidents.map((r) => r.id)).not.toContain(report.id);
    expect((await page.request.get(`${API.incidents}?action=detail&id=${report.id}`)).status()).toBe(403);
    const otherModerate = await page.request.post(`${API.incidents}?action=moderate`, {
      data: { id: report.id, decision: 'decline' },
    });
    expect(otherModerate.status()).toBe(403);
  });

  test('guest is asked to log in before reporting', async ({ page, request }) => {
    // Page: redirected to login.
    await page.goto(ReportIncidentPage.path);
    await expect(page).toHaveURL(/login\.php/);
    await expect(page.locator('#loginForm')).toBeVisible();

    // Public map: no reporting buttons for guests.
    await page.goto('index.php');
    await expect(page.locator('#reportModeBtn')).toHaveCount(0);
    await expect(page.locator('a[href$="/report-incident.php"]')).toHaveCount(0);

    // API: refused with 401, nothing saved.
    const res = await request.post(`${API.incidents}?action=submit`, { multipart: VALID_API_REPORT });
    expect(res.status()).toBe(401);
  });
});
