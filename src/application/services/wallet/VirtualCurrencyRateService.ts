import { IVirtualCurrencyRateRepository } from "../../../domain/repositories/wallet/IVirtualCurrencyRateRepository";
import { ILogger } from "../../interface/services/ILogger";
import { IVirtualCurrencyRateService } from "../../interface/services/IVirtualCurrencyRateService";

export interface ICurrencyRateCache {
  get(): Promise<number | null>;
  set(rate: number): Promise<void>;
}

/**
 * Resolves the active virtual currency exchange rate with Redis caching,
 * PostgreSQL persistence lookup, and `.env` default fallback.
 */
export class VirtualCurrencyRateService implements IVirtualCurrencyRateService {
  constructor(
    private readonly _rateRepo: IVirtualCurrencyRateRepository,
    private readonly _cache: ICurrencyRateCache,
    private readonly _defaultRate: number,
    private readonly _logger: ILogger
  ) {}

  getDefaultRate(): number {
    return this._defaultRate;
  }

  async getCurrentRate(): Promise<number> {
    const cached = await this._cache.get();
    if (cached !== null) {
      return cached;
    }

    try {
      const config = await this._rateRepo.getCurrentConfig();
      const rate = config ? config.rate : this._defaultRate;
      await this._cache.set(rate);
      return rate;
    } catch (error) {
      this._logger.warn(
        { error },
        "Failed to load virtual currency rate from DB; falling back to default rate"
      );
      return this._defaultRate;
    }
  }

  async setCachedRate(rate: number): Promise<void> {
    await this._cache.set(rate);
  }
}
