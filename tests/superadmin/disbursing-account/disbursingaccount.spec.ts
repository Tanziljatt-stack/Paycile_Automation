import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { DisbursingAccountPage } from '../../../Pages/superadmin/disbursing-account/DisbursingAccountPage';
import { PEOPLE, mdy } from '../../../Pages/superadmin/PayoutsPage';
import { DisbursingAccountLocators as L } from '../../../locators/superadmin/disbursing-account/DisbursingAccountLocators';
import config from '../../../config';

// Payouts > Disbursing Account (/payouts/disbursing-account). Written 2026-12-30.
// This is the bank account checks are drawn on, so every write is mocked and all bank details are
// made up; only PSDA001-002 read the real API.

const WHEN = '2026-12-05T18:00:00Z';
const ACTIVE = {
  payerName: 'Nauman Umer Property', addressLine1: '1 Bank St', addressLine2: 'Unit 3', city: 'Austin', state: 'TX', postalCode: '78701', phone: '512-555-0100',
  bankName: 'First Test Bank', routingNumber: '021000021', accountNumberMasked: '****6789', signatureUrl: 'https://example.com/sig.png',
  enteredByUserId: 11, enteredUtc: WHEN, decidedByUserId: 12, decidedUtc: WHEN, nextCheckNumber: 1042,
};
const PENDING = { ...ACTIVE, addressLine2: null, phone: null, bankName: 'Second Test Bank', accountNumberMasked: '****1111', decidedByUserId: null, decidedUtc: null, nextCheckNumber: 1 };
const state = (s: object) => ({ '/people': { data: PEOPLE }, '/disbursing-account': { data: { active: null, pending: null, canCurrentUserVerify: false, ...s } } });
const FORM = { payerName: 'QA Payer', addressLine1: '5 Test Ln', city: 'Dallas', state: 'TX', postalCode: '75001', bankName: 'Third Test Bank',
  routingNumber: '021000021', accountNumber: '000123456789', signatureUrl: 'https://example.com/s.png' };

let orgReady = false;
async function setup(sharedPage: any): Promise<DisbursingAccountPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new DisbursingAccountPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new DisbursingAccountPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

test('PSDA001 - Verify that Disbursing Account opens from the Payouts menu with its title, breadcrumb and intro', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  await expect(page.manageButton()).toBeVisible();
});

test('PSDA002 - Verify that the page matches the API and never receives or shows a full account number', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  const response = await page.openLive('/disbursing-account');
  expect(response.status()).toBe(200);
  const data = (await response.json()).data ?? {};
  await expect(page.manageButton()).toHaveText(data.active ? 'Change Account' : 'Set Up Account');
  if (!data.active) await expect(page.activeCard()).toContainText(L.noAccount);
  await expect(page.root().locator(L.card)).toHaveCount(data.pending ? 2 : 1);
  for (const [name, card] of [['active', page.activeCard()], ['pending', page.pendingCard()]] as const) {
    if (!data[name]) continue;
    // Not printed on failure: compare booleans, not the values.
    expect(Object.keys(data[name]).includes('accountNumber'), `${name}: full number in the reply`).toBe(false);
    expect(/\d{5,}/.test((await page.getDetails(card))['Account number']), `${name}: more than 4 digits shown`).toBe(false);
  }
});

test('PSDA003 - Verify every detail of the account in use', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(state({ active: ACTIVE }));
  await page.open();
  await expect(page.activeCard().locator('h5')).toHaveText('Account in use Verified');
  expect(await page.getDetails(page.activeCard())).toEqual({
    'Paid in the name of': 'Nauman Umer Property 1 Bank St, Unit 3 Austin, TX 78701 512-555-0100', 'Bank': 'First Test Bank', 'Routing number': '021000021',
    'Account number': '****6789', 'Signature image': ACTIVE.signatureUrl, 'Entered by': `Ena Entry, ${mdy(WHEN)}`, 'Verified by': `Vic Verifier, ${mdy(WHEN)}`, 'Next check number': '1042',
  });
  await expect(page.root().locator(L.card)).toHaveCount(1);
});

test('PSDA004 - Verify the page before any account is set up', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(state({}));
  await page.open();
  await expect(page.activeCard()).toContainText(L.noAccount);
  await expect(page.manageButton()).toHaveText('Set Up Account');
  await page.openForm();
  await expect(page.modalTitle()).toHaveText('Set Up Disbursing Account');
  await expect(page.modal()).not.toContainText(L.staysText);
});

test('PSDA005 - Verify that a pending account is "Not in use", blocks another change, and offers Verify only to someone else', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(state({ active: ACTIVE, pending: PENDING }));
  await page.open();
  await expect(page.pendingCard().locator('h5')).toHaveText('Awaiting verification Not in use');
  expect(await page.getDetails(page.pendingCard())).toMatchObject({ 'Bank': 'Second Test Bank', 'Account number': '****1111' });
  expect(await page.getDetails(page.pendingCard())).not.toHaveProperty('Verified by');
  await expect(page.pendingCard()).toContainText(L.awaiting);
  await expect(page.pendingCard().getByRole('button')).toHaveCount(0);
  await expect(page.manageButton()).toBeDisabled();
  await page.removeMocks();
  await page.mockPayouts(state({ pending: PENDING, canCurrentUserVerify: true }));
  await page.open();
  await expect(page.pendingCard().getByRole('button')).toHaveText(['Verify', 'Reject']);
});

test('PSDA006 - Verify that every field except address line 2, phone and starting check number is required', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({}));
  await page.open();
  await page.openForm();
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual(L.requiredErrors);
  expect(api.writes).toEqual([]);
});

test('PSDA007 - Verify the routing number, account number and signature address formats', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({}), () => ({ status: 500 }));
  await page.open();
  await page.openForm();
  await page.fillForm(FORM);
  for (const [field, bad, error] of [
    ['routingNumber', ['12345678', '0210000211', '02100002a'], L.routingError],
    ['accountNumber', ['123', '123456789012345678', '12AB56'], L.accountError],
    ['signatureUrl', ['http://example.com/s.png', 'example.com/s.png', 'https://'], L.signatureError],
  ] as const) {
    for (const value of bad) {
      await page.field(field).fill(value);
      await page.submitButton().click();
      await expect.poll(() => page.getFieldErrors(), `${field} "${value}"`).toEqual([error]);
    }
    await page.field(field).fill(FORM[field]);
  }
  expect(api.writes).toEqual([]);
});

test('PSDA008 - Verify that setting up an account posts trimmed values and shows it awaiting verification', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({}), () => ({ data: { active: null, pending: PENDING, canCurrentUserVerify: false } }));
  await page.open();
  await page.openForm();
  await page.fillForm({ ...FORM, payerName: ' QA Payer ', startingCheckNumber: '500' });
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.entered);
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([['POST', '/disbursing-account', { ...FORM, addressLine2: null, phone: null, startingCheckNumber: 500 }]]);
  await expect(page.pendingCard()).toContainText('Second Test Bank');
  await expect(page.manageButton()).toBeDisabled();
});

test('PSDA009 - Verify that Change Account is prefilled except for the account number, which must be retyped', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({ active: ACTIVE }));
  await page.open();
  await page.openForm();
  await expect(page.modalTitle()).toHaveText('Change Disbursing Account');
  await expect(page.modal()).toContainText(L.staysText);
  for (const f of ['payerName', 'addressLine1', 'addressLine2', 'city', 'state', 'postalCode', 'phone', 'bankName', 'routingNumber', 'signatureUrl'] as const) {
    await expect(page.field(f), f).toHaveValue(ACTIVE[f]);
  }
  await expect(page.field('accountNumber')).toHaveValue('');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.accountError]);
  expect(api.writes).toEqual([]);
});

test('PSDA010 - Verify that verifying names the bank details, posts the approval and puts the account in use', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({ pending: PENDING, canCurrentUserVerify: true }), () => ({ data: { active: { ...PENDING, decidedByUserId: 12, decidedUtc: WHEN }, pending: null } }));
  await page.open();
  await page.openDecision('Verify');
  await expect(page.modalTitle()).toHaveText('Verify disbursing account');
  await expect(page.modal().locator('strong')).toHaveText('Second Test Bank, routing 021000021, account ****1111');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.verified);
  expect(api.writes.map(w => [w.method, w.path, w.body])).toEqual([['POST', '/disbursing-account/verification', { approve: true, note: null }]]);
  await expect(page.activeCard()).toContainText('Second Test Bank');
  await expect(page.root().locator(L.card)).toHaveCount(1);
});

test('PSDA011 - Verify that rejecting needs a note and leaves the account in use unchanged', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({ active: ACTIVE, pending: PENDING, canCurrentUserVerify: true }), () => ({ data: { active: ACTIVE, pending: null } }));
  await page.open();
  await page.openDecision('Reject');
  await expect(page.modal()).toContainText('The account in use, if any, stays in use.');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.noteError]);
  await page.note().fill('Routing number is wrong');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.rejected);
  expect(api.writes[0].body).toEqual({ approve: false, note: 'Routing number is wrong' });
  await expect(page.activeCard()).toContainText('First Test Bank');
  await expect(page.manageButton()).toBeEnabled();
});

test('PSDA012 - Verify the toasts for a failed load and a failed save, and that Cancel clears the typed values', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  await page.mockPayouts({ ...state({}), '/disbursing-account': (_q, call) => call === 1 ? { status: 500 } : { data: {} } }, () => ++n === 1 ? { status: 400, message: 'Routing number not recognised.' } : { status: 500 });
  await page.open();
  await page.verifyToast(L.toasts.loadFailed);
  await page.open();
  await page.openForm();
  await page.fillForm(FORM);
  await page.submitButton().click();
  await page.verifyToast('Routing number not recognised.');
  await expect(page.field('bankName')).toHaveValue(FORM.bankName);
  await page.submitButton().click();
  await page.verifyToast(L.toasts.updateFailed);
  await page.modalButton('Cancel').click();
  await page.verifyModalClosed();
  await page.openForm();
  await expect(page.field('accountNumber')).toHaveValue('');
});

test('PSDA013 - Verify that a rejection note of only spaces is refused', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known gap: spaces pass "required", then are trimmed, so the rejection is sent with note: null.
  test.fail();
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(state({ pending: PENDING, canCurrentUserVerify: true }));
  await page.open();
  await page.openDecision('Reject');
  await page.note().fill('   ');
  await page.submitButton().click();
  await page.waitForTime(1000);
  expect(api.writes).toEqual([]);
});
