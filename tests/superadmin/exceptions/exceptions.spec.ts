import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { ExceptionsPage } from '../../../Pages/superadmin/exceptions/ExceptionsPage';
import { Batch, makeBatch } from '../../../Pages/superadmin/batches/BatchesPage';
import { makeBill } from '../../../Pages/superadmin/bills/BillsPage';
import { PEOPLE, mdyTime } from '../../../Pages/superadmin/PayoutsPage';
import { PayoutsLocators as P } from '../../../locators/superadmin/PayoutsLocators';
import { ExceptionsLocators as L } from '../../../locators/superadmin/exceptions/ExceptionsLocators';
import config from '../../../config';

// Payouts > Exceptions (/payouts/exceptions). Written 2026-12-30.
// "Send it again" could pay a batch twice, so every write is mocked; only PSEX001-002 read the real API.

const UNKNOWN = makeBatch({ publicId: 'unk', status: 'SubmissionUnknown', payoutCount: 3, totalAmount: 900, lastError: 'No reply from the rail.' });
const BATCHES = [UNKNOWN, makeBatch({ publicId: 'fail', status: 'Failed', lastError: 'Rejected by the rail.' }), makeBatch({ publicId: 'sent', status: 'Submitted', lastError: 'Status check timed out.' })];
const BILLS = [makeBill({ publicId: 'e1', status: 'Exception', amount: 75, paymentFailureReason: 'Bad address' }), makeBill({ publicId: 'e2', status: 'Exception' })];
const GETS = { '/people': { data: PEOPLE }, '/batches': { data: BATCHES }, '/bills': { data: BILLS } };

let orgReady = false;
async function setup(sharedPage: any): Promise<ExceptionsPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new ExceptionsPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new ExceptionsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

test('PSEX001 - Verify that Exceptions opens from the Payouts menu with its title, breadcrumb and both sections', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  await expect(page.root().locator('.card-title')).toHaveText(L.cardTitles);
  expect(await page.getHeaders(page.batchTable())).toEqual(L.batchHeaders);
  expect(await page.getHeaders(page.billTable())).toEqual(L.billHeaders);
});

test('PSEX002 - Verify that the page asks only for problem batches and bills, and lists what the API returns', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts();
  const response = await page.openLive('/batches');
  expect(response.status()).toBe(200);
  const batches: Batch[] = (await response.json()).data ?? [];
  expect(Object.fromEntries(api.gets('/batches')[0])).toEqual({ needsAttention: 'true' });
  expect(Object.fromEntries(api.gets('/bills')[0])).toEqual({ status: 'Exception' });
  const rows = await page.getRows(page.batchTable());
  if (!batches.length) return expect(rows).toEqual([[L.noBatches]]);
  expect(rows.map(r => r[1])).toEqual(batches.map(b => P.batchStatus[b.status].text));
});

test('PSEX003 - Verify the batch rows, and that Decide is offered only when sending could not be confirmed', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  const built = mdyTime(UNKNOWN.createdUtc);
  expect(await page.getRows(page.batchTable())).toEqual([
    [built, 'Sending not confirmed', '3', '$900.00', 'No reply from the rail.', 'Decide'],
    [built, 'Failed', '1', '$100.00', 'Rejected by the rail.', ''],
    [built, 'Sent', '1', '$100.00', 'Status check timed out.', ''],
  ]);
});

test('PSEX004 - Verify the Decide dialog: three options with help, and the reference asked only for "received it"', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  await page.openDecide('Sending not confirmed');
  await expect(page.modalTitle()).toHaveText('Decide: batch of 3 payments, $900.00');
  await expect(page.modal()).toContainText('No reply from the rail.');
  const labels = page.modal().locator('.form-check-label');
  for (const [i, r] of L.resolutions.entries()) {
    await expect(labels.nth(i)).toContainText(r.label);
    await expect(labels.nth(i)).toContainText(r.help);
  }
  await expect(page.resolution(0)).toBeChecked();
  await expect(page.reference()).toBeVisible();
  for (const i of [1, 2]) {
    await page.resolution(i).check();
    await expect(page.reference(), L.resolutions[i].label).toHaveCount(0);
  }
});

test('PSEX005 - Verify that "received it" needs a reference and a reason, and posts both trimmed', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openDecide('Sending not confirmed');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.referenceError, L.reasonError]);
  expect(api.writes).toEqual([]);
  await page.reference().fill(' DLX-555 ');
  await page.modal().locator(L.resolutionReason).fill(' Called support ');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.decided);
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([
    ['POST', '/batches/unk/submission-resolution', { resolution: 'ConfirmReceived', railBatchReference: 'DLX-555', reason: 'Called support' }],
  ]);
  await expect.poll(() => api.gets('/batches').length).toBe(2);
});

test('PSEX006 - Verify that "Send it again" and "Abandon it" post no reference, even one typed earlier', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  for (const i of [1, 2]) {
    await page.openDecide('Sending not confirmed');
    await page.reference().fill('typed-then-changed');
    await page.resolution(i).check();
    await page.modal().locator(L.resolutionReason).fill('Rail has no record');
    await page.submitButton().click();
    await page.verifyModalClosed();
    await page.waitForLoaded();
  }
  expect(api.writes.map(w => w.body)).toEqual([
    { resolution: 'SendAgain', railBatchReference: null, reason: 'Rail has no record' },
    { resolution: 'Abandon', railBatchReference: null, reason: 'Rail has no record' },
  ]);
});

test('PSEX007 - Verify the bill rows with their payment failure reason', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  expect(await page.getRows(page.billTable())).toEqual([
    ['Acme Plumbing', 'INV-e1 Payment rejected: Bad address', '$75.00', 'Reopen Cancel'],
    ['Acme Plumbing', 'INV-e2', '$100.00', 'Reopen Cancel'],
  ]);
  await expect(page.billTable().locator(P.paymentRejected)).toHaveCount(1);
});

test('PSEX008 - Verify that reopening a bill explains re-approval, needs a reason and posts it', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openBill('INV-e1', 'Reopen');
  await expect(page.modalTitle()).toHaveText('Reopen bill INV-e1');
  await expect(page.modal()).toContainText('Acme Plumbing, $75.00.');
  await expect(page.modal()).toContainText(L.reopenText);
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.reasonError]);
  await page.modal().locator(L.billReason).fill(' Address fixed ');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.reopened);
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([['POST', '/bills/e1/reopen', { reason: 'Address fixed' }]]);
});

test('PSEX009 - Verify that cancelling a bill warns it cannot be undone, Close sends nothing, and the reason is posted', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openBill('INV-e2', 'Cancel');
  await expect(page.modal()).toContainText(L.cancelText);
  await expect(page.submitButton()).toHaveText('Cancel Bill');
  await page.modalButton('Close').click();
  await page.verifyModalClosed();
  expect(api.writes).toEqual([]);
  await page.openBill('INV-e2', 'Cancel');
  await page.modal().locator(L.billReason).fill('Paid by card');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.cancelled);
  expect(api.writes.map(w => [w.path, w.body])).toEqual([['/bills/e2/cancel', { reason: 'Paid by card' }]]);
});

test('PSEX010 - Verify the empty sections, the load-error toast and a failed decision', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ '/people': { data: PEOPLE }, '/batches': (_q, call) => call === 1 ? { data: [] } : call === 2 ? { status: 500 } : { data: BATCHES }, '/bills': { data: [] } }, () => ({ status: 500 }));
  await page.open();
  expect(await page.getRows(page.batchTable())).toEqual([[L.noBatches]]);
  expect(await page.getRows(page.billTable())).toEqual([[L.noBills]]);
  await page.open();
  await page.verifyToast(L.toasts.loadFailed);
  await page.open();
  await page.openDecide('Sending not confirmed');
  await page.resolution(2).check();
  await page.modal().locator(L.resolutionReason).fill('Gone');
  await page.submitButton().click();
  await page.verifyToast(L.toasts.saveFailed);
  await expect(page.modalTitle()).toBeVisible();
});

test('PSEX011 - Verify that a reference of only spaces is refused', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known gap: spaces pass "required", then are trimmed, so the batch is confirmed with reference "".
  test.fail();
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openDecide('Sending not confirmed');
  await page.reference().fill('   ');
  await page.modal().locator(L.resolutionReason).fill('Called support');
  await page.submitButton().click();
  await page.waitForTime(1000);
  expect(api.writes).toEqual([]);
});
