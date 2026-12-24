import { IPriceAlertRepository } from "../../../domain/repositories/alerts/IPriceAlertRepository";
import {
  GetPriceAlertsQueryDTO,
  PriceAlertDTO,
} from "../../dto/alerts/PriceAlertDTOs";
import { IGetPriceAlertsUseCase } from "../../interface/use-cases/alerts/IGetPriceAlertsUseCase";
import { PriceAlertDTOMapper } from "../../mapper/alerts/PriceAlertDTOMapper";

/**
 * Lists the authenticated user's price alerts sorted newest-first, optionally filtered by symbol.
 */
export class GetPriceAlertsUseCase implements IGetPriceAlertsUseCase {
  constructor(private readonly _alertRepo: IPriceAlertRepository) {}

  async execute(
    userId: string,
    query: GetPriceAlertsQueryDTO
  ): Promise<{ alerts: PriceAlertDTO[] }> {
    const views = await this._alertRepo.findByUser(userId, query.symbol);
    return {
      alerts: views.map((view) => PriceAlertDTOMapper.toDTO(view)),
    };
  }
}
