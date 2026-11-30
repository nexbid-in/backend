import { z } from "zod";

/**
 * Request validation schemas for market data endpoints (candlestick history, stock overview).
 */
export const getHistoricalCandlesQuerySchema = z.object({
  symbol: z.string().trim().min(1, "Symbol is required"),
  resolution: z.string().trim().default("15"),
  from: z.coerce.number().optional(),
  to: z.coerce.number().optional(),
});

export type GetHistoricalCandlesQuery = z.infer<typeof getHistoricalCandlesQuerySchema>;

export const getStockOverviewParamsSchema = z.object({
  symbol: z.string().trim().min(1, "Symbol is required"),
});

export type GetStockOverviewParams = z.infer<typeof getStockOverviewParamsSchema>;

