import { IOtpSessionService, OtpSessionData } from "../../application/interface/services/IOtpSessionService";
import redis from "../config/redis";


/**
 * Redis-backed store for one-time password verification sessions.
 *
 * Persists hashed OTPs, attempt counters, and optional registration metadata
 * with a 300-second (5-minute) TTL. Preserves remaining session TTL across
 * failed attempt increments using the `KEEPTTL` flag.
 */
export class RedisOtpSessionService implements IOtpSessionService {
    private TTL = 300;

    private key(email: string): string {
        return `email_otp: ${email}`;
    }

    async save(email: string, otpHash: string, data?: OtpSessionData): Promise<void> {
        await redis.set(
            this.key(email),
            JSON.stringify({ otpHash, attempts: 0, data }),
            "EX",
            this.TTL
        );
    }

    async get(email: string): Promise<{ otpHash: string; attempts: number; data?: OtpSessionData } | null> {
        const rawData = await redis.get(this.key(email));
        return rawData ? (JSON.parse(rawData) as { otpHash: string; attempts: number; data?: OtpSessionData }) : null;
    }

    async incrementAttempts(email: string): Promise<void> {
        const data = await this.get(email);
        if (!data) return;

        data.attempts += 1;
        await redis.set(
            this.key(email),
            JSON.stringify(data),
            "KEEPTTL"
        );
    }

    async delete(email: string): Promise<void> {
        await redis.del(this.key(email));
    }
}