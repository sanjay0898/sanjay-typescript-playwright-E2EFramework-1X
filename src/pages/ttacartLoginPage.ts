import { Locator, Page } from '@playwright/test';
import { BasePage } from './BasePage';

export class TTACartLoginPage extends BasePage {
  private readonly username: Locator;
  private readonly password: Locator;
  private readonly loginButton: Locator;
  private readonly errorMessage: Locator;

  constructor(page: Page) {
    super(page, '"TTACartLoginPage');
    this.username = page.getByPlaceholder('Username');
    this.password = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.errorMessage = page.locator('data-test="error"');
  }

  async navigageToTTA(url: string): Promise<void> {
    this.log.warn('Open to TTA Login Page');
    await this.page.goto(url);
  }

  async enterUserName(userName: string): Promise<void> {
    await this.el.fill(this.username, userName);
  }
  async enterPassword(password: string): Promise<void> {
    await this.el.fill(this.password, password);
  }
  async clickLoginButton(): Promise<void> {
    await this.el.click(this.loginButton);
  }

  async loginAs(username: string, password: string): Promise<void> {
    await this.enterUserName(username);
    await this.enterPassword(password);
    await this.clickLoginButton();
  }
}
