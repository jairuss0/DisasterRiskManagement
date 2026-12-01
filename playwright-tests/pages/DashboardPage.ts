import { type Locator, type Page } from '@playwright/test';
import { openPage } from '../helpers/page.helper';

export type ChartId = 'chartByType' | 'chartByBarangay' | 'chartBySeverity' | 'chartTrend';

/** Page object for dashboard.php (Statistical Dashboard, assets/js/dashboard.js). */
export class DashboardPage {
  static readonly path = 'dashboard.php';

  readonly page: Page;

  readonly statCards: Locator;
  readonly exportFrom: Locator;
  readonly exportTo: Locator;
  readonly exportButton: Locator;
  readonly hotspotLink: Locator;

  constructor(page: Page) {
    this.page = page;

    this.statCards = page.locator('#statCards');
    this.exportFrom = page.locator('input[name="from"]');
    this.exportTo = page.locator('input[name="to"]');
    this.exportButton = page.getByRole('button', { name: 'Export CSV' });
    this.hotspotLink = page.getByRole('link', { name: 'AI Hotspot Analysis' });
  }

  async goto(): Promise<void> {
    await openPage(this.page, DashboardPage.path);
  }

  /** The value shown on the KPI card with this label. */
  kpiValue(label: string): Locator {
    return this.statCards.locator('.kpi-card', { hasText: label }).locator('.kpi-value');
  }

  /** Labels and data of a rendered Chart.js chart, or null if none was drawn. */
  async chartData(id: ChartId): Promise<{ labels: string[]; data: number[] } | null> {
    return this.page.evaluate((canvasId) => {
      type ChartLike = { data: { labels: unknown[]; datasets: { data: unknown[] }[] } };
      const Chart = (window as unknown as { Chart?: { getChart(el: Element): ChartLike | undefined } }).Chart;
      const chart = Chart?.getChart(document.getElementById(canvasId)!);
      if (!chart) return null;
      return { labels: chart.data.labels.map(String), data: chart.data.datasets[0].data.map(Number) };
    }, id);
  }
}
