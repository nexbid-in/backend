import { Prisma } from "../../database/generated/prisma/client";
import { handlePrismaError } from "../../database/handlePrismaError";
import { prisma } from "../../database/prisma";
import {
  CommunityChannel,
  CommunityChannelType,
} from "../../../domain/entities/community/CommunityChannel";
import {
  ChannelListItemView,
  ChannelMembershipSnapshot,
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
        include: {
          _count: {
            select: { members: true },
          },
        },
      });

      if (channels.length === 0) {
        return [];
      }

      const channelIds = channels.map((c) => c.id);

      const [memberships, readStates, latestMessages] = await Promise.all([
        prisma.communityChannelMember.findMany({
          where: {
            userId,
            channelId: { in: channelIds },
          },
        }),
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

      const membershipMap = new Map(memberships.map((m) => [m.channelId, m]));
      const readStateMap = new Map(readStates.map((r) => [r.channelId, r]));

      const unreadCounts = await Promise.all(
        channels.map((channel) => {
          const membership = membershipMap.get(channel.id);
          if (!membership) {
            return Promise.resolve(0);
          }

          const readState = readStateMap.get(channel.id);
          const effectiveCutoff =
            readState && readState.lastReadAt > membership.joinedAt
              ? readState.lastReadAt
              : membership.joinedAt;

          return prisma.communityMessage.count({
            where: {
              channelId: channel.id,
              deletedAt: null,
              senderId: { not: userId },
              createdAt: { gt: effectiveCutoff },
            },
          });
        })
      );

      return channels.map((raw, idx) => {
        const membership = membershipMap.get(raw.id);
        const readState = readStateMap.get(raw.id);
        const latest = latestMessages[idx];

        return {
          channel: this.toDomain(raw),
          isJoined: Boolean(membership),
          joinedAt: membership?.joinedAt ?? null,
          memberCount: raw._count.members,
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

  async isUserMember(channelId: string, userId: string): Promise<boolean> {
    try {
      const member = await prisma.communityChannelMember.findUnique({
        where: {
          channelId_userId: { channelId, userId },
        },
        select: { id: true },
      });
      return Boolean(member);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findJoinedChannelIds(userId: string): Promise<string[]> {
    try {
      const rows = await prisma.communityChannelMember.findMany({
        where: { userId },
        select: { channelId: true },
      });
      return rows.map((row) => row.channelId);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async getMembershipSnapshot(
    channelId: string,
    userId: string
  ): Promise<ChannelMembershipSnapshot> {
    try {
      const [member, memberCount] = await Promise.all([
        prisma.communityChannelMember.findUnique({
          where: {
            channelId_userId: { channelId, userId },
          },
          select: { joinedAt: true },
        }),
        prisma.communityChannelMember.count({
          where: { channelId },
        }),
      ]);

      return {
        isJoined: Boolean(member),
        joinedAt: member?.joinedAt ?? null,
        memberCount,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async getChannelMemberCount(channelId: string): Promise<number> {
    try {
      return await prisma.communityChannelMember.count({
        where: { channelId },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async joinChannel(
    channelId: string,
    userId: string,
    joinedAt: Date = new Date()
  ): Promise<{ joinedAt: Date; memberCount: number }> {
    try {
      return await prisma.$transaction(async (tx) => {
        const existing = await tx.communityChannelMember.findUnique({
          where: {
            channelId_userId: { channelId, userId },
          },
        });

        let effectiveJoinedAt = existing?.joinedAt ?? joinedAt;

        if (!existing) {
          const created = await tx.communityChannelMember.create({
            data: {
              channelId,
              userId,
              joinedAt,
            },
          });
          effectiveJoinedAt = created.joinedAt;

          await tx.communityChannelReadState.upsert({
            where: {
              channelId_userId: { channelId, userId },
            },
            update: {
              lastReadAt: effectiveJoinedAt,
              lastReadMessageId: null,
            },
            create: {
              channelId,
              userId,
              lastReadAt: effectiveJoinedAt,
              lastReadMessageId: null,
            },
          });
        }

        const memberCount = await tx.communityChannelMember.count({
          where: { channelId },
        });

        return {
          joinedAt: effectiveJoinedAt,
          memberCount,
        };
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async leaveChannel(
    channelId: string,
    userId: string
  ): Promise<{ memberCount: number }> {
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.communityChannelMember.deleteMany({
          where: { channelId, userId },
        });

        await tx.communityChannelReadState.deleteMany({
          where: { channelId, userId },
        });

        const memberCount = await tx.communityChannelMember.count({
          where: { channelId },
        });

        return { memberCount };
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
