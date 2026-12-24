import {
  PriceAlertCondition,
  PriceAlertStatus,
} from "../../../domain/entities/alerts/PriceAlert";

export interface PriceAlertDTO {
  id: string;
  symbol: string;
  exchange: string;
  stockId: string | null;
  stockName: string | null;
  condition: PriceAlertCondition;
  targetPrice: number;
  note: string | null;
  status: PriceAlertStatus;
  triggeredPrice: number | null;
  triggeredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GetPriceAlertsQueryDTO {
  symbol?: string;
}

export interface CreatePriceAlertRequestDTO {
  symbol: string;
  exchange?: string;
  condition: PriceAlertCondition;
  targetPrice: number;
  note?: string;
}

export interface UpdatePriceAlertRequestDTO {
  condition?: PriceAlertCondition;
  targetPrice?: number;
  note?: string | null;
  status?: PriceAlertStatus;
}
