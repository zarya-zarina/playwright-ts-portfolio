import { expect, type Locator, type Page } from '@playwright/test';

export interface BillingAddress {
  country: string;
  postalCode: string;
  houseNumber: string;
  street?: string;
  city?: string;
  state?: string;
}

export type PaymentMethod =
  | 'bank-transfer'
  | 'cash-on-delivery'
  | 'credit-card'
  | 'buy-now-pay-later'
  | 'gift-card';

export class CheckoutPage {
  readonly page: Page;
  readonly cartProductTitles: Locator;
  readonly cartProductQuantities: Locator;
  readonly cartTotal: Locator;
  readonly proceedStep1Button: Locator;
  readonly proceedStep2Button: Locator;
  readonly proceedStep3Button: Locator;
  readonly countrySelect: Locator;
  readonly postalCodeInput: Locator;
  readonly houseNumberInput: Locator;
  readonly streetInput: Locator;
  readonly cityInput: Locator;
  readonly stateInput: Locator;
  readonly paymentMethodSelect: Locator;
  readonly checkPaymentButton: Locator;
  readonly confirmOrderButton: Locator;
  readonly paymentSuccessMessage: Locator;
  readonly orderConfirmation: Locator;

  constructor(page: Page) {
    this.page = page;
    this.cartProductTitles = page.getByTestId('product-title');
    this.cartProductQuantities = page.getByTestId('product-quantity');
    this.cartTotal = page.getByTestId('cart-total');
    this.proceedStep1Button = page.getByTestId('proceed-1');
    this.proceedStep2Button = page.getByTestId('proceed-2');
    this.proceedStep3Button = page.getByTestId('proceed-3');
    this.countrySelect = page.getByTestId('country');
    this.postalCodeInput = page.getByTestId('postal_code');
    this.houseNumberInput = page.getByTestId('house_number');
    this.streetInput = page.getByTestId('street');
    this.cityInput = page.getByTestId('city');
    this.stateInput = page.getByTestId('state');
    this.paymentMethodSelect = page.getByTestId('payment-method');
    this.checkPaymentButton = page.getByRole('button', { name: 'Check payment' });
    this.confirmOrderButton = page.getByRole('button', { name: 'Confirm' });
    this.paymentSuccessMessage = page.getByTestId('payment-success-message');
    this.orderConfirmation = page.locator('#order-confirmation');
  }

  async proceedFromCart(): Promise<void> {
    await this.proceedStep1Button.click();
  }

  async proceedPastSignIn(): Promise<void> {
    await this.proceedStep2Button.click();
  }

  async fillBillingAddress(address: BillingAddress): Promise<void> {
    await this.countrySelect.selectOption(address.country);
    await this.postalCodeInput.fill(address.postalCode);

    // Wait for Toolshop's debounced postcode lookup to resolve so the backend-validated
    // street/city/state are populated before proceeding to payment.
    const [lookupResponse] = await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/postcode-lookup') && res.status() === 200
      ),
      this.houseNumberInput.fill(address.houseNumber),
    ]);

    const resolved = (await lookupResponse.json()) as {
      street?: string;
      city?: string;
      state?: string;
    };

    if (resolved.street) {
      await expect(this.streetInput).toHaveValue(resolved.street);
    } else if (address.street) {
      await this.streetInput.fill(address.street);
    }

    if (resolved.city) {
      await expect(this.cityInput).toHaveValue(resolved.city);
    } else if (address.city) {
      await this.cityInput.fill(address.city);
    }

    if (resolved.state) {
      await expect(this.stateInput).toHaveValue(resolved.state);
    } else if (address.state) {
      await this.stateInput.fill(address.state);
    }
  }

  async proceedFromAddress(): Promise<void> {
    await this.proceedStep3Button.click();
  }

  async selectPaymentMethod(method: PaymentMethod): Promise<void> {
    await this.paymentMethodSelect.selectOption(method);
  }

  async submitPayment(): Promise<void> {
    await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/payment/check') && res.status() === 200
      ),
      this.checkPaymentButton.click(),
    ]);
  }

  async confirmOrder(): Promise<void> {
    await Promise.all([
      this.page.waitForResponse(
        (res) =>
          res.url().includes('/invoices') &&
          res.request().method() === 'POST' &&
          res.status() === 201
      ),
      this.confirmOrderButton.click(),
    ]);
  }
}
