import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class CreateOrderPage extends BasePage {
  readonly megaMenu: Locator;
  readonly headphones: Locator;
  readonly productName: Locator;
  readonly verifyproduct: Locator;
  readonly buyNow: Locator;

  constructor(page: Page) {
    super(page, 'CreateOrderPage');
    this.megaMenu = page.locator('li.mega-menu');
    this.headphones = page.getByTitle('Headphones');
    this.productName = page.getByText('Samsung SyncMaster 941BW');
    this.verifyproduct = page.getByRole('heading', { name: 'Samsung SyncMaster 941BW' });
    this.buyNow = page.getByRole('button', { name: 'Buy Now' });
  }

  async navigateToHeadPhones(): Promise<void> {
    // The dropdown opens on mouseenter of the <li>, not of the inner <span>
    // getByText('Mega Menu') resolves to. Hovering the span leaves the menu shut.
    await this.el.hover(this.megaMenu);
    await this.el.waitForVisible(this.headphones, 10000);
    await this.el.click(this.headphones);
  }
  async AddTheProduct(): Promise<void> {
    await this.el.click(this.productName);
    await this.el.click(this.buyNow);
  }
}
