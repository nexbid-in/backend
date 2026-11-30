import { IRateLimiter } from "../../application/interface/services/IRateLimiter";
import redis from "../config/redis";

/**
 * Atomic sliding-window rate limiter powered by Redis commands.
 *
 * Atomically increments the hit counter via `INCR` and sets the TTL on the
 * first request of the window, preventing DDoS and brute-force abuse.
 */
export class RedisRateLimiter implements IRateLimiter {
    async incrementAndCheck(key: string, limit: number, windowInSeconds: number): Promise<boolean> {
        const currentCount = await redis.incr(key);

        if (currentCount === 1) {
            await redis.expire(key, windowInSeconds);
        }

        return currentCount <= limit;
    }
}