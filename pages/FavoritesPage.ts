import { type Locator, type Page } from '@playwright/test';

export class FavoritesPage {
  readonly page: Page;
  readonly pageTitle: Locator;
  readonly productNames: Locator;

  constructor(page: Page) {
    this.page = page;
    this.pageTitle = page.getByTestId('page-title');
    this.productNames = page.getByTestId('product-name');
  }

  async goto(): Promise<void> {
    await this.page.goto('/account/favorites');
    await this.pageTitle.waitFor({ state: 'visible' });
  }

  favoriteCard(favoriteId: string): Locator {
    return this.page.getByTestId(`favorite-${favoriteId}`);
  }
}
