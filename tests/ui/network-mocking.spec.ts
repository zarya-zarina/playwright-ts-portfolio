import { test, expect } from '@fixtures/base.fixture';
import { env } from '@config/env';

const PRODUCTS_API_PATTERN = `${env.apiBaseUrl}/products*`;

test.describe('Catalog Network Mocking & Error Resilience', () => {
  test(
    'renders empty-state message when the products API returns no items',
    { tag: ['@regression', '@mock'] },
    async ({ page, catalogPage }) => {
      await page.route(PRODUCTS_API_PATTERN, async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            current_page: 1,
            data: [],
            from: null,
            last_page: 1,
            per_page: 9,
            to: null,
            total: 0,
          }),
        });
      });

      await catalogPage.goto({ waitForProducts: false });

      await expect(catalogPage.noResultsMessage).toBeVisible();
      await expect(catalogPage.noResultsMessage).toHaveText('There are no products found.');
      await expect(catalogPage.productNames).toHaveCount(0);
    }
  );

  test(
    'degrades gracefully without uncaught errors when the products API returns 500',
    { tag: ['@regression', '@mock'] },
    async ({ page, catalogPage }) => {
      const uncaughtErrors: Error[] = [];
      page.on('pageerror', (error) => uncaughtErrors.push(error));

      await page.route(PRODUCTS_API_PATTERN, async (route) => {
        await route.fulfill({
          status: 500,
          contentType: 'application/json',
          body: JSON.stringify({ message: 'Internal Server Error' }),
        });
      });

      const failedResponsePromise = page.waitForResponse(
        (res) => res.url().startsWith(`${env.apiBaseUrl}/products`) && res.status() === 500
      );

      await catalogPage.goto({ waitForProducts: false });
      await failedResponsePromise;

      await expect(catalogPage.productNames).toHaveCount(0);
      await catalogPage.openFiltersIfCollapsed();
      await expect(catalogPage.searchInput).toBeVisible();
      await expect(catalogPage.searchInput).toBeEnabled();
      expect(uncaughtErrors).toHaveLength(0);
    }
  );
});
