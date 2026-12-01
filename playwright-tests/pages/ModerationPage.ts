import { type Locator, type Page } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

/** Page object for admin/moderation.php ("Alerts & Incidents"). */
export class ModerationPage {
  static readonly path = 'admin/moderation.php';

  readonly page: Page;

  readonly queue: Locator;
  readonly queueCount: Locator;
  readonly allReportsBody: Locator;
  readonly alertSearch: Locator;
  readonly detailModal: Locator;

  constructor(page: Page) {
    this.page = page;

    this.queue = page.locator('#queue');
    this.queueCount = page.locator('#queueCount');
    this.allReportsBody = page.locator('#alertsAllBody');
    this.alertSearch = page.locator('#alertSearch');
    this.detailModal = page.locator('#alertDetailModal');
  }

  async goto(): Promise<void> {
    await openPage(this.page, ModerationPage.path);
  }

  /** Queue card for a pending report, found by its (unique) description. */
  queueCard(description: string): Locator {
    return this.queue.locator('.card', { hasText: description });
  }

  statusFilter(label: 'All' | 'Pending' | 'Approved' | 'Declined'): Locator {
    return this.page.locator('#alertStatusSeg button', { hasText: label });
  }

  /** Row in the "All Reports" table for a report id. */
  reportRow(id: number): Locator {
    return this.allReportsBody.locator('tr', { has: this.page.locator('td', { hasText: `#${id}` }) });
  }
}
