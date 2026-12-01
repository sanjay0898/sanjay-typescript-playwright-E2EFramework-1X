import { Page, Locator } from '@playwright/test';
import { BasePage } from './BasePage';

export class CheckoutPage extends BasePage {
  readonly firstName: Locator;
  readonly lastName: Locator;
  readonly email: Locator;
  readonly telephone: Locator;
  readonly password: Locator;
  readonly confirmPassword: Locator;
  readonly company: Locator;
  readonly address1: Locator;
  readonly address2: Locator;
  readonly city: Locator;
  readonly postalCode: Locator;
  readonly country: Locator;
  readonly state: Locator;
  readonly continueButton: Locator;
  readonly privatePolicy: Locator;
  readonly termsAndCondition: Locator;

  constructor(page: Page) {
    super(page, 'CheckoutPage');
    this.firstName = page.getByPlaceholder('First Name');
    this.lastName = page.getByPlaceholder('Last Name');
    this.email = page.getByPlaceholder('E-Mail');
    this.telephone = page.getByPlaceholder('Telephone');
    this.password = page.locator("//input[@id='input-password']");
    this.confirmPassword = page.locator("//input[@id='input-confirm']");
    this.company = page.getByPlaceholder('Company');
    this.address1 = page.getByPlaceholder('Address 1');
    this.address2 = page.getByPlaceholder('Address 2');
    this.city = page.getByPlaceholder('City');
    this.postalCode = page.getByPlaceholder('Post Code');
    this.country = page.getByRole('combobox', { name: 'Country' });
    this.state = page.getByRole('combobox', { name: 'Region / State' });
    this.continueButton = page.getByRole('button', { name: 'Continue' });
    this.privatePolicy = page.locator("//label[@for='input-agree']");
    this.termsAndCondition = page.locator("//label[@for='input-agree']");
  }

  async enterThePersonalDetails(): Promise<void> {
    await this.el.fill(this.firstName, 'Sanjay');
    await this.el.fill(this.lastName, 'Rana');
  }

  async plceTheOrder(): Promise<void> {
    await this.el.click(this.termsAndCondition);
    await this.el.click(this.continueButton);
  }
}
