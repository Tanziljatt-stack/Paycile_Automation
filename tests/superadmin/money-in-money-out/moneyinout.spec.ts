import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { MoneyInOutPage } from '../../../Pages/superadmin/money-in-money-out/MoneyInOutPage';
import { usd, mdy } from '../../../Pages/superadmin/PayoutsPage';
import { PayoutsLocators as P } from '../../../locators/superadmin/PayoutsLocators';
import { MoneyInOutLocators as L } from '../../../locators/superadmin/money-in-money-out/MoneyInOutLocators';
import config from '../../../config';

// Payouts > Money In / Money Out (/payouts/money-in-out). Written 2026-12-30.
// Read-only page (one GET). PSMI001-002 read the real API, the rest use mocked data.

const WHEN = '2026-12-10T18:00:00Z';
const VIEW = {
  days: 30, fromUtc: '2026-11-30T18:00:00Z', toUtc: '2026-12-30T18:00:00Z', totalReceived: 1500, totalPaidOut: 400.5, net: 1099.5,
  paymentsReceived: [
    { paymentDateUtc: WHEN, customerName: 'Full Match', reference: 'TX-1', method: 'Card', amount: 500, unmatchedAmount: 0, invoices: [{ invoiceNumber: 'I-1', amountApplied: 500 }] },
    { paymentDateUtc: WHEN, customerName: 'Split Match', reference: null, method: 'Ach', amount: 700, unmatchedAmount: 100, invoices: [{ invoiceNumber: 'I-2', amountApplied: 400 }, { invoiceNumber: 'I-3', amountApplied: 200 }] },
    { paymentDateUtc: WHEN, customerName: 'No Match', reference: null, method: 'Check', amount: 300, unmatchedAmount: 300, invoices: [] },
  ],
  openInvoices: [
    { invoiceNumber: 'I-10', customerName: 'Late Payer', dueDateUtc: '2026-12-01T18:00:00Z', isOverdue: true, isPartlyPaid: true, amountPaid: 25, total: 100, balanceDue: 75 },
    { invoiceNumber: 'I-11', customerName: 'On Time', dueDateUtc: null, isOverdue: false, isPartlyPaid: false, amountPaid: 0, total: 60, balanceDue: 60 },
  ],
  openInvoicesBalance: 135,
  payoutsPaid: [
    { issuedUtc: WHEN, payeeName: 'Acme Plumbing', checkNumber: '1042', railCode: 'DPN', amount: 300.5, bills: [{ invoiceNumber: 'B-1', amountApplied: 200 }, { invoiceNumber: 'B-2', amountApplied: 100.5 }] },
    { issuedUtc: WHEN, payeeName: 'Bright Roofing', checkNumber: null, railCode: null, amount: 100, bills: [{ invoiceNumber: 'B-3', amountApplied: 100 }] },
  ],
  openBills: [
    { invoiceNumber: 'B-10', payeeName: 'Acme Plumbing', status: 'Exception', dueDate: '2027-01-15', amount: 80, alreadyPaidUtc: null, alreadyPaidCheckNumber: null, paymentFailureReason: 'Bad address' },
    { invoiceNumber: 'B-11', payeeName: 'Bright Roofing', status: 'PendingApproval', dueDate: null, amount: 20, alreadyPaidUtc: WHEN, alreadyPaidCheckNumber: '1001', paymentFailureReason: null },
  ],
  openBillsTotal: 100,
};
const API = '/money-in-out';
const EMPTY = { ...VIEW, totalReceived: 0, totalPaidOut: 0, net: 0, paymentsReceived: [], openInvoices: [], openInvoicesBalance: 0, payoutsPaid: [], openBills: [], openBillsTotal: 0 };
const SECTIONS = ['received', 'invoices', 'paid', 'bills'] as const;

let orgReady = false;
async function setup(sharedPage: any): Promise<MoneyInOutPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new MoneyInOutPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new MoneyInOutPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

test('PSMI001 - Verify that Money In / Money Out opens from the Payouts menu with its title, breadcrumb, totals and four tables', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  for (const t of ['received', 'paidOut', 'net'] as const) await expect(page.total(t), t).toHaveText(/^-?\$[\d,]+\.\d{2}$/);
  await expect(page.root()).toContainText(L.netLabel);
  for (const s of SECTIONS) expect(await page.getHeaders(page.section(s)), s).toEqual(L.headers[s]);
});

test('PSMI002 - Verify that the totals and row counts match the API, and Net = Received - Paid out', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  const response = await page.openLive(API);
  expect(response.status()).toBe(200);
  const v = (await response.json()).data;
  expect(v.net).toBeCloseTo(v.totalReceived - v.totalPaidOut, 2);
  await expect(page.total('received')).toHaveText(usd(v.totalReceived));
  await expect(page.total('paidOut')).toHaveText(usd(v.totalPaidOut));
  await expect(page.total('net')).toHaveText(usd(v.net));
  for (const [s, list] of [['received', v.paymentsReceived], ['invoices', v.openInvoices], ['paid', v.payoutsPaid], ['bills', v.openBills]] as const) {
    const rows = await page.getRows(page.section(s));
    if (list.length) expect(rows, s).toHaveLength(list.length);
    else expect(rows, s).toEqual([[L.empty[s]]]);
  }
});

test('PSMI003 - Verify the period heading and the three totals', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: { data: VIEW } });
  await page.open();
  await expect(page.root().locator('.card-title')).toHaveText(['Last 30 days', 'Money In', 'Money Out']);
  await expect(page.root()).toContainText(`${mdy(VIEW.fromUtc)} to ${mdy(VIEW.toUtc)}`);
  await expect(page.total('received')).toHaveText('$1,500.00');
  await expect(page.total('paidOut')).toHaveText('$400.50');
  await expect(page.total('net')).toHaveText('$1,099.50');
});

test('PSMI004 - Verify Money In: full, split and unmatched payments', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: { data: VIEW } });
  await page.open();
  // The applied / unmatched amount is shown only when it differs from the payment's amount.
  expect(await page.getRows(page.section('received'))).toEqual([
    [mdy(WHEN), 'Full Match TX-1', 'Card', 'Matched to invoice I-1', '$500.00'],
    [mdy(WHEN), 'Split Match', 'ACH', 'Matched to invoice I-2 ($400.00) Matched to invoice I-3 ($200.00) Not matched to an invoice ($100.00)', '$700.00'],
    [mdy(WHEN), 'No Match', 'Check', 'Not matched to an invoice', '$300.00'],
  ]);
});

test('PSMI005 - Verify invoices still owing: overdue badge, partly paid line and total', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: { data: VIEW } });
  await page.open();
  expect(await page.getRows(page.section('invoices'))).toEqual([
    ['I-10', 'Late Payer', `${mdy('2026-12-01T18:00:00Z')} Overdue`, '$75.00 Partly paid: $25.00 of $100.00'],
    ['I-11', 'On Time', '', '$60.00'],
  ]);
  await expect(page.section('invoices').locator('tfoot th')).toHaveText(['Total still owing', '$135.00']);
});

test('PSMI006 - Verify Money Out: check numbers, payment method and matched bills', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: { data: VIEW } });
  await page.open();
  expect(await page.getRows(page.section('paid'))).toEqual([
    [mdy(WHEN), 'Acme Plumbing Paid by check 1042', 'Check via Deluxe', 'Matched to bill B-1 ($200.00) Matched to bill B-2 ($100.50)', '$300.50'],
    [mdy(WHEN), 'Bright Roofing', 'Sent via the payment service', 'Matched to bill B-3', '$100.00'],
  ]);
});

test('PSMI007 - Verify bills not yet paid: status, rejected payment, already-paid warning and total', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: { data: VIEW } });
  await page.open();
  expect(await page.getRows(page.section('bills'))).toEqual([
    ['B-10 Needs attention Payment rejected: Bad address', 'Acme Plumbing', '01/15/2027', '$80.00'],
    [`B-11 Awaiting approval Already paid on check #1001 on ${mdy(WHEN)}`, 'Bright Roofing', '', '$20.00'],
  ]);
  await expect(page.section('bills').locator('.badge').first()).toContainClass(P.billStatus.Exception.badge);
  await expect(page.section('bills').locator('tfoot th')).toHaveText(['Total not yet paid', '$100.00']);
});

test('PSMI008 - Verify the empty tables (no total rows) and the "Nothing to show yet." state', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: (_q, call) => ({ data: call === 1 ? EMPTY : null }) });
  await page.open();
  for (const s of SECTIONS) {
    expect(await page.getRows(page.section(s)), s).toEqual([[L.empty[s]]]);
    await expect(page.section(s).locator('tfoot'), s).toHaveCount(0);
  }
  await page.refreshButton().click();
  await expect(page.root()).toContainText(L.nothing);
  await expect(page.root().locator('table')).toHaveCount(0);
});

test('PSMI009 - Verify that Refresh fetches again, shows the new figures and a negative net', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts({ [API]: (_q, call) => ({ data: call === 1 ? VIEW : { ...VIEW, totalReceived: 100, net: -300.5 } }) });
  await page.open();
  await page.refreshButton().click();
  await expect(page.total('received')).toHaveText('$100.00');
  await expect(page.total('net')).toHaveText('-$300.50');
  expect(api.gets(API)).toHaveLength(2);
});

test('PSMI010 - Verify the load-error toast: the API message, or the page\'s own text', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ [API]: (_q, call) => call === 1 ? { data: VIEW } : call === 2 ? { status: 503, message: 'Reporting is paused.' } : { status: 500 } });
  await page.open();
  await page.refreshButton().click();
  await page.verifyToast('Reporting is paused.');
  // The last figures stay on screen after a failed refresh.
  await expect(page.total('received')).toHaveText('$1,500.00');
  await page.refreshButton().click();
  await page.verifyToast(L.loadFailed);
});
