import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IEmailService } from "../../interface/services/IEmailService";
import { IOtpService } from "../../interface/services/IOtpService";
import {
  IOtpSessionService,
  OtpSessionData,
} from "../../interface/services/IOtpSessionService";
import { IRateLimiter } from "../../interface/services/IRateLimiter";

/**
 * Enforces OTP dispatch rate limits, hashes OTP codes, stores session payloads,
 * and transmits verification codes via email.
 */
export class OtpDispatchService {
  constructor(
    private readonly _otpSessionService: IOtpSessionService,
    private readonly _otpService: IOtpService,
    private readonly _emailService: IEmailService,
    private readonly _rateLimiter: IRateLimiter
  ) {}

  async checkRateLimit(
    rateLimitKey: string,
    maxRequests: number,
    windowSeconds: number
  ): Promise<void> {
    const isAllowed = await this._rateLimiter.incrementAndCheck(
      rateLimitKey,
      maxRequests,
      windowSeconds
    );

    if (!isAllowed) {
      throw new AppError(ErrorCodes.OTP_RATE_LIMIT_EXCEEDED);
    }
  }

  async generateAndSendOtp(params: {
    email: string;
    subject: string;
    sessionData?: OtpSessionData;
  }): Promise<void> {
    const otp = this._otpService.generate();
    const otpHash = await this._otpService.hash(otp);

    await this._otpSessionService.save(params.email, otpHash, params.sessionData);
    await this._emailService.sendOtp(params.email, params.subject, otp);
  }
}
