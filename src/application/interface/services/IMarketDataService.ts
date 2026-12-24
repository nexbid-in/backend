import { Candle } from "../../../domain/entities/market/Candle";
import { MarketTick } from "../../../domain/entities/market/MarketTick";
import { MarketQuote } from "../../../domain/entities/market/MarketQuote";

/**
 * Result contract for verifying ticker availability and live quote existence against market feeds.
 */
export interface SymbolVerificationResult {
  valid: boolean;
  ltp?: number;
  description?: string;
  exchange?: string;
}

/**
 * Port for fetching current market price snapshots for instruments.
 */
export interface IMarketQuoteReader {
  getQuote(symbol: string): Promise<MarketQuote | null>;
}

/**
 * Port for reading market depth snapshots (top bids and asks).
 */
export interface IMarketDepthReader {
  getMarketDepth(symbol: string): Promise<Partial<MarketQuote> | null>;
}

/**
 * Port for reading historical OHLCV candle records across custom resolutions.
 */
export interface IHistoricalMarketDataReader {
  getHistoricalCandles(
    symbol: string,
    resolution: string,
    from: number,
    to: number
  ): Promise<Candle[]>;
}

/**
 * Port for validating ticker symbol presence against broker market feeds.
 */
export interface IMarketSymbolVerifier {
  verifySymbol(symbol: string): Promise<SymbolVerificationResult>;
}

/**
 * Port for managing broker WebSocket symbol subscriptions and streaming live ticks.
 */
export interface IMarketStreamService {
  subscribe(symbols: string[]): Promise<void>;
  unsubscribe(symbols: string[]): Promise<void>;
  onTick(callback: (tick: MarketTick) => void): void;
}

/**
 * Composite market data facade combining quote, depth, historical, verification, and streaming ports.
 */
export interface IMarketDataService
  extends IMarketQuoteReader,
    IMarketDepthReader,
    IHistoricalMarketDataReader,
    IMarketSymbolVerifier,
    IMarketStreamService {}