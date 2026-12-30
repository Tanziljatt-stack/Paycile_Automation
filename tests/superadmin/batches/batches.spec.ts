import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { BatchesPage, Batch, makeBatch } from '../../../Pages/superadmin/batches/BatchesPage';
import { Bill, makeBill } from '../../../Pages/superadmin/bills/BillsPage';
import { PEOPLE, usd, mdy, mdyTime } from '../../../Pages/superadmin/PayoutsPage';
import { PayoutsLocators as P } from '../../../locators/superadmin/PayoutsLocators';
import { BatchesLocators as L } from '../../../locators/superadmin/batches/BatchesLocators';
import config from '../../../config';

// Payouts > Batches (/payouts/batches). Written 2026-12-30.
// Releasing a batch prints and mails real checks, so every write is mocked; only PSBT001-002 read
// the real API.

const READY = [
  makeBill({ publicId: 'r1', status: 'Approved', amount: 100.25, dueDate: '2027-01-15' }),
  makeBill({ publicId: 'r2', status: 'Approved', amount: 50 }),
  makeBill({ publicId: 'dup', status: 'Approved', duplicateMatch: 'Exact' }),
  makeBill({ publicId: 'hold', status: 'Approved', payeeStatus: 'OnHold' }),
  makeBill({ publicId: 'unver', status: 'Approved', payeeStatus: 'PendingVerification' }),
];
const PAYOUTS = [
  { publicId: 'pay1', payeeName: 'Acme Plumbing', checkNumber: null, amount: 150.25, status: 'Created', bills: [{ invoiceNumber: 'INV-r1', amountApplied: 100.25 }, { invoiceNumber: 'INV-r2', amountApplied: 50 }] },
];
const DRAFT = makeBatch({ publicId: 'draft', totalAmount: 150.25, payouts: PAYOUTS });
const SENT = makeBatch({ publicId: 'sent', status: 'Submitted', payoutCount: 1, releasedUtc: '2026-12-11T18:00:00Z', releasedByUserId: 12, paymentDate: '2026-12-14',
  payouts: [{ ...PAYOUTS[0], checkNumber: '1042', status: 'Submitted' }] });
const GETS = {
  '/people': { data: PEOPLE }, '/bills': { data: READY }, '/batches': { data: [DRAFT, SENT] },
  '/batches/draft': { data: DRAFT }, '/batches/sent': { data: SENT },
};
const step = (kind: string, detail: string | null = null, userId: number | null = null) => ({ kind, detail, userId, occurredUtc: '2026-12-11T18:00:00Z' });

let orgReady = false;
async function setup(sharedPage: any): Promise<BatchesPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new BatchesPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new BatchesPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

// ── Layout and lists ────────────────────────────────────────────────────────

test('PSBT001 - Verify that Batches opens from the Payouts menu with its title, breadcrumb and both sections', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  await expect(page.root().locator('.card-title')).toHaveText(L.cardTitles);
  expect(await page.getHeaders(page.readyTable())).toEqual(L.readyHeaders);
  expect(await page.getHeaders(page.batchTable())).toEqual(L.batchHeaders);
  await expect(page.buildButton()).toBeDisabled();
});

test('PSBT002 - Verify that both tables match the API: approved bills and batches', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts();
  const billsReply = sharedPage.waitForResponse(r => r.request().method() === 'GET' && new URL(r.url()).pathname.endsWith('/payouts/bills'));
  const batches: Batch[] = (await (await page.openLive('/batches')).json()).data ?? [];
  const bills: Bill[] = (await (await billsReply).json()).data ?? [];
  expect(api.gets('/bills')[0].get('status')).toBe('Approved');
  const billRows = await page.getRows(page.readyTable());
  const batchRows = await page.getRows(page.batchTable());
  expect(billRows).toHaveLength(bills.length || 1);
  expect(batchRows).toHaveLength(batches.length || 1);
  if (!bills.length) expect(billRows).toEqual([[L.noBills]]);
  if (!batches.length) expect(batchRows).toEqual([[L.noBatches]]);
  bills.forEach((b, i) => expect([billRows[i][1], billRows[i][3]], b.publicId).toEqual([b.payeeName, usd(b.amount)]));
  batches.forEach((b, i) => expect([batchRows[i][2], batchRows[i][3]], b.publicId).toEqual([String(b.payoutCount), usd(b.totalAmount)]));
});

test('PSBT003 - Verify that bills that cannot be paid yet are disabled and say why', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  expect(await page.getRows(page.readyTable())).toEqual([
    ['', 'Acme Plumbing', 'INV-r1', '$100.25', '01/15/2027'],
    ['', 'Acme Plumbing', 'INV-r2', '$50.00', ''],
    ['', 'Acme Plumbing', `INV-dup ${L.blocked.duplicate}`, '$100.00', ''],
    ['', 'Acme Plumbing', `INV-hold ${L.blocked.onHold}`, '$100.00', ''],
    ['', 'Acme Plumbing', `INV-unver ${L.blocked.unverified}`, '$100.00', ''],
  ]);
  for (const id of ['r1', 'r2']) await expect(page.billCheckbox(`INV-${id}`)).toBeEnabled();
  for (const id of ['dup', 'hold', 'unver']) await expect(page.billCheckbox(`INV-${id}`)).toBeDisabled();
});

test('PSBT004 - Verify the batch list: every status badge, "Needs attention", who built and who released it', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const list = Object.keys(P.batchStatus).map((status, i) => makeBatch({ publicId: `s${i}`, status, needsAttention: status === 'Failed', ...(status === 'Draft' ? {} : { releasedUtc: SENT.releasedUtc, releasedByUserId: 12 }) }));
  await page.mockPayouts({ ...GETS, '/batches': { data: list } });
  await page.open();
  const rows = await page.getRows(page.batchTable());
  for (const [i, b] of list.entries()) {
    const s = P.batchStatus[b.status];
    expect(rows[i], b.status).toEqual([`${mdyTime(b.createdUtc)} by Ena Entry`, b.status === 'Failed' ? 'FailedNeeds attention' : s.text, '1', '$100.00',
      b.releasedUtc ? `${mdy(b.releasedUtc)} by Vic Verifier` : '', 'View']);
    await expect(page.batchTable().locator('tbody tr').nth(i).locator('.badge').first()).toContainClass(s.badge);
  }
});

test('PSBT005 - Verify the empty tables and the load-error toast', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ '/people': { data: PEOPLE }, '/bills': { data: [] }, '/batches': (_q, call) => call === 1 ? { data: [] } : { status: 500 } });
  await page.open();
  expect(await page.getRows(page.readyTable())).toEqual([[L.noBills]]);
  expect(await page.getRows(page.batchTable())).toEqual([[L.noBatches]]);
  await page.open();
  await page.verifyToast(L.toasts.loadFailed);
});

// ── Build ───────────────────────────────────────────────────────────────────

test('PSBT006 - Verify that the selection shows a running count and total, and Build Batch needs a selection', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  await expect(page.buildButton()).toBeDisabled();
  await page.billCheckbox('INV-r1').check();
  await expect(page.root()).toContainText('1 selected, $100.25');
  await page.billCheckbox('INV-r2').check();
  await expect(page.root()).toContainText('2 selected, $150.25');
  await expect(page.buildButton()).toBeEnabled();
  await page.billCheckbox('INV-r1').uncheck();
  await page.billCheckbox('INV-r2').uncheck();
  await expect(page.root()).not.toContainText('selected,');
  await expect(page.buildButton()).toBeDisabled();
});

test('PSBT007 - Verify that Build Batch posts the selected bills and opens the new draft for review', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS, () => ({ data: DRAFT }));
  await page.open();
  await page.billCheckbox('INV-r1').check();
  await page.billCheckbox('INV-r2').check();
  await page.buildButton().click();
  await expect(page.modalTitle()).toContainText('Batch of 1 payment, $150.25');
  await page.verifyToast(L.toasts.built);
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([['POST', '/batches', { billPublicIds: ['r1', 'r2'] }]]);
  await page.modalButton('Close').click();
  await page.verifyModalClosed();
  await expect(page.billCheckbox('INV-r1')).not.toBeChecked();
});

test('PSBT008 - Verify that a failed build keeps the selection and shows the error', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  await page.mockPayouts(GETS, () => ++n === 1 ? { status: 409, message: 'INV-r1 is already in a batch.' } : { status: 500 });
  await page.open();
  await page.billCheckbox('INV-r1').check();
  await page.buildButton().click();
  await page.verifyToast('INV-r1 is already in a batch.');
  await expect(page.billCheckbox('INV-r1')).toBeChecked();
  await page.buildButton().click();
  await page.verifyToast(L.toasts.updateFailed);
});

// ── Batch details, release, cancel ──────────────────────────────────────────

test('PSBT009 - Verify the details of a draft and of a sent batch', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/batches/sent': { data: { ...SENT, lastError: 'Status check timed out.' } } });
  await page.open();
  await page.view(0);
  await expect(page.modalTitle().locator('.badge')).toHaveText('Draft');
  expect(await page.getHeaders(page.detailTable())).toEqual(L.detailHeaders);
  expect(await page.getRows(page.detailTable())).toEqual([['Acme Plumbing', 'Assigned at release', 'INV-r1 ($100.25) INV-r2 ($50.00)', '$150.25', 'CreatedHistory']]);
  await expect(page.modal()).toContainText(L.releaseText);
  await page.modalButton('Close').click();
  await page.verifyModalClosed();

  await page.view(1);
  await expect(page.modal().locator(L.error)).toHaveText('Status check timed out.');
  await expect(page.modal()).toContainText('Payment date 12/14/2026.');
  expect((await page.getRows(page.detailTable()))[0][1]).toBe('1042');
  await expect(page.modalButton('Release for Payment')).toHaveCount(0);
  await expect(page.modalButton('Cancel Batch')).toHaveCount(0);
});

test('PSBT010 - Verify that Release for Payment posts once, then the dialog shows the released batch', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS, () => ({ data: { ...DRAFT, status: 'Released', payouts: [{ ...PAYOUTS[0], checkNumber: '1043', status: 'Released' }] }, delayMs: 1500 }));
  await page.open();
  await page.view(0);
  await page.modalButton('Release for Payment').click();
  await expect(page.modalButton('Working...')).toBeDisabled();
  await expect(page.modalButton('Cancel Batch')).toBeDisabled();
  await page.verifyToast(L.toasts.released);
  expect(api.writes.map(w => [w.method, w.path])).toEqual([['POST', '/batches/draft/release']]);
  await expect(page.modalTitle().locator('.badge')).toHaveText('Released');
  await expect(page.detailTable()).toContainText('1043');
  await expect(page.modalButton('Release for Payment')).toHaveCount(0);
});

test('PSBT011 - Verify that a user who may not release sees the reason and no Release button', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/batches/draft': (_q, call) => ({ data: { ...DRAFT, canCurrentUserRelease: false, cannotReleaseReason: call === 1 ? 'You approved a bill in this batch.' : null } }) });
  await page.open();
  for (const reason of ['You approved a bill in this batch.', 'Releasing a batch needs the release permission.']) {
    await page.view(0);
    await expect(page.modal()).toContainText(reason);
    await expect(page.modal()).not.toContainText(L.releaseText);
    await expect(page.modalButton('Release for Payment')).toHaveCount(0);
    await expect(page.modalButton('Cancel Batch')).toBeVisible();
    await page.modalButton('Close').click();
    await page.verifyModalClosed();
  }
});

test('PSBT012 - Verify that Cancel Batch posts and closes the dialog, and a failure keeps it open', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  const api = await page.mockPayouts(GETS, () => ++n === 1 ? { status: 500 } : { data: null });
  await page.open();
  await page.view(0);
  await page.modalButton('Cancel Batch').click();
  await page.verifyToast(L.toasts.updateFailed);
  await page.modalButton('Cancel Batch').click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.cancelled);
  expect(api.writes.map(w => w.path)).toEqual(['/batches/draft/cancel', '/batches/draft/cancel']);
});

test('PSBT013 - Verify the error toast when a batch\'s details cannot be loaded', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/batches/draft': { status: 404 } });
  await page.open();
  await page.batchTable().getByRole('button', { name: 'View', exact: true }).first().click();
  await page.verifyToast(L.toasts.openFailed);
  await page.verifyModalClosed();
});

// ── Payment history ─────────────────────────────────────────────────────────

test('PSBT014 - Verify a payment\'s history steps, the roadmap step, and Hide history', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/payments/pay1/timeline': { data: { railCode: 'DPN', steps: [step('Entered', null, 11), step('Approved', 'Checked', 12), step('Released', null, 12), step('Sent'), step('Completed')] } } });
  await page.open();
  await page.view(1);
  await page.modal().getByRole('button', { name: 'History', exact: true }).click();
  const when = mdyTime('2026-12-11T18:00:00Z');
  await expect.poll(async () => (await page.timeline().locator(L.recordedStep).allInnerTexts()).map(t => t.replace(/\s+/g, ' ').trim())).toEqual([
    `Entered by Ena Entry ${when}`, `Approved by Vic Verifier Checked ${when}`, `Released for payment by Vic Verifier ${when}`, `Sent to Deluxe ${when}`, `Completed by Deluxe ${when}`,
  ]);
  await expect(page.timeline().locator(L.roadmapStep)).toHaveText('Cashed — needs bank data (roadmap)');
  await page.modal().getByRole('button', { name: 'Hide history', exact: true }).click();
  await expect(page.timeline()).toHaveCount(0);
});

test('PSBT015 - Verify the history of a rejected payment, and its load failure', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/payments/pay1/timeline': (_q, call) => call === 1
    ? { data: { railCode: 'XYZ', steps: [step('Sent'), step('Rejected', 'Bad address'), step('Reopened'), step('ReplacedBy', 'Check 1050')] } } : { status: 500 } });
  await page.open();
  await page.view(1);
  const history = page.modal().getByRole('button', { name: /history/i });
  await history.click();
  const steps = page.timeline().locator(L.recordedStep);
  await expect(steps).toHaveCount(4);
  await expect(steps.nth(0)).toContainText('Sent to the payment service');
  await expect(steps.nth(1)).toContainText('Rejected by the payment service');
  await expect(steps.nth(1)).toContainText('Bad address');
  await expect(steps.nth(3)).toContainText('Replaced by check 1050');
  await expect(page.timeline().locator(L.roadmapStep)).toHaveCount(0);
  await history.click();
  await history.click();
  await expect(page.timeline()).toHaveText(L.timelineFailed);
});
