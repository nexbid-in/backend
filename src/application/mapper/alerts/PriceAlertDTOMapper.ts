import { PriceAlertView } from "../../../domain/repositories/alerts/IPriceAlertRepository";
import { PriceAlertDTO } from "../../dto/alerts/PriceAlertDTOs";

/**
 * Pure DTO mapper transforming `PriceAlertView` projections into API responses.
 */
export class PriceAlertDTOMapper {
  static toDTO(view: PriceAlertView): PriceAlertDTO {
    return {
      id: view.alert.id,
      symbol: view.alert.symbol,
      exchange: view.alert.exchange,
      stockId: view.alert.stockId,
      stockName: view.stockName,
      condition: view.alert.condition,
      targetPrice: view.alert.targetPrice,
      note: view.alert.note,
      status: view.alert.status,
      triggeredPrice: view.alert.triggeredPrice,
      triggeredAt: view.alert.triggeredAt
        ? view.alert.triggeredAt.toISOString()
        : null,
      createdAt: view.alert.createdAt.toISOString(),
      updatedAt: view.alert.updatedAt.toISOString(),
    };
  }
}
