import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IOtpService } from "../../interface/services/IOtpService";
import {
  IOtpSessionService,
  OtpSessionData,
} from "../../interface/services/IOtpSessionService";

/**
 * Validates submitted OTP codes against stored session hashes, enforces maximum attempt thresholds,
 * and clears consumed OTP sessions.
 */
export class OtpVerificationService {
  private static readonly MAX_ATTEMPTS = 5;

  constructor(
    private readonly _otpSessionService: IOtpSessionService,
    private readonly _otpService: IOtpService
  ) {}

  async verify(params: {
    email: string;
    otp: string;
    expectedPurpose?: "RESET_PASSWORD";
  }): Promise<OtpSessionData | undefined> {
    const { email, otp, expectedPurpose } = params;
    const record = await this._otpSessionService.get(email);

    if (!record) {
      throw new AppError(ErrorCodes.OTP_EXPIRED);
    }

    if (expectedPurpose && record.data?.purpose !== expectedPurpose) {
      throw new AppError(ErrorCodes.OTP_EXPIRED);
    }

    if (record.attempts >= OtpVerificationService.MAX_ATTEMPTS) {
      throw new AppError(ErrorCodes.OTP_TOO_MANY_ATTEMPTS);
    }

    const isValid = await this._otpService.compare(otp, record.otpHash);
    if (!isValid) {
      await this._otpSessionService.incrementAttempts(email);
      throw new AppError(ErrorCodes.OTP_INVALID);
    }

    return record.data;
  }

  async consume(email: string): Promise<void> {
    await this._otpSessionService.delete(email);
  }
}
