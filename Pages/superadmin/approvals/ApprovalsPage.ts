import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { ApprovalsLocators as L } from '../../../locators/superadmin/approvals/ApprovalsLocators';

export type Approval = {
  status: string; approvalCount: number; requiredApprovals: number; canCurrentUserApprove: boolean; cannotApproveReason: string | null;
  canCurrentUserApproveDuplicate: boolean;
  decisions: { subject: string; decision: 'Approved' | 'Rejected'; decidedByUserId: number; decidedUtc: string; note: string | null }[];
};

export const makeApproval = (a: Partial<Approval> = {}): Approval => ({
  status: 'PendingApproval', approvalCount: 0, requiredApprovals: 1, canCurrentUserApprove: true, cannotApproveReason: null,
  canCurrentUserApproveDuplicate: false, decisions: [], ...a,
});

// /payouts/approvals
export class ApprovalsPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  async openAction(invoiceNumber: string, action: 'Approve' | 'Reject' | typeof L.clearFlag) {
    await this.row(invoiceNumber).getByRole('button', { name: action, exact: true }).click();
    await this.modalTitle().waitFor();
  }

  async getActions(invoiceNumber: string): Promise<string[]> {
    return (await this.row(invoiceNumber).getByRole('button').allInnerTexts()).map(t => t.trim());
  }

  note(): Locator {
    return this.modal().locator(L.note);
  }
}
