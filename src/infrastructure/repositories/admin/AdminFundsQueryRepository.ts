import { Prisma } from "../../database/generated/prisma/client";
import { prisma } from "../../database/prisma";
import { handlePrismaError } from "../../database/handlePrismaError";
import { MarketHoursService } from "../../../application/services/trading/MarketHoursService";
import {
  AdminFundsMetrics,
  AdminPaymentOrderFilterOptions,
  AdminWalletFilterOptions,
  IAdminFundsQueryRepository,
  PaginatedAdminPaymentOrdersResult,
  PaginatedAdminWalletsResult,
} from "../../../domain/repositories/admin/IAdminFundsQueryRepository";
import { PaymentStatus } from "../../../domain/entities/PaymentOrder";
import { WalletStatus } from "../../../domain/entities/Wallet";

/**
 * Read-optimized Prisma query repository for administrative funds, platform revenue,
 * payment order ledger, and wallet oversight.
 */
export class AdminFundsQueryRepository implements IAdminFundsQueryRepository {
  async getMetrics(): Promise<AdminFundsMetrics> {
    try {
      const startOfTodayIst = MarketHoursService.getStartOfTodayIst();

      const [
        totalSuccessAgg,
        todaySuccessAgg,
        pendingAgg,
        failedCount,
        walletAgg,
        bonusAgg,
      ] = await Promise.all([
        prisma.paymentOrder.aggregate({
          where: { status: PaymentStatus.SUCCESS },
          _sum: { realAmount: true, virtualAmount: true },
          _count: { id: true },
        }),
        prisma.paymentOrder.aggregate({
          where: {
            status: PaymentStatus.SUCCESS,
            updatedAt: { gte: startOfTodayIst },
          },
          _sum: { realAmount: true },
        }),
        prisma.paymentOrder.aggregate({
          where: { status: PaymentStatus.PENDING },
          _sum: { realAmount: true },
          _count: { id: true },
        }),
        prisma.paymentOrder.count({
          where: { status: PaymentStatus.FAILED },
        }),
        prisma.wallet.aggregate({
          where: { status: "ACTIVE" },
          _sum: { balance: true, usedMargin: true },
        }),
        prisma.walletTransaction.aggregate({
          where: { type: "BONUS" },
          _sum: { amount: true },
          _count: { id: true },
        }),
      ]);

      const successfulTopupsCount = totalSuccessAgg._count.id;
      const pendingTopupsCount = pendingAgg._count.id;
      const completedAttempts = successfulTopupsCount + failedCount;
      const successRatePercentage =
        completedAttempts > 0
          ? +((successfulTopupsCount / completedAttempts) * 100).toFixed(1)
          : 100;

      return {
        totalRealRevenue: Number(totalSuccessAgg._sum.realAmount ?? 0),
        todayRealRevenue: Number(todaySuccessAgg._sum.realAmount ?? 0),
        totalVirtualIssued: Number(totalSuccessAgg._sum.virtualAmount ?? 0),
        totalBonusGiven: Number(bonusAgg._sum.amount ?? 0),
        bonusTransactionsCount: bonusAgg._count.id,
        totalActiveWalletBalance: Number(walletAgg._sum.balance ?? 0),
        totalLockedMargin: Number(walletAgg._sum.usedMargin ?? 0),
        successfulTopupsCount,
        pendingTopupsCount,
        pendingRealAmount: Number(pendingAgg._sum.realAmount ?? 0),
        failedTopupsCount: failedCount,
        successRatePercentage,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findPaymentOrders(
    options: AdminPaymentOrderFilterOptions
  ): Promise<PaginatedAdminPaymentOrdersResult> {
    try {
      const { page, limit, search, status, startDate, endDate } = options;
      const skip = (page - 1) * limit;

      const where: Prisma.PaymentOrderWhereInput = {};

      if (status && status !== "ALL") {
        where.status = status;
      }

      if (startDate || endDate) {
        where.createdAt = {
          ...(startDate ? { gte: startDate } : {}),
          ...(endDate ? { lte: endDate } : {}),
        };
      }

      if (search && search.trim() !== "") {
        const trimmed = search.trim();
        where.OR = [
          { id: { contains: trimmed, mode: "insensitive" } },
          { orderId: { contains: trimmed, mode: "insensitive" } },
          { paymentId: { contains: trimmed, mode: "insensitive" } },
          { userId: { contains: trimmed, mode: "insensitive" } },
          { user: { firstName: { contains: trimmed, mode: "insensitive" } } },
          { user: { lastName: { contains: trimmed, mode: "insensitive" } } },
          { user: { email: { contains: trimmed, mode: "insensitive" } } },
        ];
      }

      const shouldAggregateSuccess =
        !status || status === "ALL" || status === PaymentStatus.SUCCESS;

      const [rawRecords, total, revenueAgg] = await Promise.all([
        prisma.paymentOrder.findMany({
          where,
          skip,
          take: limit,
          orderBy: { createdAt: "desc" },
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
        prisma.paymentOrder.count({ where }),
        shouldAggregateSuccess
          ? prisma.paymentOrder.aggregate({
              where: {
                ...where,
                status: PaymentStatus.SUCCESS,
              },
              _sum: { realAmount: true },
            })
          : Promise.resolve({ _sum: { realAmount: null } }),
      ]);

      return {
        data: rawRecords.map((record) => ({
          id: record.id,
          userId: record.userId,
          orderId: record.orderId,
          paymentId: record.paymentId,
          realAmount: Number(record.realAmount),
          virtualAmount: Number(record.virtualAmount),
          status: record.status as PaymentStatus,
          auditRemark:
            record.auditRemark ??
            (record.status === PaymentStatus.SUCCESS
              ? "Credited to Margin"
              : record.status === PaymentStatus.FAILED
                ? "Payment failed or cancelled"
                : "Awaiting gateway confirmation"),
          createdAt: record.createdAt,
          updatedAt: record.updatedAt,
          user: record.user,
        })),
        total,
        totalRevenue: Number(revenueAgg._sum.realAmount ?? 0),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findWallets(
    options: AdminWalletFilterOptions
  ): Promise<PaginatedAdminWalletsResult> {
    try {
      const { page, limit, search, status } = options;
      const skip = (page - 1) * limit;

      const where: Prisma.WalletWhereInput = {};

      if (status && status !== "ALL") {
        where.status = status;
      }

      if (search && search.trim() !== "") {
        const trimmed = search.trim();
        where.OR = [
          { userId: { contains: trimmed, mode: "insensitive" } },
          { user: { firstName: { contains: trimmed, mode: "insensitive" } } },
          { user: { lastName: { contains: trimmed, mode: "insensitive" } } },
          { user: { email: { contains: trimmed, mode: "insensitive" } } },
        ];
      }

      const [rawWallets, total] = await Promise.all([
        prisma.wallet.findMany({
          where,
          skip,
          take: limit,
          orderBy: { totalRealSpent: "desc" },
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
        prisma.wallet.count({ where }),
      ]);

      return {
        data: rawWallets.map((w) => {
          const balance = Number(w.balance);
          const usedMargin = Number(w.usedMargin);
          const availableMargin = Math.max(0, +(balance - usedMargin).toFixed(2));

          return {
            id: w.id,
            userId: w.userId,
            balance,
            usedMargin,
            availableMargin,
            totalVirtualBought: Number(w.totalVirtualBought),
            totalRealSpent: Number(w.totalRealSpent),
            status: w.status as WalletStatus,
            createdAt: w.createdAt,
            updatedAt: w.updatedAt,
            user: w.user,
          };
        }),
        total,
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
