/**
 * Module 2: Public Risk Map
 * Source files: index.php, assets/js/map.js, api/incidents.php, api/layers.php, api/search.php
 */
import { test, expect } from '../../fixtures/test-fixtures';
import { expectNoPhpErrors } from '../../helpers/page.helper';
import { API, expectJson } from '../../helpers/api.helper';
import { loginAs } from '../../helpers/auth.helper';
import { MapPage } from '../../pages/MapPage';

type IncidentList = { count: number; message?: string; incidents: unknown[] };
type LayerList = { layers: { id: number; name: string; mapped_count?: number }[] };
type SearchResult = { results: { type: string; label: string }[]; message?: string };

test.describe('Public risk map', () => {
  test('guest can open the public map page without HTTP or PHP errors', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();
    await expect(page).not.toHaveURL(/login\.php/);
    await expectNoPhpErrors(page);
  });

  test('map container is rendered', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();

    // Leaflet initialised on #map: container class, zoom control and legend.
    await expect(mapPage.map).toHaveClass(/leaflet-container/);
    await expect(mapPage.map).toBeVisible();
    await expect(page.locator('#map .leaflet-control-zoom')).toBeVisible();
    await expect(page.locator('#map .hazard-legend')).toBeVisible();
    expect(await mapPage.zoom()).toBe(12);
  });

  test('incident markers or risk data appear when data exists', async ({ page, request }) => {
    const apiRes = await request.get(`${API.incidents}?action=list`);
    const data = (await expectJson(apiRes)) as IncidentList;

    const mapPage = new MapPage(page);
    await mapPage.goto();

    if (data.count > 0) {
      await expect(mapPage.markerCountBadge).toHaveText(`${data.count} incident(s) on map`);
      await expect(mapPage.markers.first()).toBeVisible();
    } else {
      // Empty database: the badge shows the API's message and no markers are drawn.
      await expect(mapPage.markerCountBadge).toHaveText(data.message ?? 'No data available');
      await expect(mapPage.markers).toHaveCount(0);
    }
  });

  test('base map layer can be switched between Street and Satellite', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();
    await expect(mapPage.tiles('openstreetmap.org').first()).toBeAttached();

    await mapPage.baseMapButton.click();
    await mapPage.baseLayerOption('satellite').click();
    await expect(mapPage.tiles('arcgisonline.com').first()).toBeAttached();

    await mapPage.baseMapButton.click();
    await mapPage.baseLayerOption('street').click();
    await expect(mapPage.tiles('openstreetmap.org').first()).toBeAttached();
  });

  test('guest does not see the overlay layers menu', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();
    await expect(mapPage.overlayLayersButton).toHaveCount(0);
    await expect(mapPage.layerToggleList).toHaveCount(0);
  });

  test('map layers can be toggled', async ({ page, credentialsFor }) => {
    await loginAs(page, 'resident', credentialsFor('resident'));
    const mapPage = new MapPage(page);
    await mapPage.goto();

    // Same session cookie as the page, so this sees what the logged-in user sees.
    const data = (await expectJson(await page.request.get(`${API.layers}?action=list`))) as LayerList;

    await mapPage.overlayLayersButton.click();
    await expect(mapPage.layerToggleList).toBeVisible();

    const mappable = data.layers.filter((l) => (l.mapped_count ?? 0) <= 300);
    if (mappable.length === 0) {
      await expect(mapPage.layerToggleList).toContainText(
        data.layers.length === 0 ? 'No layers available.' : 'too many to map',
      );
      return;
    }

    const checkbox = page.locator(`#ov-${mappable[0].id}`);
    await expect(checkbox).toBeChecked();
    await checkbox.uncheck();
    await expect(checkbox).not.toBeChecked();
    await checkbox.check();
    await expect(checkbox).toBeChecked();
  });

  test('search returns matching results', async ({ page }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();

    await mapPage.searchBox.fill('Barangay 1');
    const result = mapPage.searchResults.getByRole('button').first();
    await expect(mapPage.searchResults).toBeVisible();
    await expect(result).toContainText('Barangay 1');

    // Picking a result zooms the map to it and closes the list.
    await result.click();
    await expect(mapPage.searchResults).toBeHidden();
    await expect(mapPage.searchBox).toHaveValue('');
    await expect.poll(() => mapPage.zoom()).toBe(17);
  });

  test('empty search and invalid input are handled gracefully', async ({ page, request }) => {
    const mapPage = new MapPage(page);
    await mapPage.goto();

    // No match: friendly message, not an error.
    await mapPage.searchBox.fill('zzz_no_such_place_123');
    await expect(mapPage.searchResults).toBeVisible();
    await expect(mapPage.searchResults).toContainText('No results found.');

    // Clearing the box hides the results.
    await mapPage.searchBox.fill('');
    await expect(mapPage.searchResults).toBeHidden();

    // API: empty, SQL-like and very long input all return valid JSON with no results/errors.
    for (const q of ['', "' OR '1'='1", '<script>alert(1)</script>', 'x'.repeat(500)]) {
      const res = await request.get(`${API.search}?q=${encodeURIComponent(q)}`);
      expect(res.status(), `Search for "${q.slice(0, 30)}" returned HTTP ${res.status()}`).toBe(200);
      const body = (await expectJson(res)) as SearchResult;
      expect(Array.isArray(body.results)).toBe(true);
    }
    await expectNoPhpErrors(page);
  });
});
