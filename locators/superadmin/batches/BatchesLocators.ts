// Locators for /payouts/batches (sidebar: Payouts > Batches).
export class BatchesLocators {
  static readonly pageUrl = '/payouts/batches';
  static readonly sidebarLinkText = 'Batches';
  static readonly root = 'app-batches';
  static readonly intro = 'Choose approved bills to pay together. Bills owed to the same payee are paid with one payment.';
  static readonly cardTitles = ['Bills ready to pay', 'Batches'];
  static readonly readyHeaders = ['', 'Payee', 'Invoice', 'Amount', 'Due'];
  static readonly batchHeaders = ['Built', 'Status', 'Payments', 'Total', 'Released', 'Actions'];
  static readonly detailHeaders = ['Payee', 'Check number', 'Bills paid', 'Amount', 'Status'];
  static readonly noBills = 'No approved bills are waiting to be paid.';
  static readonly noBatches = 'No batches yet.';
  static readonly blocked = {
    duplicate: 'Possible duplicate: the flag must be cleared first.',
    onHold: 'The payee is on hold until a change to its details is verified.',
    unverified: 'The payee has not been verified.',
  };

  static readonly releaseText = 'Releasing sends these payments for printing and mailing from your disbursing account, and assigns their check numbers. It cannot be undone here.';
  static readonly error = '.alert-danger';
  static readonly timeline = 'app-payout-timeline';
  static readonly recordedStep = '[data-step="recorded"]';
  static readonly roadmapStep = '[data-step="roadmap"]';
  static readonly timelineFailed = "This payment's history could not be loaded.";

  static readonly toasts = {
    built: 'Draft batch built. Review it, then release it.', released: 'Batch released for payment.',
    cancelled: 'Batch cancelled. Its bills can go into another batch.', loadFailed: 'Failed to load batches.',
    openFailed: 'Failed to load the batch.', updateFailed: 'The batch could not be updated.',
  };
}
