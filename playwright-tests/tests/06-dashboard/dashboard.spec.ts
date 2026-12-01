/**
 * Module 6: Dashboard (Statistical Dashboard)
 * Source files: dashboard.php, assets/js/dashboard.js, api/dashboard.php, api/reports.php
 *
 * From the source:
 *   - DRRMO and admin only (page and API). Residents get 403, guests go to login.
 *   - 4 KPI cards + 4 Chart.js charts, all built from one api/dashboard.php call.
 *   - The dashboard itself has NO filters. The only date range is the
 *     "Export CSV" form, which calls api/reports.php?from=&to=.
 *   - If the API fails, the cards area shows "Failed to load dashboard data."
 */
import { test, expect } from '../../fixtures/test-fixtures';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { expectJson } from '../../helpers/api.helper';
import { loginAs } from '../../helpers/auth.helper';
import { DashboardPage } from '../../pages/DashboardPage';

type Row = { total: number | string };
type DashboardData = {
  ok: boolean;
  by_type: (Row & { hazard_type: string })[];
  by_barangay: (Row & { barangay: string })[];
  by_severity: (Row & { severity: string })[];
  trend: (Row & { month: string })[];
  moderation: (Row & { status: string })[];
  overview: Record<string, unknown>;
};

const DASHBOARD_API = 'api/dashboard.php';
const REPORTS_API = 'api/reports.php';

const EMPTY_DASHBOARD: DashboardData = {
  ok: true, by_type: [], by_barangay: [], by_severity: [], trend: [], moderation: [], overview: {},
};

const sum = (rows: Row[]) => rows.reduce((s, r) => s + Number(r.total), 0);

test.describe('Dashboard', () => {
  test('guest cannot open the dashboard', async ({ page, request }) => {
    await page.goto(DashboardPage.path);
    await expect(page).toHaveURL(/login\.php/);

    const api = await request.get(DASHBOARD_API);
    expect(api.status()).toBe(401);
  });

  test('resident cannot open the dashboard', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    const res = await page.goto(DashboardPage.path);
    expect(res!.status()).toBe(403);
    await expect(page.getByRole('heading', { name: 'Not Authorized' })).toBeVisible();
    expect((await page.request.get(DASHBOARD_API)).status()).toBe(403);
    expect((await page.request.get(REPORTS_API)).status()).toBe(403);
  });

  for (const role of ['drrmo', 'admin'] as const) {
    test(`${role} can open the dashboard`, async ({ page, credentialsFor }) => {
      await loginAs(page, role, credentialsFor(role));
      const dashboard = new DashboardPage(page);
      await dashboard.goto();
      await expectNoPhpErrors(page);

      await expect(page).toHaveTitle(/Statistical Dashboard/);
      for (const title of ['Incidents by Hazard Type', 'Incidents by Barangay', 'Incidents by Severity', 'Monthly Trend (last 12 months)']) {
        await expect(page.getByText(title)).toBeVisible();
      }
      await expect(dashboard.statCards.locator('.kpi-card')).toHaveCount(4);
      await expect(dashboard.hotspotLink).toBeVisible();
    });
  }

  test('dashboard data loads from api/dashboard.php without errors', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));

    const dashboard = new DashboardPage(page);
    const apiResponse = page.waitForResponse((r) => r.url().includes(DASHBOARD_API));
    await dashboard.goto();
    const res = await apiResponse;

    expect(res.status()).toBe(200);
    const data = (await res.json()) as DashboardData;
    expect(data.ok).toBe(true);
    for (const key of ['by_type', 'by_barangay', 'by_severity', 'trend', 'moderation'] as const) {
      expect(Array.isArray(data[key]), key).toBe(true);
    }
    await expect(dashboard.statCards.locator('.kpi-card')).toHaveCount(4);
    await expect(dashboard.statCards).not.toContainText('Failed to load');
    expect(errors, 'JavaScript errors on the dashboard').toEqual([]);
  });

  test('summary cards display statistics that match the data', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const data = (await expectJson(await page.request.get(DASHBOARD_API))) as DashboardData;
    const byStatus = Object.fromEntries(data.moderation.map((m) => [m.status, Number(m.total)]));

    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.kpiValue('Approved Incidents')).toHaveText(String(sum(data.by_type)));
    await expect(dashboard.kpiValue('Pending Review')).toHaveText(String(byStatus.pending ?? 0));
    await expect(dashboard.kpiValue('Declined')).toHaveText(String(byStatus.declined ?? 0));
    await expect(dashboard.kpiValue('Barangays Affected')).toHaveText(String(data.by_barangay.length));

    // Approved total is consistent across the API's own breakdowns.
    expect(sum(data.by_type)).toBe(byStatus.approved ?? 0);
    expect(sum(data.by_severity)).toBe(sum(data.by_type));
    expect(sum(data.by_barangay)).toBe(sum(data.by_type));
  });

  test('charts are drawn from the API data', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const data = (await expectJson(await page.request.get(DASHBOARD_API))) as DashboardData;
    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await expect(dashboard.statCards.locator('.kpi-card')).toHaveCount(4);

    const expected = {
      chartByType: { labels: data.by_type.map((r) => r.hazard_type), data: data.by_type.map((r) => Number(r.total)) },
      chartByBarangay: { labels: data.by_barangay.map((r) => r.barangay), data: data.by_barangay.map((r) => Number(r.total)) },
      chartBySeverity: { labels: data.by_severity.map((r) => r.severity), data: data.by_severity.map((r) => Number(r.total)) },
      chartTrend: { labels: data.trend.map((r) => r.month), data: data.trend.map((r) => Number(r.total)) },
    } as const;
    for (const [id, want] of Object.entries(expected)) {
      await expect.poll(() => dashboard.chartData(id as keyof typeof expected), { message: id }).toEqual(want);
    }
  });

  test('export date range filters the exported data', async ({ page, credentialsFor }) => {
    // The dashboard has no on-page filters; the date range belongs to Export CSV.
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const rowsFor = async (query: string) =>
      ((await expectJson(await page.request.get(`${REPORTS_API}?format=json${query}`))) as { count: number }).count;

    const all = await rowsFor('');
    expect(all).toBeGreaterThan(0); // the approved seed incident exists
    expect(await rowsFor('&from=2000-01-01&to=2000-01-31')).toBe(0); // long before any data
    expect(await rowsFor('&from=2999-01-01')).toBe(0); // in the future
    const today = new Date().toISOString().slice(0, 10);
    expect(await rowsFor(`&from=2000-01-01&to=${today}`)).toBeLessThanOrEqual(all);

    // UI: an empty range opens a tab with a clear "no data" message instead of an empty file.
    const dashboard = new DashboardPage(page);
    await dashboard.goto();
    await dashboard.exportFrom.fill('2000-01-01');
    await dashboard.exportTo.fill('2000-01-31');
    const [popup] = await Promise.all([page.waitForEvent('popup'), dashboard.exportButton.click()]);
    await expect(popup.locator('body')).toHaveText('No data matches the selected parameters. No file was generated.');
    await popup.close();
  });

  test('export without a date range downloads a CSV file', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const res = await page.request.get(REPORTS_API);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('text/csv');
    expect(res.headers()['content-disposition']).toMatch(/attachment; filename="incident_report_\d{8}_\d{6}\.csv"/);
    const header = (await res.text()).split('\n')[0].trim();
    expect(header).toBe('ID,"Hazard Type",Severity,Description,Latitude,Longitude,Barangay,Reporter,"Reported At"');
  });

  test('empty-data state is shown when there is no data', async ({ page, credentialsFor }) => {
    // Simulated: the real database has data, so the API answer is replaced.
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    await page.route(`**/${DASHBOARD_API}`, (route) => route.fulfill({ json: EMPTY_DASHBOARD }));

    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    for (const label of ['Approved Incidents', 'Pending Review', 'Declined', 'Barangays Affected']) {
      await expect(dashboard.kpiValue(label), label).toHaveText('0');
    }
    for (const id of ['chartByType', 'chartByBarangay', 'chartBySeverity', 'chartTrend'] as const) {
      await expect.poll(() => dashboard.chartData(id), { message: id }).toEqual({ labels: [], data: [] });
    }
    expect(errors, 'empty data must not cause JavaScript errors').toEqual([]);
  });

  test('a failing dashboard API shows a readable error', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    await page.route(`**/${DASHBOARD_API}`, (route) => route.fulfill({ status: 500, json: { error: 'Server error' } }));

    const dashboard = new DashboardPage(page);
    await dashboard.goto();

    await expect(dashboard.statCards.locator('.alert-danger')).toHaveText('Failed to load dashboard data.');
    expect(await dashboard.chartData('chartByType')).toBeNull();
  });
});
