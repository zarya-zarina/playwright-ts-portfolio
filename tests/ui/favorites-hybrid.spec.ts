import { test, expect } from '@fixtures/base.fixture';
import { env, requireEnv } from '@config/env';
import { type Favorite, type PaginatedResponse, type Product } from '@utils/apiClient';

test.describe('Hybrid API Setup & UI Verification', () => {
  test(
    'seeds a favorite via API, verifies it in the UI, and cleans it up via API',
    { tag: ['@smoke', '@regression', '@hybrid'] },
    async ({ apiClient, favoritesPage }, testInfo) => {
      const password = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');
      const token = await apiClient.loginAndGetToken(env.users.customer.email, password);

      // 1. Setup via API: find a product not yet in the customer's favorites and seed it
      const [productsRes, existingFavsRes] = await Promise.all([
        apiClient.getProducts(1),
        apiClient.getFavorites(token),
      ]);
      expect(productsRes.status()).toBe(200);
      expect(existingFavsRes.status()).toBe(200);

      const { data: products } = (await productsRes.json()) as PaginatedResponse<Product>;
      const existingFavs = (await existingFavsRes.json()) as Favorite[];
      const existingIds = new Set(existingFavs.map((f) => f.product_id));
      const candidates = products.filter((p) => !existingIds.has(p.id));
      expect(candidates.length).toBeGreaterThan(0);

      // Spread candidate selection across parallel workers to avoid 409 collisions
      let seededProduct: Product | undefined;
      let seededFavoriteId: string | undefined;

      for (let offset = 0; offset < candidates.length; offset++) {
        const candidate = candidates[(testInfo.workerIndex + offset) % candidates.length];
        const createFavRes = await apiClient.addFavorite(candidate.id, token);
        if (createFavRes.status() === 201) {
          const favorite = (await createFavRes.json()) as Favorite;
          seededProduct = candidate;
          seededFavoriteId = favorite.id;
          break;
        }
      }

      expect(seededFavoriteId).toBeTruthy();
      expect(seededProduct).toBeTruthy();

      try {
        // 2. Verify in UI using the pre-authenticated storageState session
        await favoritesPage.goto();
        await expect(favoritesPage.pageTitle).toHaveText('Favorites');

        const card = favoritesPage.favoriteCard(seededFavoriteId!);
        await expect(card).toBeVisible();
        await expect(card.getByTestId('product-name')).toHaveText(seededProduct!.name);
      } finally {
        // 3. Teardown via API so the account stays clean even if UI assertions fail
        if (seededFavoriteId) {
          const deleteRes = await apiClient.deleteFavorite(seededFavoriteId, token);
          expect(deleteRes.status()).toBe(204);
        }
      }
    }
  );
});
