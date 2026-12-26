import fs from 'fs';
import path from 'path';
import { test as setup, expect } from '@fixtures/base.fixture';
import { env, requireEnv } from '@config/env';

setup('authenticate as customer', async ({ page, loginPage }) => {
  const password = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');

  await loginPage.goto();
  await loginPage.login(env.users.customer.email, password);

  await expect(page).toHaveURL(/\/account/);
  await expect(page.getByTestId('nav-menu')).toContainText('Jane Doe');

  fs.mkdirSync(path.dirname(env.authFile), { recursive: true });
  await page.context().storageState({ path: env.authFile });
});
