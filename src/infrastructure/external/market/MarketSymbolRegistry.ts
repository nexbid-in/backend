import { IMarketSymbolRegistry } from "../../../application/interface/services/IMarketSymbolRegistry";
import { MarketSymbolMapper } from "./MarketSymbolMapper";

/**
 * Application registry for instrument ticker resolution.
 * Delegates symbol mapping between internal domain entities and external exchange feeds.
 */
export class MarketSymbolRegistry implements IMarketSymbolRegistry {
  constructor(private readonly _mapper: MarketSymbolMapper = new MarketSymbolMapper()) {}

  init(stocks: Array<{ symbol: string; feedSymbol?: string | null }>): void {
    this._mapper.init(stocks);
  }

  register(symbol: string, feedSymbol: string): void {
    this._mapper.register(symbol, feedSymbol);
  }

  unregister(symbol: string): void {
    this._mapper.unregister(symbol);
  }

  hasSymbol(symbol: string): boolean {
    return this._mapper.hasSymbol(symbol);
  }

  toFeedSymbol(symbol: string): string {
    return this._mapper.toFeedSymbol(symbol);
  }

  fromFeedSymbol(feedSymbol: string): string {
    return this._mapper.fromFeedSymbol(feedSymbol);
  }
}
