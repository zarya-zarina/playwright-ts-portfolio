import { defineConfig, devices } from '@playwright/test';
import { env } from './config/env';

/**
 * See https://playwright.dev/docs/test-configuration.
 */
export default defineConfig({
  testDir: './tests',
  /* Run tests in files in parallel */
  fullyParallel: true,
  /* Fail the build on CI if you accidentally left test.only in the source code. */
  forbidOnly: !!process.env.CI,
  /* Retry on CI only */
  retries: process.env.CI ? 2 : 0,
  /* Opt out of parallel tests on CI. */
  workers: process.env.CI ? 1 : undefined,
  /* Reporter to use. See https://playwright.dev/docs/test-reporters */
  reporter: process.env.CI
    ? [['github'], ['html', { open: 'never' }]]
    : 'html',
  /* Shared settings for all the projects below. See https://playwright.dev/docs/api/class-testoptions. */
  use: {
    /* Base URL to use in actions like `await page.goto('/')`. */
    baseURL: env.baseUrl,

    /* Match Toolshop's data-test attribute when using page.getByTestId() */
    testIdAttribute: 'data-test',

    /* Collect trace when retrying the failed test. See https://playwright.dev/docs/trace-viewer */
    trace: 'on-first-retry',

    /* Capture screenshot on test failure for quicker triage */
    screenshot: 'only-on-failure',
  },

  /* Configure projects for auth setup, API, and major browsers */
  projects: [
    {
      name: 'setup',
      testMatch: /.*\.setup\.ts/,
    },

    {
      name: 'api',
      testMatch: /.*\.api\.spec\.ts/,
      use: {
        baseURL: env.apiBaseUrl,
      },
    },

    {
      name: 'chromium',
      testIgnore: [/.*\.api\.spec\.ts/, /.*\.setup\.ts/],
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Chrome'],
        storageState: env.authFile,
      },
    },

    {
      name: 'firefox',
      testIgnore: [/.*\.api\.spec\.ts/, /.*\.setup\.ts/],
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Firefox'],
        storageState: env.authFile,
      },
    },

    {
      name: 'webkit',
      testIgnore: [/.*\.api\.spec\.ts/, /.*\.setup\.ts/],
      dependencies: ['setup'],
      use: {
        ...devices['Desktop Safari'],
        storageState: env.authFile,
      },
    },

    /* Mobile viewport regression coverage */
    {
      name: 'mobile-chrome',
      testIgnore: [/.*\.api\.spec\.ts/, /.*\.setup\.ts/],
      dependencies: ['setup'],
      use: {
        ...devices['Pixel 5'],
        storageState: env.authFile,
      },
    },

    /* Test against branded browsers. */
    // {
    //   name: 'Microsoft Edge',
    //   use: { ...devices['Desktop Edge'], channel: 'msedge' },
    // },
    // {
    //   name: 'Google Chrome',
    //   use: { ...devices['Desktop Chrome'], channel: 'chrome' },
    // },
  ],

  /* Run your local dev server before starting the tests */
  // webServer: {
  //   command: 'npm run start',
  //   url: 'http://localhost:3000',
  //   reuseExistingServer: !process.env.CI,
  // },
});
