import { test, expect } from '@playwright/test';

test.describe('This will verify my login details', () => {
  test.beforeEach(async ({ page }) => {
    // Common setup before each test
    await page.goto('https://ecommerce-playground.lambdatest.io/');
    await page.hover("//a[@data-toggle='dropdown']//span[contains(.,'My account')]");
    await page.click('text=Login');
    await expect(page.locator("text='Returning Customer'")).toBeVisible();
  });
  test.afterEach(async ({ page }) => {
    await page.hover("//a[@data-toggle='dropdown']//span[contains(.,'My account')]");
    await page.click('text= Logout');
    await expect(page.locator("text=' Account Logout'")).toBeVisible();
    await page.getByRole('link', { name: 'Continue' }).click();
  });

  test('Valid login should succeed', async ({ page }) => {
    await page.getByPlaceholder('E-Mail Address').fill('sanjayqa08@gmail.com');
    await page.getByPlaceholder('Password').fill('Santoshi@128');
    await page.locator("//input[@value='Login']").click();
    await expect(page).toHaveURL(
      'https://ecommerce-playground.lambdatest.io/index.php?route=account/account'
    );
    await expect(page.getByRole('heading', { name: 'My Account' })).toBeVisible();
  });

  // Example of another test reusing the same beforeEach setup
  test('Invalid login should show erro with valid invalid user name and valid password', async ({
    page,
  }) => {
    await page.getByPlaceholder('E-Mail Address').fill('wrong@example.com');
    await page.getByPlaceholder('Password').fill('wrongpassword');
    await page.locator("//input[@value='Login']").click();
    await expect(page.locator('.alert-danger')).toBeVisible();
  });
  test('Invalid login should show error with valid user name and invalid password ', async ({
    page,
  }) => {
    await page.getByPlaceholder('E-Mail Address').fill('wrong@example.com');
    await page.getByPlaceholder('Password').fill('wrongpassword');
    await page.locator("//input[@value='Login']").click();
    await expect(page.locator('.alert-danger')).toBeVisible();
  });
});
