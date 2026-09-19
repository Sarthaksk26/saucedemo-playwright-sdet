import { type Locator, type Page } from "@playwright/test";
import { Header } from "../components/Header";
import { ProductCard } from "../components/ProductCard";

export class ProductsPage {
  readonly page: Page;
  readonly header: Header;
  readonly pageHeading: Locator;
  readonly productCards: Locator;

  constructor(page: Page) {
    this.page = page;
    this.header = new Header(page);
    this.pageHeading = page.getByTestId("title");
    this.productCards = page.getByTestId("inventory-item");
  }

  getProduct(productName: string): ProductCard {
    const card = this.productCards.filter({
      has: this.page
        .getByTestId("inventory-item-name")
        .filter({ hasText: productName }),
    });
    return new ProductCard(card);
  }
}
