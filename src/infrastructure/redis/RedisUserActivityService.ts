import { IUserActivityService } from "../../application/interface/services/IUserActivityService";
import { IUserRepository } from "../../domain/repositories/user/IUserRepository";
import redis from "../config/redis";
import { logger } from "../logging/logger";

/**
 * User presence and activity tracking service with Redis cooldown debouncing.
 *
 * Uses `SET user:last_active_cooldown:{userId} 1 EX 300 NX` to ensure that frequent API
 * requests only trigger a persistent database update once per 5-minute cooldown window.
 */
export class RedisUserActivityService implements IUserActivityService {
  constructor(
    private readonly _userRepo: IUserRepository,
    private readonly _cooldownInSeconds: number = 300
  ) {}

  async recordActivity(userId: string): Promise<void> {
    try {
      const key = `user:last_active_cooldown:${userId}`;
      const result = await redis.set(key, "1", "EX", this._cooldownInSeconds, "NX");

      if (result === "OK") {
        await this._userRepo.updateLastActive(userId);
      }
    } catch (error) {
      logger.warn({ err: error, userId }, "Failed to record user activity");
    }
  }
}
