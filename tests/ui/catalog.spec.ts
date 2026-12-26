import { test, expect } from '@fixtures/base.fixture';

test.describe('Product Catalog', () => {
  test(
    'displays products with names and prices on the home page',
    { tag: ['@smoke', '@regression', '@catalog'] },
    async ({ catalogPage }) => {
      await catalogPage.goto();

      const names = await catalogPage.getVisibleProductNames();
      const prices = await catalogPage.getVisibleProductPrices();

      expect(names.length).toBeGreaterThan(0);
      expect(prices.length).toBe(names.length);
      expect(prices.every((price) => price > 0)).toBe(true);
    }
  );

  test(
    'allows searching for a product and resetting the search',
    { tag: ['@smoke', '@regression', '@catalog'] },
    async ({ catalogPage }) => {
      await catalogPage.goto();
      const initialCount = await catalogPage.productNames.count();

      await catalogPage.searchFor('Pliers');
      const matchedNames = await catalogPage.getVisibleProductNames();

      expect(matchedNames.length).toBeGreaterThan(0);
      for (const name of matchedNames) {
        expect(name.toLowerCase()).toContain('pliers');
      }

      await catalogPage.resetSearch();
      await expect(catalogPage.productNames).toHaveCount(initialCount);
    }
  );

  test(
    'sorts products by price low to high',
    { tag: ['@regression', '@catalog'] },
    async ({ catalogPage }) => {
      await catalogPage.goto();

      await catalogPage.sortBy('price,asc');
      const prices = await catalogPage.getVisibleProductPrices();

      expect(prices.length).toBeGreaterThan(1);
      const sortedPrices = [...prices].sort((a, b) => a - b);
      expect(prices).toEqual(sortedPrices);
    }
  );

  test(
    'navigates to product details page from the catalog',
    { tag: ['@regression', '@catalog'] },
    async ({ page, catalogPage, productDetailPage }) => {
      await catalogPage.goto();
      await catalogPage.openProductByName('Combination Pliers');

      await expect(page).toHaveURL(/\/product\//);
      await expect(productDetailPage.productName).toHaveText('Combination Pliers');
      await expect(productDetailPage.unitPrice).toBeVisible();
      await expect(productDetailPage.addToCartButton).toBeEnabled();
    }
  );
});
