import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { ApprovalsPage, makeApproval } from '../../../Pages/superadmin/approvals/ApprovalsPage';
import { Bill, makeBill } from '../../../Pages/superadmin/bills/BillsPage';
import { PEOPLE, mdy } from '../../../Pages/superadmin/PayoutsPage';
import { PayoutsLocators as P } from '../../../locators/superadmin/PayoutsLocators';
import { ApprovalsLocators as L } from '../../../locators/superadmin/approvals/ApprovalsLocators';
import config from '../../../config';

// Payouts > Approvals (/payouts/approvals). Written 2026-12-30.
// The page lists PendingApproval bills plus Approved ones still flagged as duplicates, and reads
// each one's approvals. Every write is mocked; only PSAP001-002 read the real API.

const DUP = { duplicateMatch: 'Near' as const, duplicateReason: 'Same payee and amount as INV-9.' };
const PENDING = [makeBill({ publicId: 'open', amount: 2500 }), makeBill({ publicId: 'own' })];
const APPROVED = [makeBill({ publicId: 'flag', status: 'Approved', ...DUP }), makeBill({ publicId: 'plain', status: 'Approved' }),
  makeBill({ publicId: 'cleared', status: 'Approved', ...DUP, duplicateOverrideApproved: true })];
const WHEN = '2026-12-12T18:00:00Z';
const GETS = {
  '/people': { data: PEOPLE },
  '/bills': (q: URLSearchParams) => ({ data: q.get('status') === 'PendingApproval' ? PENDING : APPROVED }),
  '/bills/open/approvals': { data: makeApproval({ approvalCount: 1, requiredApprovals: 2,
    decisions: [{ subject: 'Bill', decision: 'Approved', decidedByUserId: 12, decidedUtc: WHEN, note: 'Checked' }] }) },
  '/bills/own/approvals': { data: makeApproval({ canCurrentUserApprove: false, cannotApproveReason: 'You entered this bill.' }) },
  '/bills/flag/approvals': { data: makeApproval({ status: 'Approved', approvalCount: 1, canCurrentUserApproveDuplicate: true }) },
};

let orgReady = false;
async function setup(sharedPage: any): Promise<ApprovalsPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new ApprovalsPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new ApprovalsPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

test('PSAP001 - Verify that Approvals opens from the Payouts menu with its title, breadcrumb, intro and table', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  expect(await page.getHeaders()).toEqual(L.headers);
});

test('PSAP002 - Verify that the list holds every pending bill plus the approved ones still flagged', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  const bills: Record<string, Bill[]> = {};
  const collect = async (r: any) => {
    const url = new URL(r.url());
    if (r.request().method() === 'GET' && url.pathname.endsWith('/payouts/bills') && r.ok()) bills[url.searchParams.get('status')!] = (await r.json()).data ?? [];
  };
  sharedPage.on('response', collect);
  try {
    await page.open();
    await expect.poll(() => Object.keys(bills).sort()).toEqual(['Approved', 'PendingApproval']);
  } finally { sharedPage.off('response', collect); }
  const expected = [...bills.PendingApproval, ...bills.Approved.filter(b => b.duplicateMatch !== 'None' && !b.duplicateOverrideApproved)];
  const rows = await page.getRows();
  if (!expected.length) return expect(rows).toEqual([[L.empty]]);
  expect(rows).toHaveLength(expected.length);
  expected.forEach((b, i) => expect(rows[i][1], b.publicId).toContain(b.invoiceNumber));
});

test('PSAP003 - Verify the rows: who entered the bill, approval progress, decision history and allowed actions', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  expect(await page.getRows()).toEqual([
    ['Acme Plumbing Entered by Ena Entry', 'INV-open 12/01/2026', '$2,500.00', `1 of 2 Approved by Vic Verifier, ${mdy(WHEN)}: Checked`, 'No', 'Approve Reject'],
    ['Acme Plumbing Entered by Ena Entry', 'INV-own 12/01/2026', '$100.00', '0 of 1', 'No', 'You entered this bill. Reject'],
    ['Acme Plumbing Entered by Ena Entry', 'INV-flag 12/01/2026', '$100.00', '1 of 1', `Possible duplicate ${DUP.duplicateReason}`, L.clearFlag],
  ]);
  expect(api.gets('/bills').map(q => q.get('status')).sort()).toEqual(['Approved', 'PendingApproval']);
});

test('PSAP004 - Verify how rejected and duplicate-flag decisions read in the history, and the "Already paid" line', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS,
    '/bills': q => ({ data: q.get('status') === 'PendingApproval' ? [makeBill({ publicId: 'open', ...DUP, alreadyPaidUtc: WHEN, alreadyPaidCheckNumber: '1042' })] : [] }),
    '/bills/open/approvals': { data: makeApproval({ decisions: [
      { subject: 'DuplicateOverride', decision: 'Approved', decidedByUserId: 12, decidedUtc: WHEN, note: null },
      { subject: 'Bill', decision: 'Rejected', decidedByUserId: 11, decidedUtc: WHEN, note: 'No PO' },
    ] }) } });
  await page.open();
  const row = page.row('INV-open');
  await expect(row).toContainText(`Duplicate flag cleared by Vic Verifier, ${mdy(WHEN)}`);
  await expect(row).toContainText(`Rejected by Ena Entry, ${mdy(WHEN)}: No PO`);
  await expect(row.locator(P.alreadyPaid)).toHaveText(`Already paid on check #1042 on ${mdy(WHEN)}`);
  // This user may not clear the flag, so the button is not offered.
  expect(await page.getActions('INV-open')).toEqual(['Approve', 'Reject']);
});

test('PSAP005 - Verify that approving needs no note, posts the approval and reloads the list', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('INV-open', 'Approve');
  await expect(page.modalTitle()).toHaveText('Approve bill INV-open');
  await expect(page.modal()).toContainText('Acme Plumbing, $2,500.00.');
  await expect(page.modal().locator(L.noteLabel)).toHaveText('Note (optional)');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.approved);
  expect(api.writes[0]).toMatchObject({ method: 'POST', path: '/bills/open/approvals', body: { approve: true, note: null } });
  await expect.poll(() => api.gets('/bills').length).toBe(4);
});

test('PSAP006 - Verify that rejecting explains the bill is closed, requires a reason and posts it', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('INV-own', 'Reject');
  await expect(page.modal()).toContainText(L.rejectText);
  await expect(page.modal().locator(L.noteLabel)).toHaveText('Reason');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.reasonError]);
  expect(api.writes).toEqual([]);
  await page.note().fill(' Wrong amount ');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.rejected);
  expect(api.writes[0]).toMatchObject({ path: '/bills/own/approvals', body: { approve: false, note: 'Wrong amount' } });
});

test('PSAP007 - Verify that clearing a duplicate flag requires a reason and posts it to its own endpoint', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('INV-flag', L.clearFlag);
  await expect(page.modalTitle()).toHaveText('Clear duplicate flag on bill INV-flag');
  await expect(page.modal()).toContainText(`${DUP.duplicateReason} ${L.clearText}`);
  await expect(page.submitButton()).toHaveText('Clear Flag');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.reasonError]);
  await page.note().fill('Two separate jobs');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.cleared);
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([['POST', '/bills/flag/duplicate-approval', { reason: 'Two separate jobs' }]]);
});

test('PSAP008 - Verify that Cancel sends nothing and the note is empty when the dialog is reopened', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('INV-open', 'Reject');
  await page.note().fill('Changed my mind');
  await page.modalButton('Cancel').click();
  await page.verifyModalClosed();
  await page.openAction('INV-open', 'Approve');
  await expect(page.note()).toHaveValue('');
  expect(api.writes).toEqual([]);
});

test('PSAP009 - Verify that a failed decision keeps the dialog open and shows the error', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  await page.mockPayouts(GETS, () => ++n === 1 ? { status: 409, message: 'Someone else already decided this bill.' } : { status: 500 });
  await page.open();
  await page.openAction('INV-open', 'Approve');
  await page.submitButton().click();
  await page.verifyToast('Someone else already decided this bill.');
  await expect(page.submitButton()).toBeEnabled();
  await page.submitButton().click();
  await page.verifyToast(L.toasts.decisionFailed);
});

test('PSAP010 - Verify the empty list, and the toast when the bills or one bill\'s approvals fail to load', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ '/people': { data: PEOPLE }, '/bills': { data: [] } });
  await page.open();
  expect(await page.getRows()).toEqual([[L.empty]]);
  await page.removeMocks();
  await page.mockPayouts({ ...GETS, '/bills/own/approvals': { status: 500 } });
  await page.open();
  await page.verifyToast(L.toasts.loadFailed);
});

test('PSAP011 - Verify that a rejection reason of only spaces is refused', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known gap: spaces pass "required", then are trimmed, so the rejection is sent with note: null.
  test.fail();
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('INV-open', 'Reject');
  await page.note().fill('   ');
  await page.submitButton().click();
  await page.waitForTime(1000);
  expect(api.writes).toEqual([]);
});
