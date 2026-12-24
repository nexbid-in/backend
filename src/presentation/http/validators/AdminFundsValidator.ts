import { z } from "zod";
import { PaymentStatus } from "../../../domain/entities/PaymentOrder";
import {
  MAX_RATE_CHANGE_REASON_LENGTH,
  MAX_VIRTUAL_CURRENCY_RATE,
  MIN_VIRTUAL_CURRENCY_RATE,
} from "../../../domain/entities/wallet/VirtualCurrencyRate";

/**
 * Request validation schemas for administrative platform revenue, payment reconciliation,
 * and wallet freeze/unfreeze oversight.
 */
export const getAdminPaymentsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z
    .enum(["ALL", PaymentStatus.PENDING, PaymentStatus.SUCCESS, PaymentStatus.FAILED])
    .optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
});

export const reconcilePaymentParamsSchema = z.object({
  paymentOrderId: z.string().trim().min(1, "Payment order ID is required"),
});

export const getAdminWalletsSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().optional(),
  status: z.enum(["ALL", "ACTIVE", "FROZEN", "SUSPENDED"]).optional(),
});

export const updateWalletStatusParamsSchema = z.object({
  userId: z.string().regex(/^X[A-Z]\d{5}$/, "Invalid user ID format"),
});

export const updateWalletStatusBodySchema = z.object({
  status: z.enum(["ACTIVE", "FROZEN"]),
});

export const getAdminCurrencyRateQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export const updateAdminCurrencyRateBodySchema = z.object({
  rate: z.coerce
    .number()
    .finite("Rate must be a valid number")
    .min(
      MIN_VIRTUAL_CURRENCY_RATE,
      `Rate must be at least ${MIN_VIRTUAL_CURRENCY_RATE}`
    )
    .max(
      MAX_VIRTUAL_CURRENCY_RATE,
      `Rate cannot exceed ${MAX_VIRTUAL_CURRENCY_RATE}`
    ),
  reason: z
    .string()
    .trim()
    .max(
      MAX_RATE_CHANGE_REASON_LENGTH,
      `Reason cannot exceed ${MAX_RATE_CHANGE_REASON_LENGTH} characters`
    )
    .optional(),
});
