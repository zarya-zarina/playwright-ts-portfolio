import { type Locator, type Page } from '@playwright/test';

export type SortOption =
  | 'name,asc'
  | 'name,desc'
  | 'price,desc'
  | 'price,asc'
  | 'co2_rating,asc'
  | 'co2_rating,desc';

export class CatalogPage {
  readonly page: Page;
  readonly filtersToggleButton: Locator;
  readonly searchInput: Locator;
  readonly searchSubmitButton: Locator;
  readonly searchResetButton: Locator;
  readonly sortSelect: Locator;
  readonly productNames: Locator;
  readonly productPrices: Locator;
  readonly noResultsMessage: Locator;
  readonly navSignIn: Locator;
  readonly navUserMenu: Locator;
  readonly navCart: Locator;
  readonly cartQuantity: Locator;

  constructor(page: Page) {
    this.page = page;
    this.filtersToggleButton = page.getByRole('button', { name: 'Filters' });
    this.searchInput = page.getByTestId('search-query');
    this.searchSubmitButton = page.getByTestId('search-submit');
    this.searchResetButton = page.getByTestId('search-reset');
    this.sortSelect = page.getByTestId('sort');
    this.productNames = page.getByTestId('product-name');
    this.productPrices = page.getByTestId('product-price');
    this.noResultsMessage = page.getByTestId('no-results');
    this.navSignIn = page.getByTestId('nav-sign-in');
    this.navUserMenu = page.getByTestId('nav-menu');
    this.navCart = page.getByTestId('nav-cart');
    this.cartQuantity = page.getByTestId('cart-quantity');
  }

  async goto(options: { waitForProducts?: boolean } = {}): Promise<void> {
    const { waitForProducts = true } = options;
    await this.page.goto('/');
    if (waitForProducts) {
      await this.productNames.first().waitFor({ state: 'visible' });
    }
  }

  async openFiltersIfCollapsed(): Promise<void> {
    await this.searchInput.waitFor({ state: 'attached' });
    if ((await this.filtersToggleButton.isVisible()) && !(await this.searchInput.isVisible())) {
      await this.filtersToggleButton.click();
      await this.searchInput.waitFor({ state: 'visible' });
    }
  }

  async searchFor(query: string): Promise<void> {
    await this.openFiltersIfCollapsed();
    await this.searchInput.fill(query);
    await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/products/search') && res.status() === 200
      ),
      this.searchSubmitButton.click(),
    ]);
  }

  async resetSearch(): Promise<void> {
    await this.openFiltersIfCollapsed();
    await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().includes('/products') && res.status() === 200
      ),
      this.searchResetButton.click(),
    ]);
  }

  async sortBy(option: SortOption): Promise<void> {
    await this.openFiltersIfCollapsed();
    await Promise.all([
      this.page.waitForResponse(
        (res) => res.url().endsWith('/products') && res.status() === 200
      ),
      this.sortSelect.selectOption(option),
    ]);
  }

  async openProductByName(name: string): Promise<void> {
    await this.productNames.filter({ hasText: name }).first().click();
  }

  async getVisibleProductNames(): Promise<string[]> {
    const names = await this.productNames.allTextContents();
    return names.map((n) => n.trim());
  }

  async getVisibleProductPrices(): Promise<number[]> {
    const prices = await this.productPrices.allTextContents();
    return prices.map((p) => Number(p.replace(/[^0-9.]/g, '')));
  }
}
