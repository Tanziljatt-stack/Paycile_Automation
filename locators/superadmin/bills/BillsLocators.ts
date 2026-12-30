// Locators for /payouts/bills (sidebar: Payouts > Bills).
export class BillsLocators {
  static readonly pageUrl = '/payouts/bills';
  static readonly sidebarLinkText = 'Bills';
  static readonly root = 'app-bills';
  static readonly intro = 'What you owe your payees. Each bill must be approved by a different person before it can be paid, and a bill that looks like one already entered is flagged as a possible duplicate.';

  static readonly payeeFilter = '#billPayeeFilter';
  static readonly statusFilter = '#billStatusFilter';
  static readonly headers = ['Payee', 'Invoice', 'Amount', 'Invoice date', 'Due', 'Status', 'Actions'];
  static readonly empty = 'No bills found.';
  static readonly duplicateBadge = 'Possible duplicate';

  static readonly fields = {
    payee: '#billPayee', invoiceNumber: '#billInvoiceNumber', amount: '#billAmount',
    invoiceDate: '#billInvoiceDate', dueDate: '#billDueDate', description: '#billDescription',
  };
  static readonly errors = {
    payee: 'Choose a payee.', invoiceNumber: 'Invoice number is required.',
    amount: 'Enter an amount greater than zero.', invoiceDate: 'Invoice date is required.',
  };

  static readonly csvInput = 'input[type="file"]';
  static readonly csvAlert = '.alert[role="alert"]';
  static readonly csvHeaders = ['Row', 'Payee', 'Invoice', 'Result', 'Details'];
  static readonly cancelReason = '#billCancelReason';
  static readonly reasonError = 'A reason is required.';

  static readonly toasts = {
    entered: 'Bill entered. Someone else must approve it.', flagged: 'Bill entered and flagged as a possible duplicate.',
    cancelled: 'Bill cancelled.', loadFailed: 'Failed to load bills.', payeesFailed: 'Failed to load payees.',
    enterFailed: 'Failed to enter the bill.', uploadFailed: 'Failed to upload the file.', cancelFailed: 'Failed to cancel the bill.',
  };
}
