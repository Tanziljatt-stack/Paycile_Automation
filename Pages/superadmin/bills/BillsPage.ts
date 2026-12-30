import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { BillsLocators as L } from '../../../locators/superadmin/bills/BillsLocators';

export type Bill = {
  publicId: string; payeeName: string; payeeStatus: string; enteredByUserId: number; invoiceNumber: string; description: string | null;
  amount: number; invoiceDate: string; dueDate: string | null; status: string; rejectionReason: string | null;
  duplicateMatch: 'None' | 'Exact' | 'Near'; duplicateReason: string | null; duplicateOverrideApproved: boolean;
  alreadyPaidUtc: string | null; alreadyPaidCheckNumber: string | null; paymentFailureReason: string | null;
};

export const makeBill = (b: Partial<Bill> & { publicId: string }): Bill => ({
  payeeName: 'Acme Plumbing', payeeStatus: 'Active', enteredByUserId: 11, invoiceNumber: `INV-${b.publicId}`, description: null,
  amount: 100, invoiceDate: '2026-12-01', dueDate: null, status: 'PendingApproval', rejectionReason: null,
  duplicateMatch: 'None', duplicateReason: null, duplicateOverrideApproved: false,
  alreadyPaidUtc: null, alreadyPaidCheckNumber: null, paymentFailureReason: null, ...b,
});

// /payouts/bills
export class BillsPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  field(name: keyof typeof L.fields): Locator {
    return this.modal().locator(L.fields[name]);
  }

  async openEnterBill() {
    await this.root().getByRole('button', { name: 'Enter Bill', exact: true }).click();
    await this.modalTitle().waitFor();
  }

  async fillBill(v: { payee: string; invoiceNumber: string; amount: string; invoiceDate: string; dueDate?: string; description?: string }) {
    await this.field('payee').selectOption({ label: v.payee });
    for (const f of ['invoiceNumber', 'amount', 'invoiceDate', 'dueDate', 'description'] as const) {
      if (v[f] !== undefined) await this.field(f).fill(v[f]!);
    }
  }

  async openUpload() {
    await this.root().getByRole('button', { name: 'Upload CSV', exact: true }).click();
    await this.modalTitle().waitFor();
  }

  async chooseCsv(name: string, content: string) {
    await this.modal().locator(L.csvInput).setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content) });
  }

  cancelButton(invoiceNumber: string): Locator {
    return this.row(invoiceNumber).getByRole('button', { name: 'Cancel', exact: true });
  }
}
