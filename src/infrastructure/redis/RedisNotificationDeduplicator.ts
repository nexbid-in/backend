import redis from "../config/redis";
import { logger } from "../logging/logger";
import { INotificationDeduplicator } from "../../application/interface/services/INotificationDeduplicator";

const DEFAULT_TTL_SECONDS = 24 * 60 * 60; // 24 hours

/**
 * Redis-backed idempotency guard for notification dispatch.
 *
 * Uses atomic `SET ... NX EX` so duplicate retries across crons or event handlers
 * do not emit repeated notifications. Fails open if Redis is temporarily unavailable
 * so PostgreSQL's unique `dedupKey` remains the final safeguard.
 */
export class RedisNotificationDeduplicator implements INotificationDeduplicator {
  async acquire(
    dedupKey: string,
    ttlSeconds: number = DEFAULT_TTL_SECONDS
  ): Promise<boolean> {
    try {
      const key = `notif:dedup:${dedupKey}`;
      const result = await redis.set(key, "1", "EX", ttlSeconds, "NX");
      return result === "OK";
    } catch (error) {
      logger.warn(
        { error, dedupKey },
        "Redis notification deduplication check failed; failing open"
      );
      return true;
    }
  }
}
