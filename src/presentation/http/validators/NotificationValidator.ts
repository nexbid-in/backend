import { z } from "zod";
import { NotificationSeverity } from "../../../domain/entities/notification/Notification";

export const getNotificationsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  unreadOnly: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => val === "true"),
});

export const notificationParamsSchema = z.object({
  id: z.string().uuid("Invalid notification ID format"),
});

export const broadcastAnnouncementSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(160, "Title cannot exceed 160 characters"),
  message: z
    .string()
    .trim()
    .min(1, "Message is required")
    .max(1000, "Message cannot exceed 1000 characters"),
  severity: z.nativeEnum(NotificationSeverity).optional(),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

export const getBroadcastHistoryQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  severity: z.nativeEnum(NotificationSeverity).optional(),
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
