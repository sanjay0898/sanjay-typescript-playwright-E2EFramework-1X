import { test, expect } from '@playwright/test';

test('This will verify my login details', async ({ page }) => {
  await page.goto('https://ecommerce-playground.lambdatest.io/');
  await page.locator("//a[@data-toggle='dropdown']//span[contains(.,'My account')]").hover();
  await page.getByText('Register').click();
  await expect(page).toHaveURL(
    'https://ecommerce-playground.lambdatest.io/index.php?route=account/register'
  );
  await expect(page.locator('text=Register Account')).toBeVisible();
  await page.getByPlaceholder('First Name').fill('Sanjay');
  await page.getByPlaceholder('Last Name').fill('Rana');
  await page.getByPlaceholder('E-Mail').fill('sanjayqa08@gmail.com');
  await page.getByPlaceholder('Telephone').fill('9876543210');
  await page.locator("//input[@id='input-password']").fill('Santoshi@128');
  await page.locator("//input[@id='input-confirm']").fill('Santoshi@128');
  await page.locator("//label[@for='input-agree']").click();
  await page.getByText('Continue').click();
});
