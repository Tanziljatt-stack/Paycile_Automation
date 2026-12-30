// Locators for /payouts/exceptions (sidebar: Payouts > Exceptions).
export class ExceptionsLocators {
  static readonly pageUrl = '/payouts/exceptions';
  static readonly sidebarLinkText = 'Exceptions';
  static readonly root = 'app-payout-exceptions';
  static readonly intro = 'Batches that failed, whose sending could not be confirmed, or whose status checks keep failing.';
  static readonly cardTitles = ['Batches needing attention', 'Bills needing attention'];
  static readonly batchHeaders = ['Built', 'Status', 'Payments', 'Total', 'What happened', 'Actions'];
  static readonly billHeaders = ['Payee', 'Invoice', 'Amount', 'Actions'];
  static readonly noBatches = 'No batches need attention.';
  static readonly noBills = 'No bills need attention.';

  static readonly resolutions = [
    { value: 'ConfirmReceived', label: 'The payment rail received it', help: 'Enter the reference the payment rail gave the batch. It then carries on as sent.' },
    { value: 'SendAgain', label: 'Send it again', help: 'Allowed only when the payment rail itself confirms it has no record of the batch.' },
    { value: 'Abandon', label: 'Abandon it', help: 'The batch is marked failed and its bills come back to this list to be reopened or cancelled.' },
  ];
  static readonly reference = '#railBatchReference';
  static readonly resolutionReason = '#resolutionReason';
  static readonly billReason = '#billReason';
  static readonly referenceError = 'The reference is required.';
  static readonly reasonError = 'A reason is required.';
  static readonly reopenText = 'The bill goes back to the start of approval. Its earlier approvals no longer count, and you will not be able to approve it yourself.';
  static readonly cancelText = 'A cancelled bill will not be paid and cannot be brought back.';

  static readonly toasts = {
    decided: 'Decision recorded.', reopened: 'Bill reopened. It must be approved again.', cancelled: 'Bill cancelled.',
    loadFailed: 'Failed to load exceptions.', saveFailed: 'The decision could not be recorded.',
  };
}
