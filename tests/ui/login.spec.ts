import { test, expect } from '@fixtures/base.fixture';
import { env, requireEnv } from '@config/env';

// Login specs verify authentication flows from a clean, logged-out state.
test.use({ storageState: { cookies: [], origins: [] } });

test.describe('Authentication', () => {
  test(
    'customer can sign in with valid credentials',
    { tag: ['@smoke', '@regression', '@auth'] },
    async ({ page, loginPage }) => {
      const password = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');

      await loginPage.goto();
      await loginPage.login(env.users.customer.email, password);

      await expect(page).toHaveURL(/\/account/);
      await expect(page.getByTestId('page-title')).toHaveText('My account');
      await expect(page.getByTestId('nav-menu')).toContainText('Jane Doe');
    }
  );

  test(
    'invalid credentials display an error message',
    { tag: ['@regression', '@auth'] },
    async ({ page, loginPage }) => {
      await loginPage.goto();
      await loginPage.login('invalid@example.com', 'wrong-password');

      await expect(loginPage.loginError).toBeVisible();
      await expect(loginPage.loginError).toContainText('Invalid email or password');
      await expect(page).toHaveURL(/\/auth\/login/);
    }
  );

  test(
    'submitting empty login form shows field validation errors',
    { tag: ['@regression', '@auth'] },
    async ({ loginPage }) => {
      await loginPage.goto();
      await loginPage.submitButton.click();

      await expect(loginPage.emailError).toBeVisible();
      await expect(loginPage.passwordError).toBeVisible();
    }
  );
});
