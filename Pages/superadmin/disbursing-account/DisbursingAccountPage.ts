import { Page, Locator } from '@playwright/test';
import { PayoutsPage } from '../PayoutsPage';
import { DisbursingAccountLocators as L } from '../../../locators/superadmin/disbursing-account/DisbursingAccountLocators';

// /payouts/disbursing-account
export class DisbursingAccountPage extends PayoutsPage {
  constructor(page: Page) {
    super(page, L.root, L.pageUrl, L.sidebarLinkText);
  }

  // "Set Up Account" while no account is in use, "Change Account" afterwards.
  manageButton(): Locator {
    return this.root().getByRole('button', { name: L.manageButton });
  }

  activeCard(): Locator {
    return this.root().locator(L.card).first();
  }

  pendingCard(): Locator {
    return this.root().locator(L.card).nth(1);
  }

  // { label: value } of a card's details.
  async getDetails(card: Locator): Promise<Record<string, string>> {
    return await card.locator('dl').evaluate(dl => {
      const out: Record<string, string> = {};
      dl.querySelectorAll('dt').forEach(dt => { out[dt.innerText.trim()] = (dt.nextElementSibling as HTMLElement).innerText.replace(/\s+/g, ' ').trim(); });
      return out;
    });
  }

  async openForm() {
    await this.manageButton().click();
    await this.modalTitle().waitFor();
  }

  async openDecision(action: 'Verify' | 'Reject') {
    await this.pendingCard().getByRole('button', { name: action, exact: true }).click();
    await this.modalTitle().waitFor();
  }

  field(name: keyof typeof L.fields): Locator {
    return this.modal().locator(L.fields[name]);
  }

  async fillForm(values: Partial<Record<keyof typeof L.fields, string>>) {
    for (const [name, value] of Object.entries(values)) await this.field(name as keyof typeof L.fields).fill(value);
  }

  note(): Locator {
    return this.modal().locator(L.note);
  }
}
