import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const MIN_VIRTUAL_CURRENCY_RATE = 1;
export const MAX_VIRTUAL_CURRENCY_RATE = 10_000;
export const MAX_RATE_CHANGE_REASON_LENGTH = 250;

export interface CurrencyRateAdminSnapshot {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
}

export interface VirtualCurrencyConfigSnapshot {
  id: string;
  rate: number;
  updatedAt: Date;
  updatedBy: CurrencyRateAdminSnapshot | null;
}

export interface VirtualCurrencyRateHistoryEntry {
  id: string;
  previousRate: number;
  newRate: number;
  reason: string | null;
  updatedBy: CurrencyRateAdminSnapshot | null;
  createdAt: Date;
}

/**
 * Normalizes and validates a virtual currency conversion rate (virtual units per 1 INR).
 */
export function normalizeVirtualCurrencyRate(rate: number): number {
  if (
    !Number.isFinite(rate) ||
    rate < MIN_VIRTUAL_CURRENCY_RATE ||
    rate > MAX_VIRTUAL_CURRENCY_RATE
  ) {
    throw new AppError(ErrorCodes.INVALID_CURRENCY_RATE);
  }
  return Number(rate.toFixed(2));
}

export function normalizeRateChangeReason(reason?: string | null): string | null {
  const trimmed = reason?.trim() ?? "";
  if (!trimmed) {
    return null;
  }
  if (trimmed.length > MAX_RATE_CHANGE_REASON_LENGTH) {
    throw new AppError(ErrorCodes.VALIDATION_FAILED);
  }
  return trimmed;
}
