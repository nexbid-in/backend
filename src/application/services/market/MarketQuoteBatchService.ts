import { MarketQuote } from "../../../domain/entities/market/MarketQuote";
import { IMarketQuoteReader } from "../../interface/services/IMarketDataService";

/**
 * Concurrently fetches live market quotes for deduplicated ticker symbols.
 */
export class MarketQuoteBatchService {
  constructor(private readonly _quoteReader: IMarketQuoteReader) {}

  async fetchQuotes(
    symbols: Iterable<string>
  ): Promise<Map<string, MarketQuote | null>> {
    const uniqueSymbols = Array.from(new Set(symbols));
    const quotesBySymbol = new Map<string, MarketQuote | null>();

    if (uniqueSymbols.length === 0) {
      return quotesBySymbol;
    }

    const entries = await Promise.all(
      uniqueSymbols.map(async (symbol) => {
        const quote = await this._quoteReader.getQuote(symbol);
        return [symbol, quote] as const;
      })
    );

    for (const [symbol, quote] of entries) {
      quotesBySymbol.set(symbol, quote);
    }

    return quotesBySymbol;
  }
}
