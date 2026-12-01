/**
 * Module 5: Data Management ("Data & Layers")
 * Source files: admin/data-management.php, api/layers.php (?action=list|upload|toggle|update|delete)
 *
 * From the source:
 *   - Admin only (page and every write action). DRRMO/resident get 403.
 *   - Upload accepts .geojson/.json/.csv; shapefiles and other formats are refused (422).
 *   - CSV becomes a table; rows with lat/lng columns are also mapped.
 *   - Delete asks for confirmation (window.confirm). Visibility toggles immediately.
 *   - The page has NO search or filter controls.
 */
import { type Page } from '@playwright/test';
import { test, expect } from '../../fixtures/test-fixtures';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { API, expectJson } from '../../helpers/api.helper';
import { loginAs } from '../../helpers/auth.helper';
import { DataManagementPage, type UploadFile } from '../../pages/DataManagementPage';
import { RUN_ID, TEST_RECORD_PREFIX } from '../../test-data/users';

type Layer = { id: number; name: string; description: string | null; is_visible: number | string; row_count: number; mapped_count: number };

const geojsonFile = (name = 'zone.geojson'): UploadFile => ({
  name,
  mimeType: 'application/geo+json',
  buffer: Buffer.from(JSON.stringify({
    type: 'FeatureCollection',
    features: [{
      type: 'Feature',
      properties: { name: 'PW test zone' },
      geometry: { type: 'Polygon', coordinates: [[[121.04, 14.755], [121.057, 14.755], [121.057, 14.768], [121.04, 14.768], [121.04, 14.755]]] },
    }],
  })),
});

const csvFile = (content: string, name = 'data.csv'): UploadFile => ({ name, mimeType: 'text/csv', buffer: Buffer.from(content) });

/** Unique layer name per test, easy to clean up. */
const layerName = (label: string) => `${TEST_RECORD_PREFIX} layer ${label} ${RUN_ID}-${Date.now()}`;

async function allLayers(page: Page): Promise<Layer[]> {
  return ((await expectJson(await page.request.get(`${API.layers}?action=list&all=1`))) as { layers: Layer[] }).layers;
}

async function findLayer(page: Page, name: string): Promise<Layer | undefined> {
  return (await allLayers(page)).find((l) => l.name === name);
}

test.describe('Data management', () => {
  test('admin can open the data management page', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const dm = new DataManagementPage(page);
    await dm.goto();
    await expectNoPhpErrors(page);

    await expect(page.getByRole('heading', { name: 'Data & Layers', level: 1 })).toBeVisible();
    await expect(dm.uploadForm).toBeVisible();
    await expect(page.getByRole('button', { name: 'Choose file' })).toBeVisible();
    await expect(dm.layerType.locator('option')).toHaveText([
      'Hazard Zone', 'Barangay Boundary', 'Evacuation Route', 'Baseline Dataset', 'Other',
    ]);
    await expect(dm.layersBody).not.toContainText('Loading…');
  });

  test('unauthorized roles cannot open the data management page', async ({ page, credentialsFor }) => {
    for (const role of ['resident', 'drrmo'] as const) {
      await page.context().clearCookies();
      await loginAs(page, role, credentialsFor(role));
      const res = await page.goto(DataManagementPage.path);
      expect(res!.status(), role).toBe(403);
      await expect(page.getByRole('heading', { name: 'Not Authorized' })).toBeVisible();
    }
    await page.context().clearCookies();
    await page.goto(DataManagementPage.path);
    await expect(page).toHaveURL(/login\.php/);
  });

  test('non-admins cannot upload, toggle, rename or delete layers through the API', async ({ page, credentialsFor }) => {
    await loginAs(page, 'drrmo', credentialsFor('drrmo'));
    const attempts = {
      upload: () => page.request.post(`${API.layers}?action=upload`, { multipart: { name: 'x', dataset: geojsonFile() } }),
      toggle: () => page.request.post(`${API.layers}?action=toggle`, { data: { id: 1, visible: false } }),
      update: () => page.request.post(`${API.layers}?action=update`, { data: { id: 1, name: 'hacked' } }),
      delete: () => page.request.post(`${API.layers}?action=delete`, { data: { id: 1 } }),
    };
    for (const [name, call] of Object.entries(attempts)) {
      const res = await call();
      expect(res.status(), `DRRMO ${name}`).toBe(403);
      expect(((await expectJson(res)) as { error: string }).error).toBe('Not authorized');
    }
  });

  test('layers table lists every layer, including hidden ones', async ({ page, credentialsFor }) => {
    // The page has no search/filter controls; this checks the table matches the data.
    await loginAs(page, 'admin', credentialsFor('admin'));
    const layers = await allLayers(page);
    const dm = new DataManagementPage(page);
    await dm.goto();

    if (layers.length === 0) {
      await expect(dm.layersBody).toHaveText('No layers yet.');
      return;
    }
    await expect(dm.layersBody.locator('tr')).toHaveCount(layers.length);
    for (const l of layers) {
      const row = dm.layerRow(l.name);
      await expect(row).toBeVisible();
      if (Number(l.is_visible) === 1) await expect(dm.visibilitySwitch(l.name)).toBeChecked();
      else await expect(dm.visibilitySwitch(l.name)).not.toBeChecked();
    }
  });

  test('invalid data is rejected with validation messages', async ({ page, credentialsFor }) => {
    // Every case is refused BEFORE anything is saved.
    await loginAs(page, 'admin', credentialsFor('admin'));
    const dm = new DataManagementPage(page);
    await dm.goto();

    // UI: empty form is blocked by the browser (required file and name); no request sent.
    let uploadCalled = false;
    page.on('request', (req) => { if (req.url().includes('action=upload')) uploadCalled = true; });
    await dm.uploadButton.click();
    expect(await dm.layerName.evaluate((el: HTMLInputElement) => el.validity.valueMissing)).toBe(true);
    expect(uploadCalled, 'empty form must not be uploaded').toBe(false);

    // API: each bad upload gets 422 with a clear message.
    const cases: { name: string; fields: Record<string, string | UploadFile>; error: string }[] = [
      { name: 'missing name', fields: { name: '', dataset: geojsonFile() }, error: 'Layer name and a dataset file are required.' },
      { name: 'missing file', fields: { name: 'x' }, error: 'Layer name and a dataset file are required.' },
      { name: 'broken GeoJSON', fields: { name: 'x', dataset: { name: 'bad.geojson', mimeType: 'application/json', buffer: Buffer.from('{not json') } }, error: 'File is not valid GeoJSON.' },
      { name: 'JSON without "type"', fields: { name: 'x', dataset: { name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"foo":1}') } }, error: 'File is not valid GeoJSON.' },
      { name: 'unsupported format', fields: { name: 'x', dataset: { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') } }, error: 'Unsupported format. Use .geojson, .json, or .csv.' },
      { name: 'shapefile', fields: { name: 'x', dataset: { name: 'shape.zip', mimeType: 'application/zip', buffer: Buffer.from('PK') } }, error: 'Shapefile upload requires a conversion step not included in this build. Please convert to GeoJSON or CSV first.' },
      { name: 'CSV with header only', fields: { name: 'x', dataset: csvFile('lat,lng,name\n') }, error: 'CSV has a header row but no data rows.' },
    ];
    const before = (await allLayers(page)).length;
    for (const c of cases) {
      const res = await page.request.post(`${API.layers}?action=upload`, { multipart: c.fields });
      expect(res.status(), c.name).toBe(422);
      expect(((await expectJson(res)) as { error: string }).error, c.name).toBe(c.error);
    }
    expect((await allLayers(page)).length, 'no layer may be created by invalid uploads').toBe(before);

    // Rename with an empty name is refused too.
    const update = await page.request.post(`${API.layers}?action=update`, { data: { id: 1, name: '' } });
    expect(update.status()).toBe(422);
  });

  test('server errors are shown as a readable message', async ({ page, credentialsFor }) => {
    await loginAs(page, 'admin', credentialsFor('admin'));
    const dm = new DataManagementPage(page);
    await dm.goto();

    await dm.upload({ file: { name: 'broken.geojson', mimeType: 'application/json', buffer: Buffer.from('{oops') }, name: layerName('broken') });

    await expect(dm.uploadMessage).toBeVisible();
    await expect(dm.uploadMessage).toHaveClass(/alert-danger/);
    await expect(dm.uploadMessage).toHaveText('File is not valid GeoJSON.');
    // Plain text, not raw JSON or a PHP error.
    await expect(dm.uploadMessage).not.toContainText('{');
    await expectNoPhpErrors(page);
  });

  test('create, update and delete work on a test GeoJSON layer', async ({ page, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    await loginAs(page, 'admin', credentialsFor('admin'));
    const dm = new DataManagementPage(page);
    const name = layerName('crud');
    await dm.goto();

    // CREATE through the UI.
    await dm.fileInput.setInputFiles(geojsonFile());
    await expect(dm.chosenFileName).toHaveText('Selected: zone.geojson');
    await dm.layerName.fill(name);
    await dm.layerType.selectOption('evacuation_route');
    await dm.description.fill('Created by Playwright');
    await dm.uploadButton.click();

    await expect(dm.uploadMessage).toHaveClass(/alert-success/);
    await expect(dm.uploadMessage).toHaveText(`Layer '${name}' imported and available for overlay.`);
    await expect(dm.layerName).toHaveValue(''); // form resets
    const row = dm.layerRow(name);
    await expect(row).toBeVisible();
    await expect(row).toContainText('evacuation_route');
    await expect(row).toContainText('Created by Playwright');
    await expect(dm.visibilitySwitch(name)).toBeChecked();
    const layer = (await findLayer(page, name))!;
    expect(layer).toBeTruthy();

    // UPDATE visibility through the UI: hidden layers disappear for map users.
    const toggled = page.waitForResponse((r) => r.url().includes('action=toggle'));
    await dm.visibilitySwitch(name).uncheck();
    expect((await toggled).ok()).toBe(true);
    expect(Number((await findLayer(page, name))!.is_visible)).toBe(0);
    const publicLayers = ((await expectJson(await page.request.get(`${API.layers}?action=list`))) as { layers: Layer[] }).layers;
    expect(publicLayers.map((l) => l.name)).not.toContain(name);
    await page.reload();
    await expect(dm.visibilitySwitch(name)).not.toBeChecked();

    // UPDATE name/description (API only: the page has no rename form).
    const renamed = `${name} renamed`;
    const upd = await page.request.post(`${API.layers}?action=update`, {
      data: { id: layer.id, name: renamed, description: 'Renamed by Playwright' },
    });
    expect(upd.ok()).toBe(true);
    await page.reload();
    await expect(dm.layerRow(renamed)).toContainText('Renamed by Playwright');

    // DELETE through the UI, accepting the confirmation.
    page.once('dialog', (d) => d.accept());
    await dm.deleteButton(renamed).click();
    await expect(dm.layerRow(renamed)).toHaveCount(0);
    expect(await findLayer(page, renamed)).toBeUndefined();
  });

  test('CSV upload is loaded as a table and mapped where it has coordinates', async ({ page, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    await loginAs(page, 'admin', credentialsFor('admin'));
    const dm = new DataManagementPage(page);
    const name = layerName('csv');
    await dm.goto();

    // 3 rows, 2 with valid coordinates, 1 without.
    const csv = 'Latitude,Longitude,site\n14.76,121.05,Evac Center A\n14.75,121.04,Evac Center B\n,,No coords\n';
    await dm.upload({ file: csvFile(csv, 'sites.csv'), name, type: 'baseline_dataset' });

    await expect(dm.uploadMessage).toHaveText(
      `Layer '${name}' imported: 3 row(s) loaded as a table. 2 of them have coordinates and are also plotted on the map.`,
    );
    const row = dm.layerRow(name);
    await expect(row).toContainText('3 row(s)');
    await expect(row).toContainText('2 mapped');

    // View shows the table with one row per CSV line.
    await row.getByRole('button', { name: 'View' }).click();
    await expect(dm.dataModal).toBeVisible();
    await expect(page.locator('#layerDataModalTitle')).toContainText(name);
    await expect(dm.dataModal.locator('tbody tr')).toHaveCount(3);
    await expect(dm.dataModal).toContainText('Evac Center A');
    await expect(dm.dataModal.locator('.badge', { hasText: 'mapped' })).toHaveCount(2);
    await dm.dataModal.locator('.btn-close').click();

    // Clean up.
    const layer = (await findLayer(page, name))!;
    expect((await page.request.post(`${API.layers}?action=delete`, { data: { id: layer.id } })).ok()).toBe(true);
  });

  test('destructive actions ask for confirmation', async ({ page, credentialsFor, requireDataChanges }) => {
    requireDataChanges();
    await loginAs(page, 'admin', credentialsFor('admin'));
    const dm = new DataManagementPage(page);
    const name = layerName('confirm');
    await dm.goto();
    await dm.upload({ file: geojsonFile(), name });
    await expect(dm.layerRow(name)).toBeVisible();

    // Cancelling the confirmation keeps the layer.
    let message = '';
    page.once('dialog', async (d) => { message = d.message(); await d.dismiss(); });
    let deleteCalled = false;
    page.on('request', (req) => { if (req.url().includes('action=delete')) deleteCalled = true; });
    await dm.deleteButton(name).click();

    await expect.poll(() => message).toBe(`Delete layer "${name}"? This cannot be undone.`);
    expect(deleteCalled, 'cancelled delete must not call the API').toBe(false);
    await expect(dm.layerRow(name)).toBeVisible();
    expect(await findLayer(page, name)).toBeTruthy();

    // Clean up (accepting this time).
    page.once('dialog', (d) => d.accept());
    await dm.deleteButton(name).click();
    await expect(dm.layerRow(name)).toHaveCount(0);
  });
});
