import {
  GetPriceAlertsQueryDTO,
  PriceAlertDTO,
} from "../../../dto/alerts/PriceAlertDTOs";

export interface IGetPriceAlertsUseCase {
  execute(
    userId: string,
    query: GetPriceAlertsQueryDTO
  ): Promise<{ alerts: PriceAlertDTO[] }>;
}
