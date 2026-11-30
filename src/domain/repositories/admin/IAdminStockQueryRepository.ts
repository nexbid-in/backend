import { Stock } from "../../entities/Stock";

export interface AdminStockFilters {
  query?: string;
  type?: "ALL" | "EQUITY" | "INDEX";
  isActive?: boolean;
  isTradable?: boolean;
  page?: number;
  limit?: number;
}

export interface AdminStockMetrics {
  totalStocks: number;
  activeStocks: number;
  tradableStocks: number;
}

export interface AdminStockQueryResult {
  stocks: Stock[];
  total: number;
  metrics: AdminStockMetrics;
  orderCounts: Record<string, number>;
}

/**
 * Read-model query port for administrative stock directory oversight, status filtering,
 * and instrument order activity metrics.
 */
export interface IAdminStockQueryRepository {
  findAdminStocks(filters: AdminStockFilters): Promise<AdminStockQueryResult>;
}
