import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { ExceptionsLocators as L } from '../../../locators/superadmin/exceptions/ExceptionsLocators';

// /payouts/exceptions
export class ExceptionsPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  batchTable(): Locator {
    return this.table(0);
  }

  billTable(): Locator {
    return this.table(1);
  }

  async openDecide(rowText: string) {
    await this.row(rowText, this.batchTable()).getByRole('button', { name: 'Decide', exact: true }).click();
    await this.modalTitle().waitFor();
  }

  async openBill(invoiceNumber: string, action: 'Reopen' | 'Cancel') {
    await this.row(invoiceNumber, this.billTable()).getByRole('button', { name: action, exact: true }).click();
    await this.modalTitle().waitFor();
  }

  resolution(index: number): Locator {
    return this.modal().locator(`#resolution${index}`);
  }

  reference(): Locator {
    return this.modal().locator(L.reference);
  }
}
