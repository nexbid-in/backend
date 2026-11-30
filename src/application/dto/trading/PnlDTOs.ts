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
  netRealizedPnL: number;
  unrealizedPnL: number;
  chargesBreakdown: PnlChargesBreakdownDTO;
}

export interface PnlSymbolSummaryDTO {
  symbol: string;
  exchange: string;
  quantity: number;
  buyAvg: number;
  buyValue: number;
  sellAvg: number;
  sellValue: number;
  netRealizedPnL: number;
  unrealizedPnL: number;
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
