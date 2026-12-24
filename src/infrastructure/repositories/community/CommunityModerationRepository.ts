import { Prisma } from "../../database/generated/prisma/client";
import { handlePrismaError } from "../../database/handlePrismaError";
import { prisma } from "../../database/prisma";
import { CommunityUserModeration } from "../../../domain/entities/community/CommunityModeration";
import {
  CommunityMessageReport,
  CommunityReportReason,
  CommunityReportStatus,
} from "../../../domain/entities/community/CommunityReport";
import {
  CommunityReportFilterOptions,
  CommunityReportView,
  ICommunityModerationRepository,
  PaginatedCommunityReports,
} from "../../../domain/repositories/community/ICommunityModerationRepository";

const reportInclude = {
  reporter: {
    select: {
      id: true,
      firstName: true,
      lastName: true,
    },
  },
  message: {
    select: {
      id: true,
      channelId: true,
      senderId: true,
      body: true,
      attachmentUrls: true,
      deletedAt: true,
      createdAt: true,
      channel: {
        select: { name: true },
      },
      sender: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          profileImage: true,
        },
      },
    },
  },
} satisfies Prisma.CommunityMessageReportInclude;

type RawReportWithRelations = Prisma.CommunityMessageReportGetPayload<{
  include: typeof reportInclude;
}>;

/**
 * Prisma persistence adapter for `ICommunityModerationRepository`.
 */
export class CommunityModerationRepository
  implements ICommunityModerationRepository
{
  async findUserModeration(
    userId: string
  ): Promise<CommunityUserModeration | null> {
    try {
      const row = await prisma.communityUserModeration.findUnique({
        where: { userId },
      });
      return row ? this.toModerationDomain(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findUserModerationsByUserIds(
    userIds: string[]
  ): Promise<CommunityUserModeration[]> {
    if (userIds.length === 0) {
      return [];
    }

    try {
      const rows = await prisma.communityUserModeration.findMany({
        where: { userId: { in: userIds } },
      });
      return rows.map((row) => this.toModerationDomain(row));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async saveUserModeration(
    moderation: CommunityUserModeration
  ): Promise<CommunityUserModeration> {
    try {
      const saved = await prisma.communityUserModeration.upsert({
        where: { userId: moderation.userId },
        update: {
          isMuted: moderation.isMuted,
          mutedUntil: moderation.mutedUntil,
          isBanned: moderation.isBanned,
          reason: moderation.reason,
          moderatedById: moderation.moderatedById,
          updatedAt: moderation.updatedAt,
        },
        create: {
          id: moderation.id,
          userId: moderation.userId,
          isMuted: moderation.isMuted,
          mutedUntil: moderation.mutedUntil,
          isBanned: moderation.isBanned,
          reason: moderation.reason,
          moderatedById: moderation.moderatedById,
          createdAt: moderation.createdAt,
          updatedAt: moderation.updatedAt,
        },
      });
      return this.toModerationDomain(saved);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async createReport(
    report: CommunityMessageReport
  ): Promise<CommunityMessageReport> {
    try {
      const created = await prisma.communityMessageReport.create({
        data: {
          id: report.id,
          messageId: report.messageId,
          reporterId: report.reporterId,
          reason: report.reason,
          details: report.details,
          status: report.status,
          reviewedById: report.reviewedById,
          reviewedAt: report.reviewedAt,
          resolutionNote: report.resolutionNote,
          createdAt: report.createdAt,
          updatedAt: report.updatedAt,
        },
      });
      return this.toReportDomain(created);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findReportById(id: string): Promise<CommunityMessageReport | null> {
    try {
      const row = await prisma.communityMessageReport.findUnique({
        where: { id },
      });
      return row ? this.toReportDomain(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findReportViewById(id: string): Promise<CommunityReportView | null> {
    try {
      const row = await prisma.communityMessageReport.findUnique({
        where: { id },
        include: reportInclude,
      });
      if (!row) {
        return null;
      }

      const moderation = await this.findUserModeration(row.message.senderId);
      return this.toReportView(row, moderation);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async hasUserReportedMessage(
    messageId: string,
    reporterId: string
  ): Promise<boolean> {
    try {
      const existing = await prisma.communityMessageReport.findUnique({
        where: {
          messageId_reporterId: {
            messageId,
            reporterId,
          },
        },
        select: { id: true },
      });
      return Boolean(existing);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findReports(
    options: CommunityReportFilterOptions
  ): Promise<PaginatedCommunityReports> {
    try {
      const where: Prisma.CommunityMessageReportWhereInput = {};
      if (options.status) {
        where.status = options.status;
      }
      if (options.reason) {
        where.reason = options.reason;
      }

      const skip = (options.page - 1) * options.limit;

      const [rows, total] = await Promise.all([
        prisma.communityMessageReport.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: options.limit,
          include: reportInclude,
        }),
        prisma.communityMessageReport.count({ where }),
      ]);

      const senderIds = Array.from(
        new Set(rows.map((row) => row.message.senderId))
      );
      const moderations = await this.findUserModerationsByUserIds(senderIds);
      const moderationMap = new Map(moderations.map((m) => [m.userId, m]));

      return {
        items: rows.map((row) =>
          this.toReportView(row, moderationMap.get(row.message.senderId) ?? null)
        ),
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async updateReport(
    report: CommunityMessageReport
  ): Promise<CommunityMessageReport> {
    try {
      const updated = await prisma.communityMessageReport.update({
        where: { id: report.id },
        data: {
          status: report.status,
          reviewedById: report.reviewedById,
          reviewedAt: report.reviewedAt,
          resolutionNote: report.resolutionNote,
          updatedAt: report.updatedAt,
        },
      });
      return this.toReportDomain(updated);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toModerationDomain(
    row: Prisma.CommunityUserModerationGetPayload<object>
  ): CommunityUserModeration {
    return CommunityUserModeration.reconstitute({
      id: row.id,
      userId: row.userId,
      isMuted: row.isMuted,
      mutedUntil: row.mutedUntil,
      isBanned: row.isBanned,
      reason: row.reason,
      moderatedById: row.moderatedById,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private toReportDomain(
    row: Prisma.CommunityMessageReportGetPayload<object>
  ): CommunityMessageReport {
    return CommunityMessageReport.reconstitute({
      id: row.id,
      messageId: row.messageId,
      reporterId: row.reporterId,
      reason: row.reason as CommunityReportReason,
      details: row.details,
      status: row.status as CommunityReportStatus,
      reviewedById: row.reviewedById,
      reviewedAt: row.reviewedAt,
      resolutionNote: row.resolutionNote,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private toReportView(
    row: RawReportWithRelations,
    moderation: CommunityUserModeration | null
  ): CommunityReportView {
    return {
      report: this.toReportDomain(row),
      reporter: {
        id: row.reporter.id,
        firstName: row.reporter.firstName,
        lastName: row.reporter.lastName,
      },
      reportedUser: {
        id: row.message.sender.id,
        firstName: row.message.sender.firstName,
        lastName: row.message.sender.lastName,
        email: row.message.sender.email,
        profileImage: row.message.sender.profileImage,
        communityModeration: moderation,
      },
      message: {
        id: row.message.id,
        channelId: row.message.channelId,
        channelName: row.message.channel.name,
        senderId: row.message.senderId,
        senderName:
          `${row.message.sender.firstName} ${row.message.sender.lastName}`.trim(),
        body: row.message.body,
        attachmentUrls: row.message.attachmentUrls,
        isDeleted: row.message.deletedAt !== null,
        createdAt: row.message.createdAt,
      },
    };
  }
}
