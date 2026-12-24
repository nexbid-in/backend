import {
  VirtualCurrencyConfigSnapshot,
  VirtualCurrencyRateHistoryEntry,
} from "../../entities/wallet/VirtualCurrencyRate";

export interface RateHistoryQueryOptions {
  page: number;
  limit: number;
}

export interface PaginatedRateHistoryResult {
  items: VirtualCurrencyRateHistoryEntry[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Persistence contract for the dynamic virtual currency exchange rate and its audit history.
 */
export interface IVirtualCurrencyRateRepository {
  getCurrentConfig(): Promise<VirtualCurrencyConfigSnapshot | null>;

  updateRateWithHistory(input: {
    previousRate: number;
    newRate: number;
    reason: string | null;
    updatedById: string;
  }): Promise<{
    config: VirtualCurrencyConfigSnapshot;
    historyEntry: VirtualCurrencyRateHistoryEntry;
  }>;

  getHistory(
    options: RateHistoryQueryOptions
  ): Promise<PaginatedRateHistoryResult>;
}
