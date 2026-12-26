import { test, expect } from '@fixtures/base.fixture';

test.describe('Checkout Flow', () => {
  test(
    'customer can add a product to cart and complete checkout',
    { tag: ['@smoke', '@regression', '@checkout'] },
    async ({ page, catalogPage, productDetailPage, checkoutPage }) => {
      // 1. Start already authenticated via storageState, select product, and add to cart
      await catalogPage.goto();
      await expect(catalogPage.navUserMenu).toContainText('Jane Doe');

      await catalogPage.openProductByName('Combination Pliers');
      await productDetailPage.addToCart();
      await expect(productDetailPage.cartQuantity).toHaveText('1');

      // 2. Review cart and proceed through checkout steps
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

      // 3. Select payment method and confirm order
      await checkoutPage.selectPaymentMethod('cash-on-delivery');
      await checkoutPage.submitPayment();
      await expect(checkoutPage.paymentSuccessMessage).toContainText('Payment was successful');

      await checkoutPage.confirmOrder();
      await expect(checkoutPage.orderConfirmation).toBeVisible();
      await expect(checkoutPage.orderConfirmation).toContainText(/INV-/);
    }
  );
});
