import { IGetMarketStatusUseCase } from "../../interface/use-cases/trading/IGetMarketStatusUseCase";
import {
  MarketHoursService,
  MarketStatusInfo,
} from "../../services/trading/MarketHoursService";

/**
 * Returns current exchange session operating state in Indian Standard Time (UTC+05:30),
 * indicating whether regular trading, MIS intraday, or AMOs are currently permitted.
 */
export class GetMarketStatusUseCase implements IGetMarketStatusUseCase {
  constructor(private readonly _enforceMarketHours: boolean) {}

  execute(): MarketStatusInfo {
    return MarketHoursService.getMarketStatus(this._enforceMarketHours);
  }
}
