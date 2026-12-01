import { test } from '../fixtures/pages';
import * as testData from '../testdata/testdata.json';

test('End to end ordrr a product', async ({
  loginPage,
  createOrderPage,
  checkoutPage,
  conformOrderPage,
  successPage,
}) => {
  await loginPage.navigatetoLoginPage('https://ecommerce-playground.lambdatest.io/');
  await loginPage.goToTheLogInmanu();
  await loginPage.LoginAs(testData.testdata.login.email, testData.testdata.login.password);
  await loginPage.verifyMyAccountScreenisVisible();
  await createOrderPage.navigateToHeadPhones();
  await createOrderPage.AddTheProduct();
  await checkoutPage.plceTheOrder();
  await conformOrderPage.confirmTheOrder();
  await successPage.verifyTheOrder();
});
