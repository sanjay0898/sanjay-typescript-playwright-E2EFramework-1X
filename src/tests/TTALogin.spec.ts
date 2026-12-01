import { test } from '../fixtures/pages';

test.describe('Login', () => {
  test('valid user can login', async ({ ttaCartLoginPage }) => {
    await ttaCartLoginPage.navigageToTTA('https://app.thetestingacademy.com/playwright/ttacart/');
    await ttaCartLoginPage.loginAs('standard_user', 'tta_secret');
  });
});
