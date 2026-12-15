import { Prisma } from "../../database/generated/prisma/client";
import { prisma } from "../../database/prisma";
import { handlePrismaError } from "../../database/handlePrismaError";
import {
  SupportTicket,
  TicketCategory,
  TicketPriority,
  TicketSenderRole,
  TicketStatus,
} from "../../../domain/entities/support/SupportTicket";
import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import {
  AdminSupportMetrics,
  AdminTicketFilterOptions,
  AdminTicketQueueItem,
  ISupportTicketRepository,
  PaginatedTicketsResult,
  TicketDetailView,
  TicketMessageView,
  UserTicketFilterOptions,
} from "../../../domain/repositories/support/ISupportTicketRepository";

type RawSupportTicket = Prisma.SupportTicketGetPayload<object>;
type RawTicketMessageWithSender = Prisma.TicketMessageGetPayload<{
  include: {
    sender: {
      select: {
        firstName: true;
        lastName: true;
      };
    };
  };
}>;

/**
 * Prisma persistence adapter for `ISupportTicketRepository`.
 *
 * Uses atomic transactions to keep ticket state, timestamps, conversation messages,
 * and system timeline events consistent.
 */
export class SupportTicketRepository implements ISupportTicketRepository {
  async createWithInitialMessage(
    ticket: SupportTicket,
    initialMessage: TicketMessage
  ): Promise<SupportTicket> {
    try {
      const created = await prisma.$transaction(async (tx) => {
        const savedTicket = await tx.supportTicket.create({
          data: {
            id: ticket.id,
            ticketNumber: ticket.ticketNumber,
            userId: ticket.userId,
            category: ticket.category,
            priority: ticket.priority,
            status: ticket.status,
            subject: ticket.subject,
            relatedOrderId: ticket.relatedOrderId,
            relatedPaymentOrderId: ticket.relatedPaymentOrderId,
            lastMessageAt: ticket.lastMessageAt,
            lastMessageBy: ticket.lastMessageBy,
            reopenCount: ticket.reopenCount,
            resolvedAt: ticket.resolvedAt,
            closedAt: ticket.closedAt,
            createdAt: ticket.createdAt,
            updatedAt: ticket.updatedAt,
          },
        });

        await tx.ticketMessage.create({
          data: {
            id: initialMessage.id,
            ticketId: initialMessage.ticketId,
            senderId: initialMessage.senderId,
            senderRole: initialMessage.senderRole,
            body: initialMessage.body,
            attachmentUrls: initialMessage.attachmentUrls,
            createdAt: initialMessage.createdAt,
          },
        });

        return savedTicket;
      });

      return this.toTicketDomain(created);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findById(id: string): Promise<SupportTicket | null> {
    try {
      const row = await prisma.supportTicket.findUnique({ where: { id } });
      return row ? this.toTicketDomain(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findDetailById(id: string): Promise<TicketDetailView | null> {
    try {
      const row = await prisma.supportTicket.findUnique({
        where: { id },
        include: {
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              profileImage: true,
              isBlocked: true,
              wallet: {
                select: {
                  balance: true,
                  status: true,
                },
              },
            },
          },
          relatedOrder: {
            select: {
              id: true,
              symbol: true,
              side: true,
              orderType: true,
              productType: true,
              status: true,
              quantity: true,
              price: true,
              averagePrice: true,
              rejectionReason: true,
              createdAt: true,
            },
          },
          relatedPaymentOrder: {
            select: {
              id: true,
              orderId: true,
              paymentId: true,
              realAmount: true,
              virtualAmount: true,
              status: true,
              auditRemark: true,
              createdAt: true,
            },
          },
          messages: {
            orderBy: { createdAt: "asc" },
            include: {
              sender: {
                select: {
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
      });

      if (!row) {
        return null;
      }

      return {
        ticket: this.toTicketDomain(row),
        messages: row.messages.map((msg) => this.toMessageView(msg)),
        user: {
          id: row.user.id,
          firstName: row.user.firstName,
          lastName: row.user.lastName,
          email: row.user.email,
          profileImage: row.user.profileImage,
          isBlocked: row.user.isBlocked,
          walletBalance: row.user.wallet ? Number(row.user.wallet.balance) : 0,
          walletStatus: row.user.wallet?.status ?? null,
        },
        relatedOrder: row.relatedOrder
          ? {
              id: row.relatedOrder.id,
              symbol: row.relatedOrder.symbol,
              side: row.relatedOrder.side,
              orderType: row.relatedOrder.orderType,
              productType: row.relatedOrder.productType,
              status: row.relatedOrder.status,
              quantity: row.relatedOrder.quantity,
              price: row.relatedOrder.price ? Number(row.relatedOrder.price) : null,
              averagePrice: row.relatedOrder.averagePrice
                ? Number(row.relatedOrder.averagePrice)
                : null,
              rejectionReason: row.relatedOrder.rejectionReason,
              createdAt: row.relatedOrder.createdAt,
            }
          : null,
        relatedPaymentOrder: row.relatedPaymentOrder
          ? {
              id: row.relatedPaymentOrder.id,
              orderId: row.relatedPaymentOrder.orderId,
              paymentId: row.relatedPaymentOrder.paymentId,
              realAmount: Number(row.relatedPaymentOrder.realAmount),
              virtualAmount: Number(row.relatedPaymentOrder.virtualAmount),
              status: row.relatedPaymentOrder.status,
              auditRemark: row.relatedPaymentOrder.auditRemark,
              createdAt: row.relatedPaymentOrder.createdAt,
            }
          : null,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findUserTickets(
    options: UserTicketFilterOptions
  ): Promise<PaginatedTicketsResult<SupportTicket>> {
    try {
      const { userId, page, limit, status, category, search } = options;
      const skip = (page - 1) * limit;
      const trimmedSearch = search?.trim();

      const where: Prisma.SupportTicketWhereInput = {
        userId,
        ...(status ? { status } : {}),
        ...(category ? { category } : {}),
        ...(trimmedSearch
          ? {
              OR: [
                { ticketNumber: { contains: trimmedSearch, mode: "insensitive" } },
                { subject: { contains: trimmedSearch, mode: "insensitive" } },
              ],
            }
          : {}),
      };

      const [rows, total] = await Promise.all([
        prisma.supportTicket.findMany({
          where,
          orderBy: { lastMessageAt: "desc" },
          skip,
          take: limit,
        }),
        prisma.supportTicket.count({ where }),
      ]);

      return {
        items: rows.map((row) => this.toTicketDomain(row)),
        total,
        page,
        limit,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAdminTickets(
    options: AdminTicketFilterOptions
  ): Promise<PaginatedTicketsResult<AdminTicketQueueItem>> {
    try {
      const {
        page,
        limit,
        status,
        category,
        priority,
        awaitingAdminReply,
        search,
      } = options;
      const skip = (page - 1) * limit;
      const trimmedSearch = search?.trim();

      const where: Prisma.SupportTicketWhereInput = {
        ...(status ? { status } : {}),
        ...(category ? { category } : {}),
        ...(priority ? { priority } : {}),
        ...(awaitingAdminReply
          ? {
              status: {
                in: [
                  TicketStatus.OPEN,
                  TicketStatus.IN_PROGRESS,
                  TicketStatus.WAITING_ON_USER,
                ],
              },
              lastMessageBy: TicketSenderRole.USER,
            }
          : {}),
        ...(trimmedSearch
          ? {
              OR: [
                { ticketNumber: { contains: trimmedSearch, mode: "insensitive" } },
                { subject: { contains: trimmedSearch, mode: "insensitive" } },
                { user: { id: { contains: trimmedSearch, mode: "insensitive" } } },
                { user: { email: { contains: trimmedSearch, mode: "insensitive" } } },
                { user: { firstName: { contains: trimmedSearch, mode: "insensitive" } } },
                { user: { lastName: { contains: trimmedSearch, mode: "insensitive" } } },
              ],
            }
          : {}),
      };

      const [rows, total] = await Promise.all([
        prisma.supportTicket.findMany({
          where,
          orderBy: [{ lastMessageAt: "desc" }],
          skip,
          take: limit,
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                email: true,
                profileImage: true,
              },
            },
          },
        }),
        prisma.supportTicket.count({ where }),
      ]);

      return {
        items: rows.map((row) => ({
          ticket: this.toTicketDomain(row),
          user: {
            id: row.user.id,
            firstName: row.user.firstName,
            lastName: row.user.lastName,
            email: row.user.email,
            profileImage: row.user.profileImage,
          },
        })),
        total,
        page,
        limit,
        totalPages: total === 0 ? 0 : Math.ceil(total / limit),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async getAdminMetrics(): Promise<AdminSupportMetrics> {
    try {
      const [
        openCount,
        inProgressCount,
        waitingOnUserCount,
        resolvedCount,
        closedCount,
        awaitingAdminReplyCount,
      ] = await Promise.all([
        prisma.supportTicket.count({ where: { status: TicketStatus.OPEN } }),
        prisma.supportTicket.count({ where: { status: TicketStatus.IN_PROGRESS } }),
        prisma.supportTicket.count({ where: { status: TicketStatus.WAITING_ON_USER } }),
        prisma.supportTicket.count({ where: { status: TicketStatus.RESOLVED } }),
        prisma.supportTicket.count({ where: { status: TicketStatus.CLOSED } }),
        prisma.supportTicket.count({
          where: {
            status: {
              in: [
                TicketStatus.OPEN,
                TicketStatus.IN_PROGRESS,
                TicketStatus.WAITING_ON_USER,
              ],
            },
            lastMessageBy: TicketSenderRole.USER,
          },
        }),
      ]);

      return {
        openCount,
        inProgressCount,
        waitingOnUserCount,
        resolvedCount,
        closedCount,
        awaitingAdminReplyCount,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async addMessageAndUpdateTicket(
    ticket: SupportTicket,
    message: TicketMessage,
    systemMessage?: TicketMessage
  ): Promise<TicketMessageView> {
    try {
      const savedMessage = await prisma.$transaction(async (tx) => {
        await tx.supportTicket.update({
          where: { id: ticket.id },
          data: {
            status: ticket.status,
            priority: ticket.priority,
            lastMessageAt: ticket.lastMessageAt,
            lastMessageBy: ticket.lastMessageBy,
            reopenCount: ticket.reopenCount,
            resolvedAt: ticket.resolvedAt,
            closedAt: ticket.closedAt,
            updatedAt: ticket.updatedAt,
          },
        });

        const createdMessage = await tx.ticketMessage.create({
          data: {
            id: message.id,
            ticketId: message.ticketId,
            senderId: message.senderId,
            senderRole: message.senderRole,
            body: message.body,
            attachmentUrls: message.attachmentUrls,
            createdAt: message.createdAt,
          },
          include: {
            sender: {
              select: {
                firstName: true,
                lastName: true,
              },
            },
          },
        });

        if (systemMessage) {
          await tx.ticketMessage.create({
            data: {
              id: systemMessage.id,
              ticketId: systemMessage.ticketId,
              senderId: null,
              senderRole: systemMessage.senderRole,
              body: systemMessage.body,
              attachmentUrls: [],
              createdAt: systemMessage.createdAt,
            },
          });
        }

        return createdMessage;
      });

      return this.toMessageView(savedMessage);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async updateTicketWithSystemMessage(
    ticket: SupportTicket,
    systemMessage: TicketMessage
  ): Promise<SupportTicket> {
    try {
      const updated = await prisma.$transaction(async (tx) => {
        const savedTicket = await tx.supportTicket.update({
          where: { id: ticket.id },
          data: {
            status: ticket.status,
            priority: ticket.priority,
            lastMessageAt: ticket.lastMessageAt,
            lastMessageBy: ticket.lastMessageBy,
            reopenCount: ticket.reopenCount,
            resolvedAt: ticket.resolvedAt,
            closedAt: ticket.closedAt,
            updatedAt: ticket.updatedAt,
          },
        });

        await tx.ticketMessage.create({
          data: {
            id: systemMessage.id,
            ticketId: systemMessage.ticketId,
            senderId: null,
            senderRole: systemMessage.senderRole,
            body: systemMessage.body,
            attachmentUrls: [],
            createdAt: systemMessage.createdAt,
          },
        });

        return savedTicket;
      });

      return this.toTicketDomain(updated);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findResolvedTicketsOlderThan(
    cutoffDate: Date,
    limit: number = 100
  ): Promise<SupportTicket[]> {
    try {
      const rows = await prisma.supportTicket.findMany({
        where: {
          status: TicketStatus.RESOLVED,
          resolvedAt: {
            lte: cutoffDate,
          },
        },
        orderBy: { resolvedAt: "asc" },
        take: limit,
      });

      return rows.map((row) => this.toTicketDomain(row));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async validateOrderOwnership(orderId: string, userId: string): Promise<boolean> {
    try {
      const order = await prisma.order.findFirst({
        where: { id: orderId, userId },
        select: { id: true },
      });
      return Boolean(order);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async validatePaymentOrderOwnership(
    paymentOrderId: string,
    userId: string
  ): Promise<boolean> {
    try {
      const payment = await prisma.paymentOrder.findFirst({
        where: { id: paymentOrderId, userId },
        select: { id: true },
      });
      return Boolean(payment);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toTicketDomain(raw: RawSupportTicket): SupportTicket {
    return SupportTicket.reconstitute({
      id: raw.id,
      ticketNumber: raw.ticketNumber,
      userId: raw.userId,
      category: raw.category as TicketCategory,
      priority: raw.priority as TicketPriority,
      status: raw.status as TicketStatus,
      subject: raw.subject,
      relatedOrderId: raw.relatedOrderId,
      relatedPaymentOrderId: raw.relatedPaymentOrderId,
      lastMessageAt: raw.lastMessageAt,
      lastMessageBy: raw.lastMessageBy as TicketSenderRole,
      reopenCount: raw.reopenCount,
      resolvedAt: raw.resolvedAt,
      closedAt: raw.closedAt,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    });
  }

  private toMessageView(raw: RawTicketMessageWithSender): TicketMessageView {
    const senderName = raw.sender
      ? `${raw.sender.firstName} ${raw.sender.lastName}`.trim()
      : null;

    return {
      message: TicketMessage.reconstitute({
        id: raw.id,
        ticketId: raw.ticketId,
        senderId: raw.senderId,
        senderRole: raw.senderRole as TicketSenderRole,
        body: raw.body,
        attachmentUrls: raw.attachmentUrls,
        createdAt: raw.createdAt,
      }),
      senderName,
    };
  }
}
