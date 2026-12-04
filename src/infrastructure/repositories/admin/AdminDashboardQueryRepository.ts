import { prisma } from "../../database/prisma";
import { handlePrismaError } from "../../database/handlePrismaError";
import { MarketHoursService } from "../../../application/services/trading/MarketHoursService";
import { DashboardTrendBuilder } from "../../../application/services/admin/DashboardTrendBuilder";
import {
  AdminDashboardConcentratedSymbolDTO,
  AdminDashboardDTO,
  AdminDashboardRange,
} from "../../../application/dto/admin/AdminDashboardDTOs";
import { IAdminDashboardQueryRepository } from "../../../domain/repositories/admin/IAdminDashboardQueryRepository";
import { PaymentStatus } from "../../../domain/entities/PaymentOrder";

/**
 * Read-optimized Prisma query repository that aggregates executive KPIs,
 * time-series trends, operational alerts, symbol concentration, and live feeds
 * for the Admin Executive Control Center.
 */
export class AdminDashboardQueryRepository
  implements IAdminDashboardQueryRepository
{
  async getDashboardSummary(
    range: AdminDashboardRange
  ): Promise<AdminDashboardDTO> {
    try {
      const startOfTodayIst = MarketHoursService.getStartOfTodayIst();
      const sevenDaysAgo = new Date(
        startOfTodayIst.getTime() - 6 * 24 * 60 * 60 * 1000
      );
      const trendStartDate = DashboardTrendBuilder.getRangeStartDate(range);

      const [
        totalUsers,
        newUsersThisWeek,
        dauCount,
        blockedUsersCount,
        totalSuccessAgg,
        todaySuccessAgg,
        pendingPaymentsAgg,
        failedPaymentsCount,
        walletMarginAgg,
        walletStatusGroups,
        totalTradesAgg,
        todayTradesCount,
        orderStatusGroups,
        pendingAmoOrdersCount,
        openPositionProductGroups,
        topPositionGroups,
        haltedStocksCount,
        trendTrades,
        trendPayments,
        recentOrdersRaw,
        recentTopupsRaw,
      ] = await Promise.all([
        prisma.user.count({ where: { role: "USER" } }),
        prisma.user.count({
          where: { role: "USER", createdAt: { gte: sevenDaysAgo } },
        }),
        prisma.user.count({
          where: { role: "USER", lastActiveAt: { gte: startOfTodayIst } },
        }),
        prisma.user.count({ where: { role: "USER", isBlocked: true } }),
        prisma.paymentOrder.aggregate({
          where: { status: PaymentStatus.SUCCESS },
          _sum: { realAmount: true },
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
          _sum: { usedMargin: true },
        }),
        prisma.wallet.groupBy({
          by: ["status"],
          where: { status: { in: ["FROZEN", "SUSPENDED"] } },
          _count: { id: true },
        }),
        prisma.trade.aggregate({
          _sum: { tradeValue: true },
          _count: { id: true },
        }),
        prisma.trade.count({
          where: { executedAt: { gte: startOfTodayIst } },
        }),
        prisma.order.groupBy({
          by: ["status"],
          _count: { id: true },
        }),
        prisma.order.count({
          where: { isAmo: true, status: "PENDING" },
        }),
        prisma.position.groupBy({
          by: ["productType"],
          where: { quantity: { gt: 0 } },
          _count: { id: true },
        }),
        prisma.position.groupBy({
          by: ["symbol", "productType"],
          where: { quantity: { gt: 0 } },
          _count: { id: true },
          _sum: { quantity: true, blockedMargin: true },
        }),
        prisma.stock.count({
          where: {
            OR: [
              { isActive: false },
              { type: { not: "INDEX" }, isTradable: false },
            ],
          },
        }),
        prisma.trade.findMany({
          where: { executedAt: { gte: trendStartDate } },
          select: { executedAt: true, tradeValue: true },
        }),
        prisma.paymentOrder.findMany({
          where: {
            status: PaymentStatus.SUCCESS,
            createdAt: { gte: trendStartDate },
          },
          select: { createdAt: true, realAmount: true },
        }),
        prisma.order.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            symbol: true,
            side: true,
            productType: true,
            orderType: true,
            quantity: true,
            price: true,
            averagePrice: true,
            status: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        }),
        prisma.paymentOrder.findMany({
          take: 5,
          orderBy: { createdAt: "desc" },
          select: {
            id: true,
            realAmount: true,
            virtualAmount: true,
            status: true,
            createdAt: true,
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
              },
            },
          },
        }),
      ]);

      // Payment conversion rate
      const successfulTopupsCount = totalSuccessAgg._count.id;
      const completedPayments = successfulTopupsCount + failedPaymentsCount;
      const paymentSuccessRate =
        completedPayments > 0
          ? +((successfulTopupsCount / completedPayments) * 100).toFixed(1)
          : 100;

      // Order fill rate (Executed vs terminal orders)
      const orderStatusMap = new Map<string, number>(
        orderStatusGroups.map((g) => [g.status, g._count.id])
      );
      const executedOrders = orderStatusMap.get("EXECUTED") ?? 0;
      const cancelledOrders = orderStatusMap.get("CANCELLED") ?? 0;
      const rejectedOrders = orderStatusMap.get("REJECTED") ?? 0;
      const terminalOrders = executedOrders + cancelledOrders + rejectedOrders;
      const orderFillRate =
        terminalOrders > 0
          ? +((executedOrders / terminalOrders) * 100).toFixed(1)
          : 100;

      // Open positions breakdown
      const productMap = new Map<string, number>(
        openPositionProductGroups.map((g) => [g.productType, g._count.id])
      );
      const misOpenPositionsCount = productMap.get("MIS") ?? 0;
      const cncOpenPositionsCount = productMap.get("CNC") ?? 0;
      const openPositionsCount = misOpenPositionsCount + cncOpenPositionsCount;

      // Restricted wallets breakdown
      const walletStatusMap = new Map<string, number>(
        walletStatusGroups.map((g) => [g.status, g._count.id])
      );
      const frozenWalletsCount = walletStatusMap.get("FROZEN") ?? 0;
      const suspendedWalletsCount = walletStatusMap.get("SUSPENDED") ?? 0;
      const restrictedWalletsCount = frozenWalletsCount + suspendedWalletsCount;

      // Top concentrated symbols lookup (separating MIS Positions and CNC Holdings)
      let topConcentratedSymbols: AdminDashboardConcentratedSymbolDTO[] = [];
      if (topPositionGroups.length > 0) {
        const symbolAggMap = new Map<
          string,
          {
            misPositionsCount: number;
            cncHoldingsCount: number;
            totalQuantity: number;
            blockedMargin: number;
          }
        >();

        for (const group of topPositionGroups) {
          const existing = symbolAggMap.get(group.symbol) ?? {
            misPositionsCount: 0,
            cncHoldingsCount: 0,
            totalQuantity: 0,
            blockedMargin: 0,
          };

          if (group.productType === "MIS") {
            existing.misPositionsCount += group._count.id;
          } else {
            existing.cncHoldingsCount += group._count.id;
          }
          existing.totalQuantity += group._sum.quantity ?? 0;
          existing.blockedMargin = +(
            existing.blockedMargin + Number(group._sum.blockedMargin ?? 0)
          ).toFixed(2);

          symbolAggMap.set(group.symbol, existing);
        }

        const topEntries = Array.from(symbolAggMap.entries())
          .sort((a, b) => b[1].blockedMargin - a[1].blockedMargin)
          .slice(0, 5);

        const symbols = topEntries.map(([symbol]) => symbol);
        const stocks = await prisma.stock.findMany({
          where: { symbol: { in: symbols } },
          select: { symbol: true, name: true },
        });
        const stockNameMap = new Map<string, string>(
          stocks.map((s) => [s.symbol, s.name])
        );

        topConcentratedSymbols = topEntries.map(([symbol, agg]) => ({
          symbol,
          companyName: stockNameMap.get(symbol) ?? symbol,
          misPositionsCount: agg.misPositionsCount,
          cncHoldingsCount: agg.cncHoldingsCount,
          totalQuantity: agg.totalQuantity,
          blockedMargin: agg.blockedMargin,
        }));
      }

      const dauPercentage =
        totalUsers > 0 ? +((dauCount / totalUsers) * 100).toFixed(1) : 0;

      const trends = DashboardTrendBuilder.buildTrends(
        range,
        trendTrades.map((t) => ({
          executedAt: t.executedAt,
          tradeValue: Number(t.tradeValue),
        })),
        trendPayments.map((p) => ({
          createdAt: p.createdAt,
          realAmount: Number(p.realAmount),
        }))
      );

      return {
        range,
        kpis: {
          totalUsers,
          newUsersThisWeek,
          dauCount,
          dauPercentage,
          blockedUsersCount,
          totalRealRevenue: Number(totalSuccessAgg._sum.realAmount ?? 0),
          todayRealRevenue: Number(todaySuccessAgg._sum.realAmount ?? 0),
          successfulTopupsCount,
          paymentSuccessRate,
          totalTradesCount: totalTradesAgg._count.id,
          todayTradesCount,
          totalTurnover: Number(totalTradesAgg._sum.tradeValue ?? 0),
          orderFillRate,
          totalLockedMargin: Number(walletMarginAgg._sum.usedMargin ?? 0),
          openPositionsCount,
          misOpenPositionsCount,
          cncOpenPositionsCount,
        },
        trends,
        alerts: {
          pendingPaymentsCount: pendingPaymentsAgg._count.id,
          pendingPaymentsAmount: Number(pendingPaymentsAgg._sum.realAmount ?? 0),
          restrictedWalletsCount,
          frozenWalletsCount,
          suspendedWalletsCount,
          pendingAmoOrdersCount,
          haltedStocksCount,
        },
        topConcentratedSymbols,
        recentOrders: recentOrdersRaw.map((o) => ({
          id: o.id,
          symbol: o.symbol,
          side: o.side,
          productType: o.productType,
          orderType: o.orderType,
          quantity: o.quantity,
          price: Number(o.averagePrice ?? o.price ?? 0),
          status: o.status,
          createdAt: o.createdAt,
          userId: o.user.id,
          userName: `${o.user.firstName} ${o.user.lastName}`.trim(),
        })),
        recentTopups: recentTopupsRaw.map((p) => ({
          id: p.id,
          realAmount: Number(p.realAmount),
          virtualAmount: Number(p.virtualAmount),
          status: p.status,
          createdAt: p.createdAt,
          userId: p.user.id,
          userName: `${p.user.firstName} ${p.user.lastName}`.trim(),
        })),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }
}
