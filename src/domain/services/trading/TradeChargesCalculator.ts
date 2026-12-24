import { Decimal } from "decimal.js";
import { OrderSide, ProductType } from "../../entities/trading/Order";
import { Money, MoneyInput } from "../../value-objects/Money";
import { TradeCharges } from "../../value-objects/trading/TradeCharges";

/**
 * Calculates brokerage, regulatory taxes, and statutory transaction charges
 * adhering to Indian Stock Market regulations (SEBI, NSE, Indian Stamp Act, and Income Tax Act).
 */
export class TradeChargesCalculator {
  // Standard discount broker model: 0.03% of turnover capped at flat ₹20 per executed order.
  private static readonly INTRADAY_BROKERAGE_PCT = new Decimal("0.0003");
  private static readonly MAX_INTRADAY_BROKERAGE = Money.of(20.0);

  // NSE cash market turnover transaction fee: 0.00297% (₹297 per crore).
  private static readonly NSE_EXCHANGE_RATE = new Decimal("0.0000297");

  // SEBI regulatory turnover charge: ₹10 per crore (0.0001%).
  private static readonly SEBI_RATE = new Decimal("0.000001");

  // GST: 18% levied on service charges (Brokerage + Exchange Turnover + SEBI).
  private static readonly GST_RATE = new Decimal("0.18");

  // Securities Transaction Tax (STT): 0.1% on buy & sell for delivery (CNC), rounded to nearest rupee.
  private static readonly STT_CNC_RATE = new Decimal("0.001");

  // Securities Transaction Tax (STT): 0.025% on sell turnover only for intraday (MIS), rounded to nearest rupee.
  private static readonly STT_MIS_SELL_RATE = new Decimal("0.00025");

  // Indian Stamp Act (2019): Levied strictly on BUY turnover (0.015% for CNC, 0.003% for MIS), rounded to nearest rupee.
  private static readonly STAMP_DUTY_CNC_BUY = new Decimal("0.00015");
  private static readonly STAMP_DUTY_MIS_BUY = new Decimal("0.00003");

  public static calculate(
    side: OrderSide,
    productType: ProductType,
    quantity: number,
    price: MoneyInput
  ): TradeCharges {
    const priceMoney = Money.of(price);
    if (quantity <= 0 || !priceMoney.isPositive()) {
      return TradeCharges.zero();
    }

    const turnover = priceMoney.multiply(quantity);
    const turnoverDec = turnover.toDecimal();

    let brokerage = Money.zero();
    if (productType === ProductType.MIS) {
      const calcBrokerage = Money.of(turnoverDec.times(this.INTRADAY_BROKERAGE_PCT));
      brokerage = calcBrokerage.isGreaterThan(this.MAX_INTRADAY_BROKERAGE)
        ? this.MAX_INTRADAY_BROKERAGE
        : calcBrokerage;
    } else {
      brokerage = Money.zero();
    }

    let stt = Money.zero();
    if (productType === ProductType.CNC) {
      const sttDec = turnoverDec.times(this.STT_CNC_RATE).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
      stt = Money.of(sttDec);
    } else if (productType === ProductType.MIS && side === OrderSide.SELL) {
      const sttDec = turnoverDec.times(this.STT_MIS_SELL_RATE).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
      stt = Money.of(sttDec);
    }

    const exchangeTurnoverCharges = Money.of(turnoverDec.times(this.NSE_EXCHANGE_RATE));

    const sebiCharges = Money.of(turnoverDec.times(this.SEBI_RATE));

    let stampDuty = Money.zero();
    if (side === OrderSide.BUY) {
      const stampRate =
        productType === ProductType.CNC ? this.STAMP_DUTY_CNC_BUY : this.STAMP_DUTY_MIS_BUY;
      const stampDec = turnoverDec.times(stampRate).toDecimalPlaces(0, Decimal.ROUND_HALF_UP);
      stampDuty = Money.of(stampDec);
    }

    const taxableAmount = brokerage.add(exchangeTurnoverCharges).add(sebiCharges);
    const gst = Money.of(taxableAmount.toDecimal().times(this.GST_RATE));

    const totalCharges = brokerage
      .add(stt)
      .add(exchangeTurnoverCharges)
      .add(sebiCharges)
      .add(stampDuty)
      .add(gst);

    return TradeCharges.create({
      brokerage,
      stt,
      exchangeTurnoverCharges,
      sebiCharges,
      stampDuty,
      gst,
      totalCharges,
    });
  }
}
