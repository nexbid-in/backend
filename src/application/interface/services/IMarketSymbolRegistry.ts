/**
 * Port for managing broker feed symbol mappings and bidirectional aliases
 * between internal instrument tickers and exchange feed identifiers.
 */
export interface IMarketSymbolRegistry {
  init(stocks: Array<{ symbol: string; feedSymbol?: string | null }>): void;
  register(symbol: string, feedSymbol: string): void;
  unregister(symbol: string): void;
  hasSymbol(symbol: string): boolean;
  toFeedSymbol(symbol: string): string;
  fromFeedSymbol(feedSymbol: string): string;
}
