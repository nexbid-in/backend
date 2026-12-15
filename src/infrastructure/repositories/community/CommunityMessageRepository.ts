import { Prisma } from "../../database/generated/prisma/client";
import { handlePrismaError } from "../../database/handlePrismaError";
import { prisma } from "../../database/prisma";
import {
  CommunityMessage,
  CommunityMessageType,
} from "../../../domain/entities/community/CommunityMessage";
import {
  CommunityMessageView,
  CommunityReactionSummary,
  ICommunityMessageRepository,
  MessageHistoryQueryOptions,
  PaginatedMessagesResult,
} from "../../../domain/repositories/community/ICommunityMessageRepository";

const messageInclude = {
  sender: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
      profileImage: true,
      role: true,
    },
  },
  parentMessage: {
    select: {
      id: true,
      senderId: true,
      body: true,
      deletedAt: true,
      sender: {
        select: {
          firstName: true,
          lastName: true,
        },
      },
    },
  },
  reactions: {
    select: {
      emoji: true,
      userId: true,
    },
  },
} satisfies Prisma.CommunityMessageInclude;

type RawMessageWithRelations = Prisma.CommunityMessageGetPayload<{
  include: typeof messageInclude;
}>;

/**
 * Prisma persistence adapter for `ICommunityMessageRepository`.
 */
export class CommunityMessageRepository implements ICommunityMessageRepository {
  async create(message: CommunityMessage): Promise<CommunityMessageView> {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const saved = await tx.communityMessage.create({
          data: {
            id: message.id,
            channelId: message.channelId,
            senderId: message.senderId,
            parentMessageId: message.parentMessageId,
            type: message.type,
            body: message.body,
            attachmentUrls: message.attachmentUrls,
            isPinned: message.isPinned,
            editedAt: message.editedAt,
            deletedAt: message.deletedAt,
            deletedById: message.deletedById,
            createdAt: message.createdAt,
            updatedAt: message.updatedAt,
          },
          include: messageInclude,
        });

        await tx.communityChannel.update({
          where: { id: message.channelId },
          data: { lastMessageAt: message.createdAt },
        });

        await tx.communityChannelReadState.upsert({
          where: {
            channelId_userId: {
              channelId: message.channelId,
              userId: message.senderId,
            },
          },
          update: {
            lastReadAt: message.createdAt,
            lastReadMessageId: saved.id,
          },
          create: {
            channelId: message.channelId,
            userId: message.senderId,
            lastReadAt: message.createdAt,
            lastReadMessageId: saved.id,
          },
        });

        return saved;
      });

      return this.toView(created, message.senderId);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findById(id: string): Promise<CommunityMessage | null> {
    try {
      const row = await prisma.communityMessage.findUnique({ where: { id } });
      return row ? this.toDomain(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findViewById(
    id: string,
    viewerId: string
  ): Promise<CommunityMessageView | null> {
    try {
      const row = await prisma.communityMessage.findUnique({
        where: { id },
        include: messageInclude,
      });
      return row ? this.toView(row, viewerId) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findChannelMessages(
    options: MessageHistoryQueryOptions
  ): Promise<PaginatedMessagesResult> {
    try {
      let beforeDate: Date | undefined;
      if (options.before) {
        const cursorRow = await prisma.communityMessage.findUnique({
          where: { id: options.before },
          select: { createdAt: true },
        });
        if (cursorRow) {
          beforeDate = cursorRow.createdAt;
        }
      }

      const [rows, pinnedRows] = await Promise.all([
        prisma.communityMessage.findMany({
          where: {
            channelId: options.channelId,
            ...(beforeDate ? { createdAt: { lt: beforeDate } } : {}),
          },
          orderBy: { createdAt: "desc" },
          take: options.limit + 1,
          include: messageInclude,
        }),
        options.before
          ? Promise.resolve([])
          : prisma.communityMessage.findMany({
              where: {
                channelId: options.channelId,
                isPinned: true,
                deletedAt: null,
              },
              orderBy: { createdAt: "desc" },
              take: 10,
              include: messageInclude,
            }),
      ]);

      const hasMore = rows.length > options.limit;
      const sliced = hasMore ? rows.slice(0, options.limit) : rows;
      // Return in chronological order (oldest -> newest) for chat UI rendering
      const ordered = [...sliced].reverse();

      const nextCursor =
        hasMore && ordered.length > 0 ? ordered[0].id : null;

      return {
        items: ordered.map((row) => this.toView(row, options.viewerId)),
        pinnedMessages: pinnedRows.map((row) =>
          this.toView(row, options.viewerId)
        ),
        hasMore,
        nextCursor,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async update(
    message: CommunityMessage,
    viewerId: string
  ): Promise<CommunityMessageView> {
    try {
      const updated = await prisma.communityMessage.update({
        where: { id: message.id },
        data: {
          body: message.body,
          isPinned: message.isPinned,
          editedAt: message.editedAt,
          deletedAt: message.deletedAt,
          deletedById: message.deletedById,
          updatedAt: message.updatedAt,
        },
        include: messageInclude,
      });
      return this.toView(updated, viewerId);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async toggleReaction(
    messageId: string,
    userId: string,
    emoji: string
  ): Promise<{ reactions: CommunityReactionSummary[]; channelId: string }> {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const existing = await tx.communityMessageReaction.findUnique({
          where: {
            messageId_userId_emoji: {
              messageId,
              userId,
              emoji,
            },
          },
        });

        if (existing) {
          await tx.communityMessageReaction.delete({
            where: { id: existing.id },
          });
        } else {
          await tx.communityMessageReaction.create({
            data: { messageId, userId, emoji },
          });
        }

        const msg = await tx.communityMessage.findUniqueOrThrow({
          where: { id: messageId },
          select: {
            channelId: true,
            reactions: {
              select: {
                emoji: true,
                userId: true,
              },
            },
          },
        });

        return {
          channelId: msg.channelId,
          reactions: this.aggregateReactions(msg.reactions, userId),
        };
      });

      return result;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async validateParentMessage(
    parentMessageId: string,
    channelId: string
  ): Promise<boolean> {
    try {
      const parent = await prisma.communityMessage.findFirst({
        where: {
          id: parentMessageId,
          channelId,
        },
        select: { id: true },
      });
      return Boolean(parent);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toDomain(
    row: Prisma.CommunityMessageGetPayload<object>
  ): CommunityMessage {
    return CommunityMessage.reconstitute({
      id: row.id,
      channelId: row.channelId,
      senderId: row.senderId,
      parentMessageId: row.parentMessageId,
      type: row.type as CommunityMessageType,
      body: row.body,
      attachmentUrls: row.attachmentUrls,
      isPinned: row.isPinned,
      editedAt: row.editedAt,
      deletedAt: row.deletedAt,
      deletedById: row.deletedById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private toView(
    row: RawMessageWithRelations,
    viewerId: string
  ): CommunityMessageView {
    return {
      message: this.toDomain(row),
      sender: {
        id: row.sender.id,
        firstName: row.sender.firstName,
        lastName: row.sender.lastName,
        profileImage: row.sender.profileImage,
        role: row.sender.role,
      },
      parentMessage: row.parentMessage
        ? {
            id: row.parentMessage.id,
            senderId: row.parentMessage.senderId,
            senderName:
              `${row.parentMessage.sender.firstName} ${row.parentMessage.sender.lastName}`.trim(),
            body: row.parentMessage.body,
            isDeleted: row.parentMessage.deletedAt !== null,
          }
        : null,
      reactions: this.aggregateReactions(row.reactions, viewerId),
    };
  }

  private aggregateReactions(
    rows: Array<{ emoji: string; userId: string }>,
    viewerId: string
  ): CommunityReactionSummary[] {
    const map = new Map<string, { count: number; reactedByMe: boolean }>();

    for (const row of rows) {
      const current = map.get(row.emoji) ?? { count: 0, reactedByMe: false };
      current.count += 1;
      if (row.userId === viewerId) {
        current.reactedByMe = true;
      }
      map.set(row.emoji, current);
    }

    return Array.from(map.entries()).map(([emoji, stats]) => ({
      emoji,
      count: stats.count,
      reactedByMe: stats.reactedByMe,
    }));
  }
}
