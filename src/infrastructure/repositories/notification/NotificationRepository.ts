import { Prisma } from "../../database/generated/prisma/client";
import { prisma } from "../../database/prisma";
import { handlePrismaError } from "../../database/handlePrismaError";
import {
  Notification,
  NotificationMetadata,
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import {
  BroadcastHistoryResult,
  FindBroadcastHistoryParams,
  FindUserNotificationsParams,
  INotificationRepository,
  NotificationListResult,
  NotificationView,
} from "../../../domain/repositories/notification/INotificationRepository";

type RawNotificationWithRead = Prisma.NotificationGetPayload<{
  include: {
    reads: {
      select: {
        readAt: true;
      };
    };
  };
}>;

/**
 * Prisma persistence adapter for `INotificationRepository`.
 *
 * Supports private user-scoped notifications (`isRead` column) alongside
 * single-row global announcements (`NotificationRead` join receipts).
 */
export class NotificationRepository implements INotificationRepository {
  async save(notification: Notification): Promise<Notification> {
    try {
      const metadataValue =
        notification.metadata === null
          ? Prisma.JsonNull
          : (notification.metadata as Prisma.InputJsonValue);

      if (notification.dedupKey) {
        const upserted = await prisma.notification.upsert({
          where: { dedupKey: notification.dedupKey },
          update: {},
          create: {
            id: notification.id,
            userId: notification.userId,
            isGlobal: notification.isGlobal,
            type: notification.type,
            severity: notification.severity,
            title: notification.title,
            message: notification.message,
            isRead: notification.isRead,
            readAt: notification.readAt,
            metadata: metadataValue,
            dedupKey: notification.dedupKey,
            createdAt: notification.createdAt,
          },
        });
        return this.toDomain(upserted);
      }

      const created = await prisma.notification.create({
        data: {
          id: notification.id,
          userId: notification.userId,
          isGlobal: notification.isGlobal,
          type: notification.type,
          severity: notification.severity,
          title: notification.title,
          message: notification.message,
          isRead: notification.isRead,
          readAt: notification.readAt,
          metadata: metadataValue,
          dedupKey: null,
          createdAt: notification.createdAt,
        },
      });

      return this.toDomain(created);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async saveMany(notifications: Notification[]): Promise<Notification[]> {
    if (notifications.length === 0) {
      return [];
    }

    try {
      await prisma.notification.createMany({
        data: notifications.map((n) => ({
          id: n.id,
          userId: n.userId,
          isGlobal: n.isGlobal,
          type: n.type,
          severity: n.severity,
          title: n.title,
          message: n.message,
          isRead: n.isRead,
          readAt: n.readAt,
          metadata:
            n.metadata === null
              ? Prisma.JsonNull
              : (n.metadata as Prisma.InputJsonValue),
          dedupKey: n.dedupKey,
          createdAt: n.createdAt,
        })),
        skipDuplicates: true,
      });

      return notifications;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findById(id: string): Promise<Notification | null> {
    try {
      const raw = await prisma.notification.findUnique({ where: { id } });
      return raw ? this.toDomain(raw) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findForUser(
    params: FindUserNotificationsParams
  ): Promise<NotificationListResult> {
    const { userId, userCreatedAt, page, limit, unreadOnly } = params;
    const skip = (page - 1) * limit;

    const unreadWhere = this.buildUnreadWhere(userId, userCreatedAt);
    const listWhere: Prisma.NotificationWhereInput = unreadOnly
      ? unreadWhere
      : {
          OR: [
            { userId },
            { isGlobal: true, createdAt: { gte: userCreatedAt } },
          ],
        };

    try {
      const [rows, total, unreadCount] = await Promise.all([
        prisma.notification.findMany({
          where: listWhere,
          include: {
            reads: {
              where: { userId },
              select: { readAt: true },
              take: 1,
            },
          },
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.notification.count({ where: listWhere }),
        prisma.notification.count({ where: unreadWhere }),
      ]);

      return {
        items: rows.map((row) => this.toView(row)),
        total,
        unreadCount,
        page,
        limit,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findBroadcastHistory(
    params: FindBroadcastHistoryParams
  ): Promise<BroadcastHistoryResult> {
    const { page, limit, severity, search } = params;
    const skip = (page - 1) * limit;
    const trimmedSearch = search?.trim();

    const where: Prisma.NotificationWhereInput = {
      isGlobal: true,
      type: NotificationType.SYSTEM_ANNOUNCEMENT,
      ...(severity ? { severity } : {}),
      ...(trimmedSearch
        ? {
            OR: [
              { title: { contains: trimmedSearch, mode: "insensitive" } },
              { message: { contains: trimmedSearch, mode: "insensitive" } },
            ],
          }
        : {}),
    };

    try {
      const [rows, total] = await Promise.all([
        prisma.notification.findMany({
          where,
          orderBy: { createdAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.notification.count({ where }),
      ]);

      return {
        items: rows.map((row) => this.toDomain(row)),
        total,
        page,
        limit,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async countUnreadForUser(
    userId: string,
    userCreatedAt: Date
  ): Promise<number> {
    try {
      return await prisma.notification.count({
        where: this.buildUnreadWhere(userId, userCreatedAt),
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async markAsRead(
    notificationId: string,
    userId: string,
    userCreatedAt: Date
  ): Promise<NotificationView | null> {
    try {
      const existing = await prisma.notification.findUnique({
        where: { id: notificationId },
        include: {
          reads: {
            where: { userId },
            select: { readAt: true },
            take: 1,
          },
        },
      });

      if (!existing) {
        return null;
      }

      const now = new Date();

      if (!existing.isGlobal) {
        if (existing.userId !== userId) {
          return null;
        }

        if (existing.isRead) {
          return this.toView(existing);
        }

        const updated = await prisma.notification.update({
          where: { id: notificationId },
          data: { isRead: true, readAt: now },
          include: {
            reads: {
              where: { userId },
              select: { readAt: true },
              take: 1,
            },
          },
        });

        return this.toView(updated);
      }

      if (existing.createdAt < userCreatedAt) {
        return null;
      }

      const receipt = await prisma.notificationRead.upsert({
        where: {
          notificationId_userId: { notificationId, userId },
        },
        update: {},
        create: {
          notificationId,
          userId,
          readAt: now,
        },
      });

      return {
        id: existing.id,
        userId: existing.userId,
        isGlobal: existing.isGlobal,
        type: existing.type as NotificationType,
        severity: existing.severity as NotificationSeverity,
        title: existing.title,
        message: existing.message,
        isRead: true,
        readAt: receipt.readAt,
        metadata: this.parseMetadata(existing.metadata),
        createdAt: existing.createdAt,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async markAllAsRead(userId: string, userCreatedAt: Date): Promise<number> {
    try {
      const now = new Date();

      return await prisma.$transaction(async (tx) => {
        const privateUpdated = await tx.notification.updateMany({
          where: { userId, isRead: false },
          data: { isRead: true, readAt: now },
        });

        const unreadGlobals = await tx.notification.findMany({
          where: {
            isGlobal: true,
            createdAt: { gte: userCreatedAt },
            reads: { none: { userId } },
          },
          select: { id: true },
        });

        let globalCount = 0;
        if (unreadGlobals.length > 0) {
          const inserted = await tx.notificationRead.createMany({
            data: unreadGlobals.map((item) => ({
              notificationId: item.id,
              userId,
              readAt: now,
            })),
            skipDuplicates: true,
          });
          globalCount = inserted.count;
        }

        return privateUpdated.count + globalCount;
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private buildUnreadWhere(
    userId: string,
    userCreatedAt: Date
  ): Prisma.NotificationWhereInput {
    return {
      OR: [
        { userId, isRead: false },
        {
          isGlobal: true,
          createdAt: { gte: userCreatedAt },
          reads: { none: { userId } },
        },
      ],
    };
  }

  private toDomain(raw: {
    id: string;
    userId: string | null;
    isGlobal: boolean;
    type: string;
    severity: string;
    title: string;
    message: string;
    isRead: boolean;
    readAt: Date | null;
    metadata: Prisma.JsonValue | null;
    dedupKey: string | null;
    createdAt: Date;
  }): Notification {
    return Notification.reconstitute({
      id: raw.id,
      userId: raw.userId,
      isGlobal: raw.isGlobal,
      type: raw.type as NotificationType,
      severity: raw.severity as NotificationSeverity,
      title: raw.title,
      message: raw.message,
      isRead: raw.isRead,
      readAt: raw.readAt,
      metadata: this.parseMetadata(raw.metadata),
      dedupKey: raw.dedupKey,
      createdAt: raw.createdAt,
    });
  }

  private toView(raw: RawNotificationWithRead): NotificationView {
    const globalReceipt = raw.reads[0];
    const isRead = raw.isGlobal ? Boolean(globalReceipt) : raw.isRead;
    const readAt = raw.isGlobal ? (globalReceipt?.readAt ?? null) : raw.readAt;

    return {
      id: raw.id,
      userId: raw.userId,
      isGlobal: raw.isGlobal,
      type: raw.type as NotificationType,
      severity: raw.severity as NotificationSeverity,
      title: raw.title,
      message: raw.message,
      isRead,
      readAt,
      metadata: this.parseMetadata(raw.metadata),
      createdAt: raw.createdAt,
    };
  }

  private parseMetadata(
    value: Prisma.JsonValue | null
  ): NotificationMetadata | null {
    if (
      value !== null &&
      typeof value === "object" &&
      !Array.isArray(value)
    ) {
      return value as NotificationMetadata;
    }
    return null;
  }
}
