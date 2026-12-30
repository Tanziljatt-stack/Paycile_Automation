import { test, expect } from '../../../fixtures/superadmin/auth';
import { SuperAdminDashboardPage } from '../../../Pages/superadmin/dashboard/DashboardPage';
import { PayeesPage, Payee } from '../../../Pages/superadmin/payees/PayeesPage';
import { PEOPLE } from '../../../Pages/superadmin/PayoutsPage';
import { PayeesLocators as L } from '../../../locators/superadmin/payees/PayeesLocators';
import config from '../../../config';

// Payouts > Payees (/payouts/payees). Written 2026-12-30.
// Every write is mocked (mockPayouts); only PSPY001-002 read the real API.

const payee = (p: Partial<Payee> & { publicId: string; name: string }): Payee => ({
  addressLine1: '10 Main St', addressLine2: null, city: 'Austin', state: 'TX', postalCode: '78701',
  status: 'Active', createdByUserId: 11, canCurrentUserVerify: false, pendingChange: null, ...p,
});
const CHANGE = { name: 'Delta Electric LLC', addressLine1: '99 New Rd', addressLine2: 'Floor 2', city: 'Dallas', state: 'TX', postalCode: '75001' };
const PAYEES: Payee[] = [
  payee({ publicId: 'p-active', name: 'Acme Plumbing', addressLine2: 'Suite 5' }),
  payee({ publicId: 'p-new', name: 'Bright Roofing', status: 'PendingVerification', canCurrentUserVerify: true, createdByUserId: 12 }),
  payee({ publicId: 'p-own', name: 'Cedar Lawn Care', status: 'PendingVerification', createdByUserId: 99 }),
  payee({ publicId: 'p-hold', name: 'Delta Electric', status: 'OnHold', canCurrentUserVerify: true, pendingChange: CHANGE }),
  payee({ publicId: 'p-inactive', name: 'Echo Paving', status: 'Inactive' }),
];
const GETS = { '/people': { data: PEOPLE }, '/payees': { data: PAYEES } };
const NEW = { name: 'Foxtrot Supply', addressLine1: '1 Oak Ave', city: 'Houston', state: 'TX', postalCode: '77001' };

let orgReady = false;
async function setup(sharedPage: any): Promise<PayeesPage> {
  if (!orgReady) {
    await new SuperAdminDashboardPage(sharedPage).switchToOrganization(config.superadminOrgs.readOnlyOrg);
    orgReady = true;
  }
  return new PayeesPage(sharedPage);
}

test.afterEach(async ({ sharedPage }) => {
  const page = new PayeesPage(sharedPage);
  await page.closeModals();
  await page.removeMocks();
});

// ── Layout and list ─────────────────────────────────────────────────────────

test('PSPY001 - Verify that Payees opens from the Payouts menu with its title, breadcrumb, intro, filters and table', { tag: ['@smoke', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  await page.open();
  await page.verifyLayout(L.intro);
  await expect(page.root().getByRole('button', { name: 'Add Payee', exact: true })).toBeVisible();
  await expect(page.root().locator(L.search)).toHaveValue('');
  expect(await page.getOptions(page.root().locator(L.status))).toEqual(L.statusOptions);
  expect(await page.getHeaders()).toEqual(L.headers);
});

test('PSPY002 - Verify that the list shows every payee the API returns, in the same order', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts();
  const response = await page.openLive('/payees');
  expect(response.status()).toBe(200);
  const payees: Payee[] = (await response.json()).data ?? [];
  const rows = await page.getRows();
  if (!payees.length) return expect(rows).toEqual([[L.empty]]);
  expect(rows).toHaveLength(payees.length);
  payees.forEach((p, i) => {
    expect(rows[i][0], p.publicId).toContain(p.name.replace(/\s+/g, ' ').trim());
    expect(rows[i][2], p.publicId).toBe(L.statuses[p.status].text);
  });
});

test('PSPY003 - Verify each status badge, "Added by", the address and the actions offered per status', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts(GETS);
  await page.open();
  expect(await page.getRows()).toEqual([
    ['Acme Plumbing Added by Ena Entry', '10 Main St, Suite 5 Austin, TX 78701', 'Active', 'Change'],
    ['Bright Roofing Added by Vic Verifier', '10 Main St Austin, TX 78701', 'Pending verification', 'Verify Reject'],
    // An id missing from /people falls back to "User <id>".
    ['Cedar Lawn Care Added by User 99', '10 Main St Austin, TX 78701', 'Pending verification', L.awaiting],
    ['Delta Electric Added by Ena Entry', '10 Main St Austin, TX 78701 Proposed: Delta Electric LLC, 99 New Rd, Floor 2, Dallas, TX 75001', 'On hold', 'Verify Reject'],
    ['Echo Paving Added by Ena Entry', '10 Main St Austin, TX 78701', 'Inactive', ''],
  ]);
  for (const p of PAYEES) await expect(page.row(p.name).locator('.badge')).toContainClass(L.statuses[p.status].badge);
});

test('PSPY004 - Verify that search sends the trimmed name on Enter and on the Search button, and nothing when blank', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts({ ...GETS, '/payees': q => ({ data: PAYEES.filter(p => p.name.toLowerCase().includes((q.get('search') ?? '').toLowerCase())) }) });
  await page.open();
  expect(api.gets('/payees')[0].toString()).toBe('');

  await page.root().locator(L.search).fill('  acme ');
  await page.root().locator(L.search).press('Enter');
  await expect(page.table().locator('tbody tr')).toHaveCount(1);
  expect(Object.fromEntries(api.gets('/payees')[1])).toEqual({ search: 'acme' });

  await page.root().locator(L.search).fill('   ');
  await page.root().getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.table().locator('tbody tr')).toHaveCount(PAYEES.length);
  expect(api.gets('/payees')[2].toString()).toBe('');
});

test('PSPY005 - Verify that choosing a status reloads the list at once and keeps the search text', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts({ ...GETS, '/payees': q => ({ data: PAYEES.filter(p => !q.get('status') || p.status === q.get('status')) }) });
  await page.open();
  await page.root().locator(L.search).fill('delta');
  await page.root().locator(L.status).selectOption({ label: 'On hold' });
  await expect(page.table().locator('tbody tr')).toHaveCount(1);
  expect(Object.fromEntries(api.gets('/payees')[1])).toEqual({ status: 'OnHold', search: 'delta' });
  await page.root().locator(L.status).selectOption({ label: 'All' });
  await expect(page.table().locator('tbody tr')).toHaveCount(PAYEES.length);
  expect(Object.fromEntries(api.gets('/payees')[2])).toEqual({ search: 'delta' });
});

test('PSPY006 - Verify the empty list and the load-error toast (API message, or the page\'s own text)', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  await page.mockPayouts({ ...GETS, '/payees': (_q, call) => call === 1 ? { data: [] } : call === 2 ? { status: 500, message: 'Payee store offline.' } : { status: 500 } });
  await page.open();
  expect(await page.getRows()).toEqual([[L.empty]]);
  await page.root().getByRole('button', { name: 'Search', exact: true }).click();
  await page.verifyToast('Payee store offline.');
  await page.root().getByRole('button', { name: 'Search', exact: true }).click();
  await page.verifyToast(L.toasts.loadFailed);
});

// ── Add ─────────────────────────────────────────────────────────────────────

test('PSPY007 - Verify that Add Payee requires everything except Address line 2, and sends nothing while invalid', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAdd();
  await expect(page.modalTitle()).toHaveText('Add Payee');
  await expect.poll(() => page.getFieldErrors()).toEqual([]);
  for (const [f, max] of Object.entries(L.maxLengths)) await expect(page.field(f as keyof typeof L.fields), f).toHaveAttribute('maxlength', max);
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual(L.requiredErrors);
  await page.fillForm({ ...NEW, postalCode: '' });
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual(['ZIP code is required.']);
  expect(api.writes).toEqual([]);
});

test('PSPY008 - Verify that a valid payee is posted, the modal closes, the toast shows and the list reloads', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const added = payee({ publicId: 'p-fox', name: NEW.name, status: 'PendingVerification' });
  const api = await page.mockPayouts({ ...GETS, '/payees': (_q, call) => ({ data: call === 1 ? PAYEES : [...PAYEES, added] }) });
  await page.open();
  await page.openAdd();
  await page.fillForm({ ...NEW, addressLine2: '   ' });
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.added);
  expect(api.writes.map(({ method, path, body }) => ({ method, path, body }))).toEqual([{ method: 'POST', path: '/payees', body: { ...NEW, addressLine2: null } }]);
  await expect(page.row(NEW.name)).toContainText(L.awaiting);
});

test('PSPY009 - Verify that a failed save keeps the form open with its values, and buttons are disabled while saving', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  let n = 0;
  const api = await page.mockPayouts(GETS, () => ++n === 1 ? { status: 409, message: 'This payee already exists.', delayMs: 1500 } : { status: 500 });
  await page.open();
  await page.openAdd();
  await page.fillForm(NEW);
  await page.submitButton().click();
  await expect(page.submitButton()).toHaveText('Saving...');
  await expect(page.submitButton()).toBeDisabled();
  await expect(page.modalButton('Cancel')).toBeDisabled();
  await page.verifyToast('This payee already exists.');
  await expect(page.submitButton()).toHaveText('Add Payee');
  await expect(page.field('name')).toHaveValue(NEW.name);
  await page.submitButton().click();
  await page.verifyToast(L.toasts.saveFailed);
  expect(api.writes).toHaveLength(2);
});

test('PSPY010 - Verify that a payee name of only spaces is rejected', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known gap: "required" accepts spaces, and the name is posted untrimmed ("   ").
  test.fail();
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAdd();
  await page.fillForm({ ...NEW, name: '   ' });
  await page.submitButton().click();
  await page.waitForTime(1000);
  expect(api.writes).toEqual([]);
});

// ── Change, verify, reject ──────────────────────────────────────────────────

test('PSPY011 - Verify that Change is prefilled, warns about the hold, and posts a change request', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('Acme Plumbing', 'Change');
  await expect(page.modalTitle()).toHaveText('Change Acme Plumbing');
  await expect(page.modal()).toContainText(L.holdNote);
  const values = { name: 'Acme Plumbing', addressLine1: '10 Main St', addressLine2: 'Suite 5', city: 'Austin', state: 'TX', postalCode: '78701' };
  for (const [f, v] of Object.entries(values)) await expect(page.field(f as keyof typeof L.fields), f).toHaveValue(v);
  await page.field('addressLine1').fill('20 Main St');
  await expect(page.submitButton()).toHaveText('Request Change');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.changed);
  expect(api.writes[0]).toMatchObject({ method: 'POST', path: '/payees/p-active/changes', body: { ...values, addressLine1: '20 Main St' } });
});

test('PSPY012 - Verify that verifying a new payee shows its details, allows a blank note and posts the approval', { tag: ['@sanity', '@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('Bright Roofing', 'Verify');
  await expect(page.modalTitle()).toHaveText('Verify Bright Roofing');
  await expect(page.modal()).toContainText("Confirm you have checked this payee's name and address:");
  await expect(page.modal().locator('strong')).toHaveText('Bright Roofing, 10 Main St, Austin, TX 78701');
  await expect(page.modal().locator('label')).toHaveText('Note (optional)');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.verified);
  expect(api.writes[0]).toMatchObject({ method: 'POST', path: '/payees/p-new/verification', body: { approve: true, note: null } });
});

test('PSPY013 - Verify that rejecting a pending change shows the proposed details and requires a note', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('Delta Electric', 'Reject');
  await expect(page.modal()).toContainText('The payee keeps its current details. Proposed details being rejected:');
  await expect(page.modal().locator('strong')).toHaveText('Delta Electric LLC, 99 New Rd, Floor 2, Dallas, TX 75001');
  await page.submitButton().click();
  await expect.poll(() => page.getFieldErrors()).toEqual([L.noteError]);
  expect(api.writes).toEqual([]);
  await page.note().fill('  Address does not match the W-9 ');
  await page.submitButton().click();
  await page.verifyModalClosed();
  await page.verifyToast(L.toasts.rejected);
  expect(api.writes[0]).toMatchObject({ path: '/payees/p-hold/verification', body: { approve: false, note: 'Address does not match the W-9' } });
});

test('PSPY014 - Verify that a rejection note of only spaces is refused', { tag: ['@regression'] }, async ({ sharedPage }) => {
  // Known gap: spaces pass "required", then are trimmed, so the rejection is sent with note: null.
  test.fail();
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS);
  await page.open();
  await page.openAction('Bright Roofing', 'Reject');
  await page.note().fill('   ');
  await page.submitButton().click();
  await page.waitForTime(1000);
  expect(api.writes).toEqual([]);
});

test('PSPY015 - Verify that Cancel and the close icon discard the form, and a failed decision keeps the dialog open', { tag: ['@regression'] }, async ({ sharedPage }) => {
  const page = await setup(sharedPage);
  const api = await page.mockPayouts(GETS, () => ({ status: 500 }));
  await page.open();
  await page.openAdd();
  await page.fillForm({ name: 'Discard me' });
  await page.modalButton('Cancel').click();
  await page.verifyModalClosed();
  await page.openAdd();
  await expect(page.field('name')).toHaveValue('');
  await page.modal().locator('.btn-close').click();
  await page.verifyModalClosed();
  expect(api.writes).toEqual([]);
  await page.openAction('Bright Roofing', 'Verify');
  await page.submitButton().click();
  await page.verifyToast(L.toasts.decisionFailed);
  await expect(page.modalTitle()).toBeVisible();
});
