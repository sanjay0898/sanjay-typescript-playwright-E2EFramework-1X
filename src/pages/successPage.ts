import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';
export class SuccessPage extends BasePage {
  private readonly successMessage: Locator;
  private readonly Continue: Locator;

  constructor(page: Page) {
    super(page, 'SuccessPage');
    this.successMessage = page.getByText('Your order has been successfully processed!');
    this.Continue = page.getByRole('link', { name: 'Continue' });
  }

  async verifyTheOrder(): Promise<void> {
    await this.el.waitForVisible(this.successMessage, 30000);
    await this.el.click(this.Continue);
  }
}
