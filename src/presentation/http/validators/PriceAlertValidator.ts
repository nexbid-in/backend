import { z } from "zod";
import {
  MAX_PRICE_ALERT_NOTE_LENGTH,
  PriceAlertCondition,
  PriceAlertStatus,
} from "../../../domain/entities/alerts/PriceAlert";

export const alertParamsSchema = z.object({
  alertId: z.string().uuid("Invalid alert ID format"),
});

export const getAlertsQuerySchema = z.object({
  symbol: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val.toUpperCase() : undefined)),
});

export const createPriceAlertSchema = z.object({
  symbol: z
    .string()
    .trim()
    .min(1, "Symbol is required")
    .max(30, "Symbol cannot exceed 30 characters")
    .transform((val) => val.toUpperCase()),
  exchange: z
    .string()
    .trim()
    .min(1)
    .max(16)
    .optional()
    .transform((val) => (val ? val.toUpperCase() : undefined)),
  condition: z.nativeEnum(PriceAlertCondition),
  targetPrice: z.coerce
    .number()
    .finite("Target price must be a valid number")
    .positive("Target price must be greater than 0"),
  note: z
    .string()
    .trim()
    .max(
      MAX_PRICE_ALERT_NOTE_LENGTH,
      `Note cannot exceed ${MAX_PRICE_ALERT_NOTE_LENGTH} characters`
    )
    .optional(),
});

export const updatePriceAlertSchema = z
  .object({
    condition: z.nativeEnum(PriceAlertCondition).optional(),
    targetPrice: z.coerce
      .number()
      .finite("Target price must be a valid number")
      .positive("Target price must be greater than 0")
      .optional(),
    note: z
      .string()
      .trim()
      .max(
        MAX_PRICE_ALERT_NOTE_LENGTH,
        `Note cannot exceed ${MAX_PRICE_ALERT_NOTE_LENGTH} characters`
      )
      .nullable()
      .optional(),
    status: z.nativeEnum(PriceAlertStatus).optional(),
  })
  .refine(
    (data) =>
      data.condition !== undefined ||
      data.targetPrice !== undefined ||
      data.note !== undefined ||
      data.status !== undefined,
    { message: "At least one field must be provided for update" }
  );
