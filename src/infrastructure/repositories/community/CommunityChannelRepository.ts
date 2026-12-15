import { Prisma } from "../../database/generated/prisma/client";
import { handlePrismaError } from "../../database/handlePrismaError";
import { prisma } from "../../database/prisma";
import {
  CommunityChannel,
  CommunityChannelType,
} from "../../../domain/entities/community/CommunityChannel";
import {
  ChannelListItemView,
  ICommunityChannelRepository,
} from "../../../domain/repositories/community/ICommunityChannelRepository";

type RawChannel = Prisma.CommunityChannelGetPayload<object>;

const DEFAULT_CHANNELS: Array<{
  slug: string;
  name: string;
  description: string;
  type: CommunityChannelType;
  sortOrder: number;
}> = [
  {
    slug: "announcements",
    name: "Announcements",
    description:
      "Official NexBid platform updates, maintenance notices, and community guidelines.",
    type: CommunityChannelType.ANNOUNCEMENT,
    sortOrder: 0,
  },
  {
    slug: "general",
    name: "General",
    description:
      "Open discussion for NexBid traders, platform questions, and market chatter.",
    type: CommunityChannelType.PUBLIC,
    sortOrder: 1,
  },
  {
    slug: "market-discussion",
    name: "Market Discussion",
    description:
      "Live market commentary on NIFTY, BANKNIFTY, indices, and sector trends.",
    type: CommunityChannelType.PUBLIC,
    sortOrder: 2,
  },
  {
    slug: "trade-ideas",
    name: "Trade Ideas",
    description:
      "Share technical setups, chart screenshots, and symbol analysis with peers.",
    type: CommunityChannelType.PUBLIC,
    sortOrder: 3,
  },
];

/**
 * Prisma persistence adapter for `ICommunityChannelRepository`.
 */
export class CommunityChannelRepository implements ICommunityChannelRepository {
  private defaultsEnsured = false;

  async ensureDefaultChannels(): Promise<void> {
    if (this.defaultsEnsured) {
      return;
    }

    try {
      const count = await prisma.communityChannel.count();
      if (count === 0) {
        for (const ch of DEFAULT_CHANNELS) {
          await prisma.communityChannel.upsert({
            where: { slug: ch.slug },
            update: {},
            create: {
              slug: ch.slug,
              name: ch.name,
              description: ch.description,
              type: ch.type,
              sortOrder: ch.sortOrder,
            },
          });
        }
      }
      this.defaultsEnsured = true;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAllForUser(
    userId: string,
    includeArchived = false
  ): Promise<ChannelListItemView[]> {
    try {
      const channels = await prisma.communityChannel.findMany({
        where: includeArchived ? {} : { isArchived: false },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
      });

      if (channels.length === 0) {
        return [];
      }

      const channelIds = channels.map((c) => c.id);

      const [readStates, latestMessages] = await Promise.all([
        prisma.communityChannelReadState.findMany({
          where: {
            userId,
            channelId: { in: channelIds },
          },
        }),
        Promise.all(
          channelIds.map((channelId) =>
            prisma.communityMessage.findFirst({
              where: { channelId, deletedAt: null },
              orderBy: { createdAt: "desc" },
              include: {
                sender: { select: { firstName: true, lastName: true } },
              },
            })
          )
        ),
      ]);

      const readStateMap = new Map(readStates.map((r) => [r.channelId, r]));

      const unreadCounts = await Promise.all(
        channels.map((channel) => {
          const readState = readStateMap.get(channel.id);
          return prisma.communityMessage.count({
            where: {
              channelId: channel.id,
              deletedAt: null,
              senderId: { not: userId },
              ...(readState
                ? { createdAt: { gt: readState.lastReadAt } }
                : {}),
            },
          });
        })
      );

      return channels.map((raw, idx) => {
        const readState = readStateMap.get(raw.id);
        const latest = latestMessages[idx];

        return {
          channel: this.toDomain(raw),
          unreadCount: unreadCounts[idx] ?? 0,
          lastReadAt: readState?.lastReadAt ?? null,
          lastMessagePreview: latest
            ? {
                id: latest.id,
                body: latest.body || "Shared an attachment",
                senderName:
                  `${latest.sender.firstName} ${latest.sender.lastName}`.trim(),
                createdAt: latest.createdAt,
              }
            : null,
        };
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findById(id: string): Promise<CommunityChannel | null> {
    try {
      const row = await prisma.communityChannel.findUnique({ where: { id } });
      return row ? this.toDomain(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findBySlug(slug: string): Promise<CommunityChannel | null> {
    try {
      const row = await prisma.communityChannel.findUnique({ where: { slug } });
      return row ? this.toDomain(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async create(channel: CommunityChannel): Promise<CommunityChannel> {
    try {
      const created = await prisma.communityChannel.create({
        data: {
          id: channel.id,
          slug: channel.slug,
          name: channel.name,
          description: channel.description,
          type: channel.type,
          isArchived: channel.isArchived,
          sortOrder: channel.sortOrder,
          lastMessageAt: channel.lastMessageAt,
          createdAt: channel.createdAt,
          updatedAt: channel.updatedAt,
        },
      });
      return this.toDomain(created);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async update(channel: CommunityChannel): Promise<CommunityChannel> {
    try {
      const updated = await prisma.communityChannel.update({
        where: { id: channel.id },
        data: {
          name: channel.name,
          description: channel.description,
          type: channel.type,
          isArchived: channel.isArchived,
          sortOrder: channel.sortOrder,
          updatedAt: channel.updatedAt,
        },
      });
      return this.toDomain(updated);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async markChannelRead(
    channelId: string,
    userId: string,
    lastReadMessageId?: string | null,
    readAt: Date = new Date()
  ): Promise<void> {
    try {
      await prisma.communityChannelReadState.upsert({
        where: {
          channelId_userId: { channelId, userId },
        },
        update: {
          lastReadAt: readAt,
          ...(lastReadMessageId ? { lastReadMessageId } : {}),
        },
        create: {
          channelId,
          userId,
          lastReadAt: readAt,
          lastReadMessageId: lastReadMessageId ?? null,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toDomain(row: RawChannel): CommunityChannel {
    return CommunityChannel.reconstitute({
      id: row.id,
      slug: row.slug,
      name: row.name,
      description: row.description,
      type: row.type as CommunityChannelType,
      isArchived: row.isArchived,
      sortOrder: row.sortOrder,
      lastMessageAt: row.lastMessageAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }
}
