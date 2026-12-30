// Locators for /payouts/approvals (sidebar: Payouts > Approvals).
export class ApprovalsLocators {
  static readonly pageUrl = '/payouts/approvals';
  static readonly sidebarLinkText = 'Approvals';
  static readonly root = 'app-approvals';
  static readonly intro = 'Bills waiting for a decision. You cannot approve a bill you entered or a bill for a payee you created.';
  static readonly headers = ['Payee', 'Invoice', 'Amount', 'Approvals', 'Possible duplicate', 'Actions'];
  static readonly empty = 'No bills are waiting for a decision.';
  static readonly clearFlag = 'Clear Duplicate Flag';

  static readonly note = '#approvalNote';
  static readonly noteLabel = 'label[for="approvalNote"]';
  static readonly reasonError = 'A reason is required.';
  static readonly rejectText = 'A rejected bill is closed. Enter it again if it should be paid after all.';
  static readonly clearText = 'Clearing the flag confirms this bill should be paid as well.';

  static readonly toasts = {
    approved: 'Approval recorded.', rejected: 'Bill rejected.', cleared: 'Duplicate flag cleared.',
    loadFailed: 'Failed to load bills awaiting a decision.', decisionFailed: 'Failed to record the decision.',
  };
}
