import { Page, expect, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class LoginPage extends BasePage {
  readonly myAccount: Locator;
  readonly loginMenu: Locator;
  readonly retunCustomer: Locator;
  readonly userName: Locator;
  readonly password: Locator;
  readonly loginButton: Locator;
  readonly myAccountHeading: Locator;
  readonly errMessage: Locator;

  constructor(page: Page) {
    super(page, 'LoginPage');
    this.myAccount = page.locator("//a[@data-toggle='dropdown']//span[contains(.,'My account')]");
    this.loginMenu = page.locator("//span[contains(text(), 'Login')]");
    this.retunCustomer = page.locator("text='Returning Customer'");
    this.userName = page.getByPlaceholder('E-Mail Address');
    this.password = page.getByPlaceholder('Password');
    this.loginButton = page.getByRole('button', { name: 'Login' });
    this.myAccountHeading = page.getByRole('heading', { name: 'My Account' });
    this.errMessage = page.locator('//*[@id="account-login"]/div[1]/text()');
  }

  async navigatetoLoginPage(url: string): Promise<void> {
    await this.page.goto(url);
  }

  async goToTheLogInmanu(): Promise<void> {
    await this.el.hover(this.myAccount);
    await this.el.click(this.loginMenu, 50000);
    await this.el.waitForVisible(this.retunCustomer);
  }
  async enteremail(email: string): Promise<void> {
    await this.el.fill(this.userName, email);
  }
  async enterPassword(passwrd: string): Promise<void> {
    await this.el.fill(this.password, passwrd);
  }

  async clickOnLoginButton(): Promise<void> {
    await Promise.all([this.el.waitForPageLoad(), this.el.click(this.loginButton)]);
  }
  async verifyMyAccountScreenisVisible(): Promise<void> {
    await this.el.waitForVisible(this.myAccountHeading);
  }

  async LoginAs(email: string, password: string): Promise<void> {
    await this.enteremail(email);
    await this.enterPassword(password);
    await this.clickOnLoginButton();
  }
  async verifyErrorMessage(expectedError: string): Promise<void> {
    const actualMessage = await this.el.getText(this.errMessage);
    expect(actualMessage.trim()).toBe(expectedError.trim());
  }
}
