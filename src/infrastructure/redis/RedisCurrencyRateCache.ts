import { ICurrencyRateCache } from "../../application/services/wallet/VirtualCurrencyRateService";
import redis from "../config/redis";
import { logger } from "../logging/logger";

const CURRENCY_RATE_CACHE_KEY = "platform:virtual_currency_rate";
const CURRENCY_RATE_CACHE_TTL_SECONDS = 3600;

/**
 * Redis-backed cache storing the active virtual currency conversion rate.
 */
export class RedisCurrencyRateCache implements ICurrencyRateCache {
  async get(): Promise<number | null> {
    try {
      const raw = await redis.get(CURRENCY_RATE_CACHE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = Number(raw);
      return Number.isFinite(parsed) && parsed > 0 ? parsed : null;
    } catch (error) {
      logger.warn({ error }, "Failed to read virtual currency rate from Redis");
      return null;
    }
  }

  async set(rate: number): Promise<void> {
    try {
      await redis.set(
        CURRENCY_RATE_CACHE_KEY,
        String(rate),
        "EX",
        CURRENCY_RATE_CACHE_TTL_SECONDS
      );
    } catch (error) {
      logger.warn({ error, rate }, "Failed to cache virtual currency rate in Redis");
    }
  }
}
