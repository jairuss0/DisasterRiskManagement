import { type Locator, type Page } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

/** Page object for index.php (public risk map, Leaflet). */
export class MapPage {
  readonly page: Page;

  readonly map: Locator;
  readonly searchBox: Locator;
  readonly searchResults: Locator;
  readonly markerCountBadge: Locator;
  readonly baseMapButton: Locator;
  readonly overlayLayersButton: Locator;
  readonly layerToggleList: Locator;
  readonly markers: Locator;

  constructor(page: Page) {
    this.page = page;

    this.map = page.locator('#map');
    this.searchBox = page.locator('#searchBox');
    this.searchResults = page.locator('#searchResults');
    this.markerCountBadge = page.locator('#markerCountBadge');
    this.baseMapButton = page.getByRole('button', { name: 'Base Map' });
    this.overlayLayersButton = page.getByRole('button', { name: 'Overlay Layers' });
    this.layerToggleList = page.locator('#layerToggleList');
    // Single markers and marker-cluster bubbles both live in the marker pane.
    this.markers = page.locator('#map .leaflet-marker-pane > *');
  }

  async goto(): Promise<void> {
    await openPage(this.page, 'index.php');
  }

  baseLayerOption(layer: 'street' | 'satellite'): Locator {
    return this.page.locator(`.base-layer-btn[data-layer="${layer}"]`);
  }

  /** Tile images currently in the Leaflet tile pane. */
  tiles(urlPart: string): Locator {
    return this.page.locator(`#map .leaflet-tile-pane img[src*="${urlPart}"]`);
  }

  async zoom(): Promise<number> {
    return this.page.evaluate(() => (window as unknown as { riskMap: { getZoom(): number } }).riskMap.getZoom());
  }
}
