import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { PayeesLocators as L } from '../../../locators/superadmin/payees/PayeesLocators';

export type PayeeAddress = { name: string; addressLine1: string; addressLine2: string | null; city: string; state: string; postalCode: string };
export type Payee = PayeeAddress & {
  publicId: string; status: 'PendingVerification' | 'Active' | 'OnHold' | 'Inactive';
  createdByUserId: number; canCurrentUserVerify: boolean; pendingChange: PayeeAddress | null;
};

// /payouts/payees
export class PayeesPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  field(name: keyof typeof L.fields): Locator {
    return this.modal().locator(L.fields[name]);
  }

  async fillForm(values: Partial<Record<keyof typeof L.fields, string>>) {
    for (const [name, value] of Object.entries(values)) await this.field(name as keyof typeof L.fields).fill(value);
  }

  async openAdd() {
    await this.root().getByRole('button', { name: 'Add Payee', exact: true }).click();
    await this.modalTitle().waitFor();
  }

  // Change, Verify or Reject on one payee's row.
  async openAction(payee: string, action: 'Change' | 'Verify' | 'Reject') {
    await this.row(payee).getByRole('button', { name: action, exact: true }).click();
    await this.modalTitle().waitFor();
  }

  note(): Locator {
    return this.modal().locator(L.note);
  }
}
