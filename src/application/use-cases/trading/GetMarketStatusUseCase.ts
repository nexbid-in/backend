import { IGetMarketStatusUseCase } from "../../interface/use-cases/trading/IGetMarketStatusUseCase";
import {
  MarketHoursService,
  MarketStatusInfo,
} from "../../services/trading/MarketHoursService";

export class GetMarketStatusUseCase implements IGetMarketStatusUseCase {
  constructor(private readonly enforceMarketHours: boolean) {}

  execute(): MarketStatusInfo {
    return MarketHoursService.getMarketStatus(this.enforceMarketHours);
  }
}
