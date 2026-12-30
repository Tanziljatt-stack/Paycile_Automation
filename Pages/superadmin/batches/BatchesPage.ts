import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { BatchesLocators as L } from '../../../locators/superadmin/batches/BatchesLocators';

export type Batch = {
  publicId: string; status: string; createdUtc: string; createdByUserId: number; needsAttention: boolean; payoutCount: number; totalAmount: number;
  releasedUtc: string | null; releasedByUserId: number | null; paymentDate: string | null; lastError: string | null;
  canCurrentUserRelease: boolean; cannotReleaseReason: string | null;
  payouts: { publicId: string; payeeName: string; checkNumber: string | null; amount: number; status: string; bills: { invoiceNumber: string; amountApplied: number }[] }[];
};

export const makeBatch = (b: Partial<Batch> & { publicId: string }): Batch => ({
  status: 'Draft', createdUtc: '2026-12-10T17:30:00Z', createdByUserId: 11, needsAttention: false, payoutCount: 1, totalAmount: 100,
  releasedUtc: null, releasedByUserId: null, paymentDate: null, lastError: null, canCurrentUserRelease: true, cannotReleaseReason: null, payouts: [], ...b,
});

// /payouts/batches
export class BatchesPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  readyTable(): Locator {
    return this.table(0);
  }

  batchTable(): Locator {
    return this.table(1);
  }

  billCheckbox(invoiceNumber: string): Locator {
    return this.root().getByRole('checkbox', { name: `Select ${invoiceNumber}`, exact: true });
  }

  buildButton(): Locator {
    return this.root().getByRole('button', { name: 'Build Batch', exact: true });
  }

  async view(index = 0) {
    await this.batchTable().locator('tbody tr').nth(index).getByRole('button', { name: 'View', exact: true }).click();
    await this.modalTitle().waitFor();
  }

  detailTable(): Locator {
    return this.modal().locator('table');
  }

  timeline(): Locator {
    return this.modal().locator(L.timeline);
  }
}
