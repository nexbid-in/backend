import { ILogger } from "../../interface/services/ILogger";
import {
  IMarketDepthReader,
  IMarketQuoteReader,
} from "../../interface/services/IMarketDataService";

/**
 * Resolves the best available last traded price snapshot for an instrument
 * prior to deactivation so deactivated holdings can freeze at that price.
 */
export class StockPriceSnapshotService {
  constructor(
    private readonly _quoteReader: IMarketQuoteReader,
    private readonly _depthReader: IMarketDepthReader,
    private readonly _logger: ILogger
  ) {}

  async resolveFrozenPrice(symbol: string): Promise<number | null> {
    try {
      const quote = await this._quoteReader.getQuote(symbol);
      if (quote?.ltp && quote.ltp > 0) {
        return quote.ltp;
      }

      const depth = await this._depthReader.getMarketDepth(symbol);
      if (depth?.ltp && depth.ltp > 0) {
        return depth.ltp;
      }
      if (depth?.close && depth.close > 0) {
        return depth.close;
      }
    } catch (err) {
      this._logger.warn(
        { err, symbol },
        "Failed to resolve live quote snapshot during instrument deactivation"
      );
    }

    return null;
  }
}
