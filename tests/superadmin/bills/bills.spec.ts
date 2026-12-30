import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { BillsPage, Bill, makeBill } from '../../../Pages/superadmin/bills/BillsPage';
import { PEOPLE, usd, mdy } from '../../../Pages/superadmin/PayoutsPage';
import { PayoutsLocators as P } from '../../../locators/superadmin/PayoutsLocators';
import { BillsLocators as L } from '../../../locators/superadmin/bills/BillsLocators';
import config from '../../../config';

// Payouts > Bills (/payouts/bills). Written 2026-12-30.
// Every write is mocked (mockPayouts); only PSBL001-002 read the real API.

const PAYEES = [
  { publicId: 'p1', name: 'Acme Plumbing', status: 'Active' },
  { publicId: 'p2', name: 'Bright Roofing', status: 'PendingVerification' },
  { publicId: 'p3', name: 'Echo Paving', status: 'Inactive' },
];
const STATUSES = Object.keys(P.billStatus);
const BILLS = STATUSES.map((status, i) => makeBill({ publicId: `b${i}`, status, amount: 1000.5 + i }));
const GETS = { '/people': { data: PEOPLE }, '/payees': { data: PAYEES }, '/bills': { data: BILLS } };
const FORM = { payee: 'Acme Plumbing', invoiceNumber: 'A-77', amount: '1250.75', invoiceDate: '2026-12-15' };
const CSV = 'PayeeName,InvoiceNumber,Amount,InvoiceDate\nAcme Plumbing,C-1,10,2026-12-01\n';

let orgReady = false;
async function setup(sharedPage: any): Promise<BillsPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new BillsPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new BillsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

// ── Layout and list ─────────────────────────────────────────────────────────

test('PSBL001 - Verify that Bills opens from the Payouts menu with its title, breadcrumb, intro, filters and table', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  await expect(page.root().getByRole('button', { name: 'Upload CSV', exact: true })).toBeVisible();
  await expect(page.root().getByRole('button', { name: 'Enter Bill', exact: true })).toBeVisible();
  expect(await page.getOptions(page.root().locator(L.statusFilter))).toEqual(['All', ...STATUSES.map(s => P.billStatus[s].text)]);
  expect(await page.getHeaders()).toEqual(L.headers);
});

test('PSBL002 - Verify that the list shows every bill the API returns, in the same order', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  const response = await page.openLive('/bills');
  expect(response.status()).toBe(200);
  const bills: Bill[] = (await response.json()).data ?? [];
  const rows = await page.getRows();
  if (!bills.length) return expect(rows).toEqual([[L.empty]]);
  expect(rows).toHaveLength(bills.length);
  bills.forEach((b, i) => {
    expect(rows[i][1], b.publicId).toContain(b.invoiceNumber);
    expect(rows[i][2], b.publicId).toBe(usd(b.amount));
    expect(rows[i][5], b.publicId).toContain(P.billStatus[b.status].text);
  });
});

test('PSBL003 - Verify each status label and badge, and that only open bills can be cancelled', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  for (const b of BILLS) {
    const row = page.row(b.invoiceNumber);
    await expect(row.locator('.badge'), b.status).toHaveText(P.billStatus[b.status].text);
    await expect(row.locator('.badge'), b.status).toContainClass(P.billStatus[b.status].badge);
    await expect(page.cancelButton(b.invoiceNumber), b.status).toHaveCount(['PendingApproval', 'Approved', 'Exception'].includes(b.status) ? 1 : 0);
  }
});

test('PSBL004 - Verify a bill\'s row: payee, who entered it, description, amount, dates and rejection reason', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/bills': { data: [
    makeBill({ publicId: 'x1', description: 'Boiler repair', amount: 12345.6, dueDate: '2027-01-15' }),
    makeBill({ publicId: 'x2', enteredByUserId: 77, status: 'Rejected', rejectionReason: 'Wrong amount' }),
  ] } });
  await page.open();
  expect(await page.getRows()).toEqual([
    ['Acme Plumbing Entered by Ena Entry', 'INV-x1 Boiler repair', '$12,345.60', '12/01/2026', '01/15/2027', 'Awaiting approval', 'Cancel'],
    ['Acme Plumbing Entered by User 77', 'INV-x2', '$100.00', '12/01/2026', '', 'Rejected Wrong amount', ''],
  ]);
});

test('PSBL005 - Verify when a bill is flagged as a possible duplicate, and the "Already paid" line', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const dup = { duplicateMatch: 'Near' as const, duplicateReason: 'Same payee and amount as INV-9.' };
  const paidUtc = '2026-11-20T17:00:00Z';
  await page.mockPayouts({ ...GETS, '/bills': { data: [
    makeBill({ publicId: 'near', ...dup, alreadyPaidUtc: paidUtc, alreadyPaidCheckNumber: '1042' }),
    makeBill({ publicId: 'exact', ...dup, duplicateMatch: 'Exact', alreadyPaidUtc: paidUtc }),
    makeBill({ publicId: 'cleared', ...dup, duplicateOverrideApproved: true }),
    makeBill({ publicId: 'rej', ...dup, status: 'Rejected' }),
    makeBill({ publicId: 'canc', ...dup, status: 'Cancelled' }),
  ] } });
  await page.open();
  const flag = (id: string) => page.row(`INV-${id}`).getByText(L.duplicateBadge, { exact: true });
  for (const id of ['near', 'exact']) await expect(flag(id), id).toBeVisible();
  for (const id of ['cleared', 'rej', 'canc']) await expect(flag(id), id).toHaveCount(0);
  await expect(page.row('INV-near')).toContainText(dup.duplicateReason);
  await expect(page.row('INV-near').locator(P.alreadyPaid)).toHaveText(`Already paid on check #1042 on ${mdy(paidUtc)}`);
  await expect(page.row('INV-exact').locator(P.alreadyPaid)).toHaveText(`Already paid on ${mdy(paidUtc)}`);
});

test('PSBL006 - Verify that the Payee and Status filters reload the list with the matching query', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts({ ...GETS, '/bills': q => ({ data: BILLS.filter(b => !q.get('status') || b.status === q.get('status')) }) });
  await page.open();
  await expect.poll(() => page.getOptions(page.root().locator(L.payeeFilter))).toEqual(['All', ...PAYEES.map(p => p.name)]);
  await page.root().locator(L.payeeFilter).selectOption({ label: 'Echo Paving' });
  await expect.poll(() => api.gets('/bills').length).toBe(2);
  await page.waitForLoaded();
  await page.root().locator(L.statusFilter).selectOption({ label: 'Needs attention' });
  await expect(page.table().locator('tbody tr')).toHaveCount(1);
  await page.root().locator(L.payeeFilter).selectOption({ label: 'All' });
  await expect.poll(() => api.gets('/bills').length).toBe(4);
  expect(api.gets('/bills').map(q => Object.fromEntries(q))).toEqual([
    {}, { payeePublicId: 'p3' }, { payeePublicId: 'p3', status: 'Exception' }, { status: 'Exception' },
  ]);
});

test('PSBL007 - Verify the empty list and the load-error toasts for bills and payees', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/payees': { status: 500 }, '/bills': (_q, call) => call === 1 ? { data: [] } : call === 2 ? { status: 500, message: 'Bill store offline.' } : { status: 500 } });
  await page.open();
  expect(await page.getRows()).toEqual([[L.empty]]);
  await page.verifyToast(L.toasts.payeesFailed);
  await page.root().locator(L.statusFilter).selectOption({ label: 'Paid' });
  await page.verifyToast('Bill store offline.');
  await page.root().locator(L.statusFilter).selectOption({ label: 'All' });
  await page.verifyToast(L.toasts.loadFailed);
});

// ── Enter Bill ──────────────────────────────────────────────────────────────

test('PSBL008 - Verify that Enter Bill validates payee, invoice number, amount and invoice date', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openEnterBill();
  // Inactive payees can't be billed; unverified ones can (the batch blocks them later).
  await expect.poll(() => page.getOptions(page.field('payee'))).toEqual(['Choose a payee', 'Acme Plumbing', 'Bright Roofing']);
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.errors.payee, L.errors.invoiceNumber, L.errors.amount, L.errors.invoiceDate]);
  await page.fillBill(FORM);
  for (const bad of ['0', '-5', '']) {
    await page.field('amount').fill(bad);
    await page.submitButton().click();
    await expect.poll(() => page.getFieldErrors(), `amount "${bad}"`).toEqual([L.errors.amount]);
  }
  expect(api.writes).toEqual([]);
});

test('PSBL009 - Verify that a valid bill is posted with trimmed values and nulls for blank optional fields', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS, () => ({ data: makeBill({ publicId: 'new' }) }));
  await page.open();
  await page.openEnterBill();
  await page.fillBill({ ...FORM, invoiceNumber: '  A-77 ' });
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.entered);
  await page.openEnterBill();
  await expect(page.field('invoiceNumber')).toHaveValue('');
  await page.fillBill({ ...FORM, dueDate: '2027-01-14', description: ' Pipes ' });
  await page.submitButton().click();
  await page.verifyModalClosed();
  const body = { payeePublicId: 'p1', invoiceNumber: 'A-77', amount: 1250.75, invoiceDate: '2026-12-15', dueDate: null, description: null };
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([
    ['POST', '/bills', body], ['POST', '/bills', { ...body, dueDate: '2027-01-14', description: 'Pipes' }],
  ]);
  await expect.poll(() => api.gets('/bills').length).toBe(3);
});

test('PSBL010 - Verify the warning toast when the entered bill is flagged as a possible duplicate', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS, () => ({ data: makeBill({ publicId: 'new', duplicateMatch: 'Exact', duplicateReason: 'Same invoice number as A-77.' }) }));
  await page.open();
  await page.openEnterBill();
  await page.fillBill(FORM);
  await page.submitButton().click();
  await page.verifyToast(`${L.toasts.flagged} Same invoice number as A-77.`);
});

test('PSBL011 - Verify that a failed Enter Bill keeps the form open and shows the error', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  await page.mockPayouts(GETS, () => ++n === 1 ? { status: 400, message: 'Invoice date is in the future.' } : { status: 500 });
  await page.open();
  await page.openEnterBill();
  await page.fillBill(FORM);
  await page.submitButton().click();
  await page.verifyToast('Invoice date is in the future.');
  await expect(page.field('invoiceNumber')).toHaveValue(FORM.invoiceNumber);
  await page.submitButton().click();
  await page.verifyToast(L.toasts.enterFailed);
});

// ── Upload CSV ──────────────────────────────────────────────────────────────

test('PSBL012 - Verify that Upload stays disabled until a file is chosen, and the dialog explains the columns', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openUpload();
  await expect(page.modalTitle()).toHaveText('Upload Bills');
  await expect(page.modal().locator('strong')).toHaveText(['PayeeName, InvoiceNumber, Amount, InvoiceDate', 'DueDate', 'Description']);
  await expect(page.modal().locator(L.csvInput)).toHaveAttribute('accept', '.csv,text/csv');
  await expect(page.modalButton('Upload')).toBeDisabled();
  await page.chooseCsv('bills.csv', CSV);
  await expect(page.modalButton('Upload')).toBeEnabled();
  await page.modalButton('Close').click();
  await page.verifyModalClosed();
  expect(api.writes).toEqual([]);
});

test('PSBL013 - Verify a successful upload: summary, per-row results and the list reload', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS, () => ({ data: { imported: true, importedCount: 2, flaggedCount: 1, rejectedCount: 0, rows: [
    { rowNumber: 2, payeeName: 'Acme Plumbing', invoiceNumber: 'C-1', outcome: 'Imported', message: '' },
    { rowNumber: 3, payeeName: 'Acme Plumbing', invoiceNumber: 'C-2', outcome: 'ImportedPossibleDuplicate', message: 'Looks like C-1.' },
  ] } }));
  await page.open();
  await page.openUpload();
  await page.chooseCsv('bills.csv', CSV);
  await page.modalButton('Upload').click();
  await expect(page.modal().locator(L.csvAlert)).toHaveText('2 bills entered, 1 flagged as a possible duplicate.');
  await expect(page.modal().locator(L.csvAlert)).toContainClass('alert-success');
  expect(await page.getHeaders(page.modal().locator('table'))).toEqual(L.csvHeaders);
  expect(await page.getRows(page.modal().locator('table'))).toEqual([
    ['2', 'Acme Plumbing', 'C-1', 'Entered', ''], ['3', 'Acme Plumbing', 'C-2', 'Entered, possible duplicate', 'Looks like C-1.'],
  ]);
  expect(api.writes[0]).toMatchObject({ method: 'POST', path: '/bills/import' });
  expect(api.writes[0].contentType).toContain('multipart/form-data');
  await expect.poll(() => api.gets('/bills').length).toBe(2);
});

test('PSBL014 - Verify that a file with bad rows enters nothing, says why, and clears when another file is chosen', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS, () => ({ data: { imported: false, importedCount: 0, flaggedCount: 0, rejectedCount: 1, rows: [
    { rowNumber: 2, payeeName: 'Nobody', invoiceNumber: 'C-1', outcome: 'Rejected', message: 'No payee with this name.' },
    { rowNumber: 3, payeeName: 'Acme Plumbing', invoiceNumber: 'C-2', outcome: 'NotImported', message: '' },
  ] } }));
  await page.open();
  await page.openUpload();
  await page.chooseCsv('bad.csv', CSV);
  await page.modalButton('Upload').click();
  await expect(page.modal().locator(L.csvAlert)).toHaveText('Nothing was entered. 1 row needs fixing; correct the file and upload it again.');
  await expect(page.modal().locator(L.csvAlert)).toContainClass('alert-danger');
  expect((await page.getRows(page.modal().locator('table'))).map(r => r[3])).toEqual(['Needs fixing', 'Not entered']);
  expect(api.gets('/bills')).toHaveLength(1);
  await page.chooseCsv('fixed.csv', CSV);
  await expect(page.modal().locator(L.csvAlert)).toHaveCount(0);
});

test('PSBL015 - Verify the error toast when the upload itself fails', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  await page.mockPayouts(GETS, () => ++n === 1 ? { status: 400, message: 'The file has more than 500 bills.' } : { status: 500 });
  await page.open();
  await page.openUpload();
  await page.chooseCsv('big.csv', CSV);
  await page.modalButton('Upload').click();
  await page.verifyToast('The file has more than 500 bills.');
  await page.modalButton('Upload').click();
  await page.verifyToast(L.toasts.uploadFailed);
});

// ── Cancel a bill ───────────────────────────────────────────────────────────

test('PSBL016 - Verify that cancelling a bill needs a reason, "Keep Bill" sends nothing, and the reason is posted', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.cancelButton('INV-b0').click();
  await expect(page.modalTitle()).toHaveText('Cancel bill INV-b0');
  await expect(page.modal()).toContainText('Acme Plumbing, $1,000.50. A cancelled bill will not be paid and cannot be brought back; enter it again if it is needed after all.');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.reasonError]);
  await page.modalButton('Keep Bill').click();
  await page.verifyModalClosed();
  expect(api.writes).toEqual([]);
  await page.cancelButton('INV-b0').click();
  await page.modal().locator(L.cancelReason).fill(' Entered twice ');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.cancelled);
  expect(api.writes[0]).toMatchObject({ method: 'POST', path: '/bills/b0/cancel', body: { reason: 'Entered twice' } });
});

test('PSBL017 - Verify that a cancel reason of only spaces is refused', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known gap: spaces pass "required", then are trimmed, so the cancel is sent with reason: "".
  test.fail();
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.cancelButton('INV-b0').click();
  await page.modal().locator(L.cancelReason).fill('   ');
  await page.submitButton().click();
  await page.waitForTime(1000);
  expect(api.writes).toEqual([]);
});
