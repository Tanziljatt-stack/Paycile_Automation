import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { MoneyInOutLocators as L } from '../../../locators/superadmin/money-in-money-out/MoneyInOutLocators';

// /payouts/money-in-out (read-only: one GET, no writes)
export class MoneyInOutPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  total(name: keyof typeof L.totals): Locator {
    return this.root().locator(L.totals[name]);
  }

  section(name: keyof typeof L.tables): Locator {
    return this.root().locator(L.tables[name]);
  }

  refreshButton(): Locator {
    return this.root().getByRole('button', { name: 'Refresh', exact: true });
  }
}
