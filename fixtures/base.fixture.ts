import { test as base } from '@playwright/test';
import { CatalogPage } from '@pages/CatalogPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { FavoritesPage } from '@pages/FavoritesPage';
import { LoginPage } from '@pages/LoginPage';
import { ProductDetailPage } from '@pages/ProductDetailPage';
import { ToolshopApiClient } from '@utils/apiClient';

type AppFixtures = {
  apiClient: ToolshopApiClient;
  loginPage: LoginPage;
  catalogPage: CatalogPage;
  productDetailPage: ProductDetailPage;
  checkoutPage: CheckoutPage;
  favoritesPage: FavoritesPage;
};

export const test = base.extend<AppFixtures>({
  apiClient: async ({ request }, use) => {
    await use(new ToolshopApiClient(request));
  },
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  catalogPage: async ({ page }, use) => {
    await use(new CatalogPage(page));
  },
  productDetailPage: async ({ page }, use) => {
    await use(new ProductDetailPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  favoritesPage: async ({ page }, use) => {
    await use(new FavoritesPage(page));
  },
});

export { expect } from '@playwright/test';
