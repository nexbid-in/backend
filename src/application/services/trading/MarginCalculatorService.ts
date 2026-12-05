import { ProductType } from "../../../domain/entities/trading/Order";
import { Money } from "../../../domain/value-objects/Money";

// Standard Indian discount broker leverage policy:
// CNC (Delivery) requires 100% margin (1x leverage).
// MIS (Intraday) permits 5x leverage (20% margin) capped under SEBI peak margin regulations.
export const DEFAULT_PRODUCT_LEVERAGES: Readonly<Record<ProductType, number>> = {
  [ProductType.CNC]: 1,
  [ProductType.MIS]: 5,
};

/**
 * Calculates required collateral margin per product type using configurable leverage policies.
 */
export class MarginCalculatorService {
  constructor(
    private readonly _leverageByProduct: Readonly<Record<ProductType, number>> = DEFAULT_PRODUCT_LEVERAGES
  ) {}

  getLeverage(productType: ProductType): number {
    return this._leverageByProduct[productType] ?? 1;
  }

  calculateRequiredMargin(
    productType: ProductType,
    quantity: number,
    price: number
  ): number {
    const totalOrderValue = +(quantity * price).toFixed(2);
    const leverage = this.getLeverage(productType);

    if (leverage <= 1) {
      return totalOrderValue;
    }

    return +(totalOrderValue / leverage).toFixed(2);
  }

  calculateRequiredMarginMoney(
    productType: ProductType,
    quantity: number,
    price: Money
  ): Money {
    const totalOrderValue = price.multiply(quantity);
    const leverage = this.getLeverage(productType);

    if (leverage <= 1) {
      return totalOrderValue;
    }

    return totalOrderValue.divide(leverage);
  }
}
