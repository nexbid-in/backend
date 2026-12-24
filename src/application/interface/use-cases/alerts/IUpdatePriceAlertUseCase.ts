import {
  PriceAlertDTO,
  UpdatePriceAlertRequestDTO,
} from "../../../dto/alerts/PriceAlertDTOs";

export interface IUpdatePriceAlertUseCase {
  execute(
    userId: string,
    alertId: string,
    payload: UpdatePriceAlertRequestDTO
  ): Promise<{ alert: PriceAlertDTO }>;
}
