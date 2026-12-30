// Locators for /payouts/money-in-out (sidebar: Payouts > Money In / Money Out).
export class MoneyInOutLocators {
  static readonly pageUrl = '/payouts/money-in-out';
  static readonly sidebarLinkText = 'Money In / Money Out';
  static readonly root = 'app-money-in-out';
  static readonly intro = 'Prototype view. Bank statement matching is on the roadmap.';
  static readonly netLabel = "Received minus paid out, per Paycile's records, for this period.";
  static readonly nothing = 'Nothing to show yet.';

  static readonly totals = { received: '[data-total="received"]', paidOut: '[data-total="paid-out"]', net: '[data-total="net"]' };
  static readonly tables = {
    received: '[data-table="payments-received"]', invoices: '[data-table="open-invoices"]',
    paid: '[data-table="payouts-paid"]', bills: '[data-table="open-bills"]',
  };
  static readonly headers: Record<keyof typeof MoneyInOutLocators.tables, string[]> = {
    received: ['Received', 'Customer', 'Method', 'Matched to', 'Amount'],
    invoices: ['Invoice', 'Customer', 'Due', 'Owing'],
    paid: ['Issued', 'Payee', 'Method', 'Matched to', 'Amount'],
    bills: ['Bill', 'Payee', 'Due', 'Amount'],
  };
  static readonly empty: Record<keyof typeof MoneyInOutLocators.tables, string> = {
    received: 'No payments were received in this period.', invoices: 'No invoices are waiting to be paid.',
    paid: 'No payments were issued in this period.', bills: 'No bills are waiting to be paid.',
  };
  static readonly loadFailed = 'Money in and money out could not be loaded.';
}
