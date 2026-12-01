import { type Locator, type Page } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

export type UploadFile = { name: string; mimeType: string; buffer: Buffer };

/** Page object for admin/data-management.php ("Data & Layers"). */
export class DataManagementPage {
  static readonly path = 'admin/data-management.php';

  readonly page: Page;

  readonly uploadForm: Locator;
  readonly fileInput: Locator;
  readonly chosenFileName: Locator;
  readonly layerName: Locator;
  readonly layerType: Locator;
  readonly description: Locator;
  readonly uploadButton: Locator;
  readonly uploadMessage: Locator;
  readonly layersBody: Locator;
  readonly dataModal: Locator;

  constructor(page: Page) {
    this.page = page;

    this.uploadForm = page.locator('#uploadForm');
    this.fileInput = page.locator('#datasetFile');
    this.chosenFileName = page.locator('#chosenFileName');
    this.layerName = page.locator('#uploadForm [name="name"]');
    this.layerType = page.locator('#uploadForm [name="layer_type"]');
    this.description = page.locator('#uploadForm [name="description"]');
    this.uploadButton = page.getByRole('button', { name: 'Upload & Import' });
    this.uploadMessage = page.locator('#uploadMsg');
    this.layersBody = page.locator('#layersBody');
    this.dataModal = page.locator('#layerDataModal');
  }

  async goto(): Promise<void> {
    await openPage(this.page, DataManagementPage.path);
    await this.page.locator('#layersBody').filter({ hasNotText: 'Loading…' }).waitFor();
  }

  async upload(data: { file: UploadFile; name: string; type?: string; description?: string }): Promise<void> {
    await this.fileInput.setInputFiles(data.file);
    await this.layerName.fill(data.name);
    if (data.type) await this.layerType.selectOption(data.type);
    if (data.description) await this.description.fill(data.description);
    await this.uploadButton.click();
  }

  /** Table row for a layer, found by its (unique) name. */
  layerRow(name: string): Locator {
    return this.layersBody.locator('tr', { hasText: name });
  }

  visibilitySwitch(name: string): Locator {
    return this.layerRow(name).locator('input.form-check-input');
  }

  deleteButton(name: string): Locator {
    return this.layerRow(name).locator('button.btn-outline-danger');
  }
}
