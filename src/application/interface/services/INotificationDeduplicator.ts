/**
 * Distributed deduplication guard preventing duplicate notifications
 * when background jobs or retries re-emit the same logical event.
 */
export interface INotificationDeduplicator {
  /**
   * Attempts to claim an idempotency key for a bounded TTL.
   * Returns `true` if this is the first occurrence, or `false` if already claimed.
   */
  acquire(dedupKey: string, ttlSeconds?: number): Promise<boolean>;
}
