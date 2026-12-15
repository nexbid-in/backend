import { z } from "zod";
import { CommunityChannelType } from "../../../domain/entities/community/CommunityChannel";
import { CommunityMessageType } from "../../../domain/entities/community/CommunityMessage";
import { CommunityModerationAction } from "../../../domain/entities/community/CommunityModeration";
import {
  CommunityReportReason,
  CommunityReportStatus,
} from "../../../domain/entities/community/CommunityReport";

const attachmentUrlsSchema = z
  .array(z.string().trim().url("Invalid attachment URL"))
  .max(3, "At most 3 attachments are allowed per message")
  .optional();

const mentionedSymbolsSchema = z
  .array(z.string().trim().min(1).max(20))
  .max(5, "At most 5 stock symbols can be tagged")
  .optional();

const mentionedUserIdsSchema = z
  .array(z.string().trim().min(1).max(64))
  .max(10, "At most 10 users can be mentioned")
  .optional();

export const channelIdParamsSchema = z.object({
  channelId: z.string().uuid("Invalid channel ID format"),
});

export const messageIdParamsSchema = z.object({
  messageId: z.string().uuid("Invalid message ID format"),
});

export const moderationUserParamsSchema = z.object({
  userId: z.string().trim().min(1, "User ID is required").max(64),
});

export const reportIdParamsSchema = z.object({
  reportId: z.string().uuid("Invalid report ID format"),
});

export const getChannelsQuerySchema = z.object({
  includeArchived: z
    .enum(["true", "false"])
    .optional()
    .transform((val) => val === "true"),
});

export const getChannelMessagesQuerySchema = z.object({
  before: z.string().uuid("Invalid cursor message ID").optional(),
  limit: z.coerce.number().int().min(1).max(100).default(40),
});

export const sendCommunityMessageSchema = z
  .object({
    type: z.nativeEnum(CommunityMessageType).optional(),
    body: z
      .string()
      .trim()
      .max(2000, "Message cannot exceed 2000 characters")
      .optional(),
    parentMessageId: z.string().uuid("Invalid reply message ID").optional(),
    attachmentUrls: attachmentUrlsSchema,
    mentionedSymbols: mentionedSymbolsSchema,
    mentionedUserIds: mentionedUserIdsSchema,
  })
  .refine(
    (data) =>
      (data.body && data.body.length > 0) ||
      (data.attachmentUrls && data.attachmentUrls.length > 0),
    {
      message: "Message body or at least one image attachment is required",
      path: ["body"],
    }
  );

export const editCommunityMessageSchema = z.object({
  body: z
    .string()
    .trim()
    .min(1, "Message body is required")
    .max(2000, "Message cannot exceed 2000 characters"),
  mentionedSymbols: mentionedSymbolsSchema,
  mentionedUserIds: mentionedUserIdsSchema,
});

export const toggleReactionSchema = z.object({
  emoji: z.string().trim().min(1, "Reaction emoji is required").max(16),
});

export const markChannelReadSchema = z.object({
  lastReadMessageId: z.string().uuid("Invalid message ID").optional(),
});

export const reportMessageSchema = z.object({
  reason: z.nativeEnum(CommunityReportReason),
  details: z
    .string()
    .trim()
    .max(500, "Report details cannot exceed 500 characters")
    .optional(),
});

export const searchMembersQuerySchema = z.object({
  q: z
    .string()
    .trim()
    .max(50)
    .optional()
    .default(""),
  limit: z.coerce.number().int().min(1).max(20).default(10),
});

export const createCommunityChannelSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .max(50)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug must be lowercase kebab-case"),
  name: z.string().trim().min(2).max(60),
  description: z.string().trim().min(4).max(280),
  type: z.nativeEnum(CommunityChannelType).default(CommunityChannelType.PUBLIC),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const updateCommunityChannelSchema = z.object({
  name: z.string().trim().min(2).max(60).optional(),
  description: z.string().trim().min(4).max(280).optional(),
  type: z.nativeEnum(CommunityChannelType).optional(),
  isArchived: z.boolean().optional(),
  sortOrder: z.coerce.number().int().min(0).max(1000).optional(),
});

export const pinCommunityMessageSchema = z.object({
  isPinned: z.boolean(),
});

export const moderateCommunityUserSchema = z.object({
  action: z.nativeEnum(CommunityModerationAction),
  muteDurationMinutes: z.coerce
    .number()
    .int()
    .min(1)
    .max(43_200)
    .optional(),
  reason: z.string().trim().max(300).optional(),
});

export const getCommunityReportsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(20),
  status: z.nativeEnum(CommunityReportStatus).optional(),
  reason: z.nativeEnum(CommunityReportReason).optional(),
});

export const reviewCommunityReportSchema = z.object({
  status: z.enum(["REVIEWED", "DISMISSED"]),
  resolutionNote: z.string().trim().max(500).optional(),
  deleteMessage: z.boolean().optional(),
  muteSenderMinutes: z.coerce.number().int().min(1).max(43_200).optional(),
});
