import { type Locator, type Page } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

/** Page object for report-incident.php (form + Leaflet pin map, assets/js/report.js). */
export class ReportIncidentPage {
  static readonly path = 'report-incident.php';

  readonly page: Page;

  readonly form: Locator;
  readonly pinMap: Locator;
  readonly pinStatus: Locator;
  readonly latitude: Locator;
  readonly longitude: Locator;
  readonly hazardTypeInput: Locator;
  readonly severity: Locator;
  readonly barangay: Locator;
  readonly description: Locator;
  readonly photo: Locator;
  readonly submitButton: Locator;
  readonly errorMessage: Locator;
  readonly successMessage: Locator;

  constructor(page: Page) {
    this.page = page;

    this.form = page.locator('#reportForm');
    this.pinMap = page.locator('#pinMap');
    this.pinStatus = page.locator('#pinStatus');
    this.latitude = page.locator('#latitude');
    this.longitude = page.locator('#longitude');
    this.hazardTypeInput = page.locator('#hazardTypeInput');
    this.severity = page.locator('#reportForm [name="severity"]');
    this.barangay = page.locator('#barangaySelect');
    this.description = page.locator('#reportForm [name="description"]');
    this.photo = page.locator('#reportForm [name="photo"]');
    this.submitButton = page.getByRole('button', { name: 'Submit Report' });
    this.errorMessage = page.locator('#reportError');
    this.successMessage = page.locator('#reportSuccess');
  }

  async goto(): Promise<void> {
    await openPage(this.page, ReportIncidentPage.path);
  }

  /** Clicks the centre of the pin map (the AOI centre, inside South Caloocan). */
  async pinLocation(): Promise<void> {
    await this.pinMap.click();
  }

  /** Grid buttons cover the primary types (Flooding, Earthquake, Fire, Accident, Crime). */
  hazardButton(type: string): Locator {
    return this.page.locator(`#hazardGrid .hazard-pick[data-hazard="${type}"]`);
  }

  /** The "More…" dropdown holds the rest (Landslide, Storm/Typhoon, Road Hazard, Other). */
  get hazardMore(): Locator {
    return this.page.locator('#hazardMore');
  }

  async selectHazard(type: string): Promise<void> {
    if (await this.hazardButton(type).count()) {
      await this.hazardButton(type).click();
    } else {
      await this.hazardMore.selectOption(type);
    }
  }

  async fillValidReport(data: { hazard: string; severity: string; barangay: string; description: string }): Promise<void> {
    await this.pinLocation();
    await this.selectHazard(data.hazard);
    await this.severity.selectOption(data.severity);
    await this.barangay.selectOption({ label: data.barangay });
    await this.description.fill(data.description);
  }
}
