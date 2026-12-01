import { Page, Locator, expect } from '@playwright/test';

export class RegistrationPage {
  readonly page: Page;
  readonly myAccount: Locator;
  readonly register: Locator;
  readonly registerAccountHeading: Locator;
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly telephone: Locator;
  readonly password: Locator;
  readonly confirmPassword: Locator;
  readonly agreeCheckbox: Locator;
  readonly continueButton: Locator;

  constructor(page: Page) {
    this.page = page;
    this.myAccount = page.locator("//a[@data-toggle='dropdown']//span[contains(.,'My account')]");
    this.register = page.getByText('Register');
    this.registerAccountHeading = page.locator('text=Register Account');
    this.firstName = page.getByPlaceholder('First Name');
    this.lastName = page.getByPlaceholder('Last Name');
    this.email = page.getByPlaceholder('E-Mail');
    this.telephone = page.getByPlaceholder('Telephone');
    this.password = page.locator("//input[@id='input-password']");
    this.confirmPassword = page.locator("//input[@id='input-confirm']");
    this.agreeCheckbox = page.locator("//label[@for='input-agree']");
    this.continueButton = page.getByText('Continue');
  }

  async navigatetoregistartionpage(): Promise<void> {
    await this.myAccount.hover();
    await this.register.click();
    await expect(this.page).toHaveURL(
      'https://ecommerce-playground.lambdatest.io/index.php?route=account/register'
    );
    await expect(this.registerAccountHeading).toBeVisible();
  }

  async enterthefistName(firstName: string): Promise<void> {
    await this.firstName.fill(firstName);
  }
  async enterthelastName(lastName: string): Promise<void> {
    await this.lastName.fill(lastName);
  }
  async entertheemail(email: string): Promise<void> {
    await this.email.fill(email);
  }

  async enterthetelephone(telephone: string): Promise<void> {
    await this.telephone.fill(telephone);
  }

  async enterthepassword(password: string): Promise<void> {
    await this.password.fill(password);
  }
  async entertheconfirmpassword(confirmPassword: string): Promise<void> {
    await this.confirmPassword.fill(confirmPassword);
  }
  async clickonagreecheckbox(): Promise<void> {
    await this.agreeCheckbox.click();
  }
  async clickoncontinuebutton(): Promise<void> {
    await Promise.all([
      this.page.waitForNavigation({ waitUntil: 'networkidle' }),
      this.continueButton.click(),
    ]);
  }
}
