import { test, expect } from '@fixtures/base.fixture';
import { type Cart, type PaginatedResponse, type Product } from '@utils/apiClient';

test.describe('Products & Cart API', () => {
  test(
    'GET /products returns paginated catalog with valid product schema',
    { tag: ['@smoke', '@regression', '@api'] },
    async ({ apiClient }) => {
      const response = await apiClient.getProducts(1);

      expect(response.status()).toBe(200);
      expect(response.headers()['content-type']).toContain('application/json');

      const body = (await response.json()) as PaginatedResponse<Product>;
      expect(body.current_page).toBe(1);
      expect(body.per_page).toBeGreaterThan(0);
      expect(body.total).toBeGreaterThan(0);
      expect(body.data.length).toBeGreaterThan(0);

      for (const product of body.data) {
        expect(typeof product.id).toBe('string');
        expect(product.id.length).toBeGreaterThan(0);
        expect(typeof product.name).toBe('string');
        expect(product.name.length).toBeGreaterThan(0);
        expect(typeof product.price).toBe('number');
        expect(product.price).toBeGreaterThan(0);
        expect(typeof product.in_stock).toBe('boolean');
      }
    }
  );

  test(
    'GET /products/search filters products by query string',
    { tag: ['@regression', '@api'] },
    async ({ apiClient }) => {
      const response = await apiClient.searchProducts('Pliers');
      expect(response.status()).toBe(200);

      const body = (await response.json()) as PaginatedResponse<Product>;
      expect(body.data.length).toBeGreaterThan(0);
      for (const product of body.data) {
        expect(product.name.toLowerCase()).toContain('pliers');
      }
    }
  );

  test(
    'GET /products/:id returns 404 for a nonexistent product',
    { tag: ['@regression', '@api'] },
    async ({ apiClient }) => {
      const response = await apiClient.getProduct('01NONEXISTENT000000000000');

      expect(response.status()).toBe(404);
      const body = (await response.json()) as { message: string };
      expect(body.message).toContain('not found');
    }
  );

  test(
    'supports full cart CRUD lifecycle with API teardown',
    { tag: ['@regression', '@api'] },
    async ({ apiClient }) => {
      const productsRes = await apiClient.getProducts(1);
      expect(productsRes.status()).toBe(200);
      const { data: products } = (await productsRes.json()) as PaginatedResponse<Product>;
      const targetProduct = products[0];

      const createRes = await apiClient.createCart();
      expect(createRes.status()).toBe(201);
      const { id: cartId } = (await createRes.json()) as { id: string };
      expect(cartId).toBeTruthy();

      try {
        const addItemRes = await apiClient.addItemToCart(cartId, targetProduct.id, 2);
        expect(addItemRes.status()).toBe(200);

        const getCartRes = await apiClient.getCart(cartId);
        expect(getCartRes.status()).toBe(200);

        const cart = (await getCartRes.json()) as Cart;
        expect(cart.id).toBe(cartId);
        expect(cart.cart_items).toHaveLength(1);
        expect(cart.cart_items[0].product_id).toBe(targetProduct.id);
        expect(cart.cart_items[0].quantity).toBe(2);
      } finally {
        const deleteRes = await apiClient.deleteCart(cartId);
        expect(deleteRes.status()).toBe(204);
      }
    }
  );
});
