import {
  CreatePriceAlertRequestDTO,
  PriceAlertDTO,
} from "../../../dto/alerts/PriceAlertDTOs";

export interface ICreatePriceAlertUseCase {
  execute(
    userId: string,
    payload: CreatePriceAlertRequestDTO
  ): Promise<{ alert: PriceAlertDTO }>;
}
