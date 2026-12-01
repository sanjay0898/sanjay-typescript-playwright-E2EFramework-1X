import { defineConfig } from '@playwright/test';
import dotenv from 'dotenv';
import path from 'path';

const environment = process.env.ENVIRONMENT || 'staging';
dotenv.config({ path: path.resolve(__dirname, `.env.${environment}`) });

export default defineConfig({
  testDir: './src/tests',
  testMatch: ['**/EndToEnd.spec.ts'],

  fullyParallel: true,

  use: {
    channel: 'chrome',
    headless: true,
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    trace: 'retain-on-failure',
    baseURL: process.env.BASE_URL || 'https://example.com',
  },

  reporter: [
    ['list'],
    ['html', { open: 'never' }],
    ['allure-playwright'],
    ['./src/utils/CustomReporter.ts'],
  ],
});
