import { Page, Locator, Response, Route, expect } from '@playwright/test';
import { CommonSteps } from '../../common functions/CommonSteps';
import { PayoutsLocators as P } from '../../locators/superadmin/PayoutsLocators';

export type RecordedWrite = { method: string; path: string; body: any; contentType: string };
// A mocked reply: data, or an error status with an optional message.
export type MockReply = { data: unknown; delayMs?: number } | { status: number; message?: string; delayMs?: number };
type GetMock = MockReply | ((params: URLSearchParams, call: number) => MockReply);
export type PayoutsApi = {
  writes: RecordedWrite[];
  // Query strings of the GETs made so far to one path (e.g. '/bills').
  gets: (path: string) => URLSearchParams[];
};

export const PEOPLE = [{ userId: 11, name: 'Ena Entry' }, { userId: 12, name: 'Vic Verifier' }];

// Common parts of the seven Payouts pages. Payouts moves real money (releasing a batch prints and
// mails checks), so NO write may reach the API: mockPayouts() must run before open(), and it
// answers every POST / PUT / PATCH / DELETE under /payouts itself.
export class PayoutsPage extends CommonSteps {
  private guarded = false;

  constructor(page: Page, readonly rootSelector: string, readonly pageUrl: string, readonly linkText: string) {
    super(page);
  }

  // ── Mocks ────────────────────────────────────────────────────────────────

  // gets: replies by path after /payouts. A GET that isn't listed goes to the real API.
  async mockPayouts(gets: Record<string, GetMock> = {}, onWrite: (w: RecordedWrite) => MockReply = () => ({ data: null })): Promise<PayoutsApi> {
    const writes: RecordedWrite[] = [];
    const seen: { path: string; params: URLSearchParams }[] = [];
    await this.page.route(url => P.apiPattern.test(url.pathname), async route => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname.match(P.apiPattern)![1];
      if (req.method() === 'OPTIONS') return route.fallback();
      if (req.method() !== 'GET') {
        let body: any = null;
        try { body = req.postDataJSON(); } catch { body = req.postData(); }
        const w = { method: req.method(), path, body, contentType: req.headers()['content-type'] ?? '' };
        writes.push(w);
        return fulfill(route, onWrite(w));
      }
      seen.push({ path, params: url.searchParams });
      const mock = gets[path];
      if (!mock) return route.fallback();
      return fulfill(route, typeof mock === 'function' ? mock(url.searchParams, seen.filter(s => s.path === path).length) : mock);
    });
    this.guarded = true;
    return { writes, gets: path => seen.filter(s => s.path === path).map(s => s.params) };
  }

  async removeMocks() {
    await this.page.unrouteAll({ behavior: 'ignoreErrors' });
    this.guarded = false;
  }

  // ── Navigation ───────────────────────────────────────────────────────────

  // A sidebar click while already on the page is a no-op, so leave via Dashboard first.
  async open() {
    if (!this.guarded) throw new Error('Call mockPayouts() before open(): Payouts writes move real money');
    await this.closeModals();
    const sidebar = this.page.locator('aside');
    if (new URL(this.page.url()).pathname === this.pageUrl) {
      await sidebar.getByRole('link', { name: 'Dashboard', exact: true }).click();
      await this.page.waitForURL('**/dashboard**', { timeout: this.timeout_large });
    }
    await sidebar.getByRole('link', { name: this.linkText, exact: true }).click();
    await this.page.waitForURL(`**${this.pageUrl}`, { timeout: this.timeout_large });
    await this.root().waitFor({ state: 'attached', timeout: this.timeout_large });
    await this.waitForLoaded();
  }

  // Opens the page and returns the real API's reply to one of its GETs.
  async openLive(path: string): Promise<Response> {
    const response = this.page.waitForResponse(r => r.request().method() === 'GET'
      && new URL(r.url()).pathname.match(P.apiPattern)?.[1] === path, { timeout: this.timeout_large });
    await this.open();
    return await response;
  }

  // The card first: right after navigation the page element exists before its first render, when
  // "no spinner" would be true too early.
  async waitForLoaded() {
    await this.root().locator('.card').first().waitFor({ timeout: this.timeout_large });
    await expect(this.root().locator(P.loading)).toHaveCount(0, { timeout: this.timeout_large });
  }

  async closeModals() {
    for (let i = 0; i < 3 && await this.page.locator(P.modal).count(); i++) {
      await this.modal().locator('.btn-close').click({ timeout: 5000 }).catch(() => {});
      await this.waitForTime(500);
    }
  }

  async getBreadcrumbItems(): Promise<string[]> {
    const items = await this.page.locator(`${P.breadcrumbNav} li`).allInnerTexts();
    return items.map(t => t.replace(/[^\x20-\x7E]/g, '').trim());
  }

  async verifyLayout(intro: string) {
    await expect(this.page.locator(P.pageTitle)).toHaveText(this.linkText);
    await expect.poll(() => this.getBreadcrumbItems()).toEqual(['Home', P.sectionTitle, this.linkText]);
    await expect(this.root()).toContainText(intro);
  }

  // ── Content ──────────────────────────────────────────────────────────────

  root(): Locator {
    return this.page.locator(this.rootSelector);
  }

  table(index = 0): Locator {
    return this.root().locator('table').nth(index);
  }

  async getHeaders(table: Locator = this.table()): Promise<string[]> {
    return (await table.locator('thead th').allInnerTexts()).map(t => t.trim());
  }

  // Cell texts with whitespace collapsed; an empty table gives its single "No ..." cell.
  async getRows(table: Locator = this.table()): Promise<string[][]> {
    return await table.locator('tbody tr').evaluateAll(rs => rs.map(r =>
      Array.from(r.querySelectorAll('td')).map(td => (td as HTMLElement).innerText.replace(/\s+/g, ' ').trim())));
  }

  row(text: string, table: Locator = this.table()): Locator {
    return table.locator('tbody tr').filter({ hasText: text });
  }

  async getOptions(select: Locator): Promise<string[]> {
    return (await select.locator('option').allTextContents()).map(t => t.trim());
  }

  // ── Modals and toasts ────────────────────────────────────────────────────

  modal(): Locator {
    return this.page.locator(P.modal).last();
  }

  modalTitle(): Locator {
    return this.modal().locator('.modal-title');
  }

  submitButton(): Locator {
    return this.modal().locator('button[type="submit"]');
  }

  modalButton(name: string): Locator {
    return this.modal().locator('.modal-footer').getByRole('button', { name, exact: true });
  }

  async getFieldErrors(): Promise<string[]> {
    return (await this.modal().locator(P.fieldError).filter({ visible: true }).allInnerTexts()).map(t => t.trim());
  }

  async verifyModalClosed() {
    await expect(this.page.locator(P.modal)).toHaveCount(0, { timeout: this.timeout_small });
  }

  // Toasts auto-hide, so check that one was shown rather than that it is still visible.
  async verifyToast(text: string) {
    await expect(this.page.locator(P.toast).filter({ hasText: text }).last()).toBeAttached({ timeout: 15000 });
  }
}

async function fulfill(route: Route, r: MockReply) {
  if (r.delayMs) await new Promise(res => setTimeout(res, r.delayMs));
  if ('data' in r) return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true, statusCode: 200, data: r.data, error: null }) });
  // The Payouts pages show the body's `message`; without one they show their own fallback text.
  const body = r.message === undefined ? {} : { success: false, statusCode: r.status, data: null, message: r.message };
  return route.fulfill({ status: r.status, contentType: 'application/json', body: JSON.stringify(body) });
}

// ── Expected display values (Angular's pipes, en-US, browser time zone) ─────
export const usd = (n: number) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
const two = (n: number) => String(n).padStart(2, '0');
// 'yyyy-MM-dd' is a calendar date; anything longer is an instant shown in local time.
export function mdy(value: string): string {
  const d = value.length === 10 ? new Date(`${value}T00:00:00`) : new Date(value);
  return `${two(d.getMonth() + 1)}/${two(d.getDate())}/${d.getFullYear()}`;
}
export function mdyTime(value: string): string {
  const d = new Date(value);
  return `${mdy(value)} ${two(d.getHours() % 12 || 12)}:${two(d.getMinutes())} ${d.getHours() < 12 ? 'AM' : 'PM'}`;
}
