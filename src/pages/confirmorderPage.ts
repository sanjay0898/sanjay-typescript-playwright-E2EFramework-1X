import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class ConfirmOrderPage extends BasePage {
  readonly confirmOrderHeading: Locator;
  readonly confirmOrderButton: Locator;

  constructor(page: Page) {
    super(page, 'ConfirmOrderPage');
    this.confirmOrderHeading = page.getByRole('heading', { name: 'Confirm Order' });
    this.confirmOrderButton = page.getByRole('button', { name: 'Confirm Order' });
  }

  async confirmTheOrder(): Promise<void> {
    await this.el.click(this.confirmOrderButton);
  }
}
