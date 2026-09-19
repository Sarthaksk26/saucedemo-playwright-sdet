import { type Locator } from '@playwright/test';

export class ProductCard {
    readonly card: Locator;
    readonly name: Locator;
    readonly price: Locator;
    readonly addToCartButton: Locator;
    readonly removeButton: Locator;

    constructor(card: Locator) {
        this.card = card;
        this.name = card.getByTestId("inventory-item-name");
        this.price = card.getByTestId("inventory-item-price");
        this.addToCartButton = card.getByRole("button", { name: "Add to cart" });
        this.removeButton = card.getByRole("button", { name: "Remove" });
    }

    async addToCart(): Promise<void> {
        await this.addToCartButton.click();
    }

    async remove(): Promise<void> {
        await this.removeButton.click();
    }
}