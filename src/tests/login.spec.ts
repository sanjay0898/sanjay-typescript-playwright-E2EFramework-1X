import { test } from '../fixtures/pages';
import * as testData from '../testdata/testdata.json';

test.describe('This is login Test', () => {
  test('This is for invalid email', async ({ loginPage }) => {
    await loginPage.navigatetoLoginPage('https://ecommerce-playground.lambdatest.io/');
    await loginPage.goToTheLogInmanu();
    await loginPage.LoginAs(testData.testdata.login.invalidemail, testData.testdata.login.password);
    //   await loginPage.verifyErrorMessage("Warning: No match for E-Mail Address and/or Password.");
  });

  test('This is for valid Login', async ({ loginPage }) => {
    await loginPage.navigatetoLoginPage('https://ecommerce-playground.lambdatest.io/');
    await loginPage.goToTheLogInmanu();
    await loginPage.LoginAs(testData.testdata.login.email, testData.testdata.login.password);
    await loginPage.verifyMyAccountScreenisVisible();
  });
});
