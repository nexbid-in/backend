import { z } from "zod";
import {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "../../../domain/entities/support/SupportTicket";

const attachmentUrlsSchema = z
  .array(z.string().trim().url("Invalid attachment URL"))
  .max(3, "At most 3 attachments are allowed per message")
  .optional();

export const ticketParamsSchema = z.object({
  id: z.string().uuid("Invalid ticket ID format"),
});

export const createTicketSchema = z.object({
  category: z.nativeEnum(TicketCategory),
  priority: z.nativeEnum(TicketPriority).optional(),
  subject: z
    .string()
    .trim()
    .min(3, "Subject must be at least 3 characters")
    .max(150, "Subject cannot exceed 150 characters"),
  description: z
    .string()
    .trim()
    .min(10, "Description must be at least 10 characters")
    .max(4000, "Description cannot exceed 4000 characters"),
  relatedOrderId: z.string().uuid("Invalid order ID format").optional(),
  relatedPaymentOrderId: z
    .string()
    .trim()
    .min(1, "Invalid payment order ID")
    .max(64)
    .optional(),
  attachmentUrls: attachmentUrlsSchema,
});

export const replyTicketSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message body is required")
    .max(4000, "Message cannot exceed 4000 characters"),
  attachmentUrls: attachmentUrlsSchema,
});

export const adminReplyTicketSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message body is required")
    .max(4000, "Message cannot exceed 4000 characters"),
  attachmentUrls: attachmentUrlsSchema,
  nextStatus: z
    .enum([
      TicketStatus.IN_PROGRESS,
      TicketStatus.WAITING_ON_USER,
      TicketStatus.RESOLVED,
    ])
    .optional(),
});

export const adminUpdateTicketStatusSchema = z
  .object({
    status: z.nativeEnum(TicketStatus).optional(),
    priority: z.nativeEnum(TicketPriority).optional(),
  })
  .refine((data) => data.status !== undefined || data.priority !== undefined, {
    message: "At least one of status or priority must be provided",
  });

export const getUserTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.nativeEnum(TicketStatus).optional(),
  category: z.nativeEnum(TicketCategory).optional(),
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});

export const getAdminTicketsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(10),
  status: z.nativeEnum(TicketStatus).optional(),
  category: z.nativeEnum(TicketCategory).optional(),
  priority: z.nativeEnum(TicketPriority).optional(),
  awaitingAdminReply: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => (val === undefined ? undefined : val === "true")),
  search: z
    .string()
    .trim()
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
