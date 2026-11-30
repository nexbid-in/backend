import { StockOverviewStats } from "../../../domain/services/market/StockPerformanceCalculator";

export interface IStockStatsCacheService {
  getOverviewStats(symbol: string, dateKey: string): Promise<StockOverviewStats | null>;
  setOverviewStats(
    symbol: string,
    dateKey: string,
    stats: StockOverviewStats
  ): Promise<void>;
}
