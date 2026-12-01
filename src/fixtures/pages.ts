import { expect, test as base } from '@playwright/test';
import { LoginPage } from '../pages/loginPage';
import { CheckoutPage } from '../pages/checkoutPage';
import { CreateOrderPage } from '../pages/createorderPage';
import { RegistrationPage } from '../pages/registrationPage';
import { TTACartLoginPage } from '../pages/ttacartLoginPage';
import { ConfirmOrderPage } from '@src/pages/confirmorderPage';
import { SuccessPage } from '@src/pages/successPage';

type PageFixture = {
  loginPage: LoginPage;
  checkoutPage: CheckoutPage;
  createOrderPage: CreateOrderPage;
  registrationPage: RegistrationPage;
  conformOrderPage: ConfirmOrderPage;
  successPage: SuccessPage;
  ttaCartLoginPage: TTACartLoginPage;
};

export const test = base.extend<PageFixture>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  createOrderPage: async ({ page }, use) => {
    await use(new CreateOrderPage(page));
  },
  registrationPage: async ({ page }, use) => {
    await use(new RegistrationPage(page));
  },
  conformOrderPage: async ({ page }, use) => {
    await use(new ConfirmOrderPage(page));
  },
  successPage: async ({ page }, use) => {
    await use(new SuccessPage(page));
  },
  ttaCartLoginPage: async ({ page }, use) => {
    await use(new TTACartLoginPage(page));
  },
});

export { expect };
