import { test, expect } from '@playwright/test';
import { env, requireEnv } from '@config/env';
import { CatalogPage } from '@pages/CatalogPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { LoginPage } from '@pages/LoginPage';
import { ProductDetailPage } from '@pages/ProductDetailPage';

test.describe('Checkout Flow', () => {
  test(
    'customer can add a product to cart and complete checkout',
    { tag: ['@smoke', '@regression', '@checkout'] },
    async ({ page }) => {
      const loginPage = new LoginPage(page);
      const catalogPage = new CatalogPage(page);
      const productDetailPage = new ProductDetailPage(page);
      const checkoutPage = new CheckoutPage(page);
      const password = requireEnv(env.users.customer.password, 'CUSTOMER_PASSWORD');

      // 1. Authenticate
      await loginPage.goto();
      await loginPage.login(env.users.customer.email, password);
      await expect(page).toHaveURL(/\/account/);

      // 2. Select product and add to cart
      await catalogPage.goto();
      await catalogPage.openProductByName('Combination Pliers');
      await productDetailPage.addToCart();
      await expect(productDetailPage.cartQuantity).toHaveText('1');

      // 3. Review cart and proceed through checkout steps
      await productDetailPage.goToCart();
      await expect(page).toHaveURL(/\/checkout/);
      await expect(checkoutPage.cartProductTitles.first()).toContainText('Combination Pliers');

      await checkoutPage.proceedFromCart();
      await checkoutPage.proceedPastSignIn();

      await checkoutPage.fillBillingAddress({
        country: 'US',
        postalCode: '78701',
        houseNumber: '123',
        street: 'Main St',
        city: 'Austin',
        state: 'TX',
      });
      await checkoutPage.proceedFromAddress();

      // 4. Select payment method and confirm order
      await checkoutPage.selectPaymentMethod('cash-on-delivery');
      await checkoutPage.submitPayment();
      await expect(checkoutPage.paymentSuccessMessage).toContainText('Payment was successful');

      await checkoutPage.confirmOrder();
      await expect(checkoutPage.orderConfirmation).toBeVisible();
      await expect(checkoutPage.orderConfirmation).toContainText(/INV-/);
    }
  );
});
