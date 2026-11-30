export type PnlViewType = "COMBINED" | "REALIZED" | "UNREALIZED";
export type PnlSegment = "ALL" | "CNC" | "MIS" | "COMBINED" | "DELIVERY" | "INTRADAY";

export interface PnlStatementQueryDTO {
  from?: Date;
  to?: Date;
  symbol?: string;
  pnlType?: PnlViewType;
  segment?: PnlSegment;
}

export interface PnlChargesBreakdownDTO {
  brokerage: number;
  stt: number;
  exchangeTurnoverCharges: number;
  sebiCharges: number;
  stampDuty: number;
  gst: number;
  totalCharges: number;
}

export interface PnlHeatmapDayDTO {
  // Calendar date formatted as 'YYYY-MM-DD' in Indian Standard Time
  date: string;
  grossPnL: number;
  netPnL: number;
  tradesCount: number;
}

export interface PnlHeatmapSummaryDTO {
  greenDays: number;
  redDays: number;
  days: PnlHeatmapDayDTO[];
}

export interface PnlSummaryDTO {
  realizedPnL: number;
  charges: number;
  // Net realized P&L after deducting all statutory taxes and brokerage
  netRealizedPnL: number;
  // Mark-to-Market (MTM) P&L on active unclosed lots
  unrealizedPnL: number;
  chargesBreakdown: PnlChargesBreakdownDTO;
}

export interface PnlSymbolSummaryDTO {
  symbol: string;
  exchange: string;
  // Matched closed lot quantity
  quantity: number;
  buyAvg: number;
  buyValue: number;
  sellAvg: number;
  sellValue: number;
  netRealizedPnL: number;
  unrealizedPnL: number;
  // Residual open inventory still held
  openQuantity: number;
}

export interface GetPnlStatementResponseDTO {
  summary: PnlSummaryDTO;
  heatmap: PnlHeatmapSummaryDTO;
  symbols: PnlSymbolSummaryDTO[];
  fromDate?: Date;
  toDate?: Date;
  segment: PnlSegment;
}
