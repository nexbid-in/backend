import { Prisma } from "../../database/generated/prisma/client";
import { handlePrismaError } from "../../database/handlePrismaError";
import { prisma } from "../../database/prisma";
import {
  PriceAlert,
  PriceAlertCondition,
  PriceAlertStatus,
} from "../../../domain/entities/alerts/PriceAlert";
import {
  IPriceAlertRepository,
  PriceAlertView,
} from "../../../domain/repositories/alerts/IPriceAlertRepository";

const alertInclude = {
  stock: {
    select: { name: true },
  },
} satisfies Prisma.PriceAlertInclude;

type RawPriceAlert = Prisma.PriceAlertGetPayload<object>;
type RawPriceAlertWithStock = Prisma.PriceAlertGetPayload<{
  include: typeof alertInclude;
}>;

/**
 * Prisma persistence adapter for `IPriceAlertRepository`.
 */
export class PriceAlertRepository implements IPriceAlertRepository {
  async create(alert: PriceAlert): Promise<PriceAlertView> {
    try {
      const created = await prisma.priceAlert.create({
        data: {
          id: alert.id,
          userId: alert.userId,
          stockId: alert.stockId,
          symbol: alert.symbol,
          exchange: alert.exchange,
          condition: alert.condition,
          targetPrice: alert.targetPrice,
          note: alert.note,
          status: alert.status,
          lastObservedPrice: alert.lastObservedPrice,
          triggeredPrice: alert.triggeredPrice,
          triggeredAt: alert.triggeredAt,
          createdAt: alert.createdAt,
          updatedAt: alert.updatedAt,
        },
        include: alertInclude,
      });

      return this.toView(created);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findById(id: string): Promise<PriceAlertView | null> {
    try {
      const row = await prisma.priceAlert.findUnique({
        where: { id },
        include: alertInclude,
      });
      return row ? this.toView(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findByUser(userId: string, symbol?: string): Promise<PriceAlertView[]> {
    try {
      const cleanSymbol = symbol?.trim().toUpperCase();
      const rows = await prisma.priceAlert.findMany({
        where: {
          userId,
          ...(cleanSymbol ? { symbol: cleanSymbol } : {}),
        },
        orderBy: { createdAt: "desc" },
        include: alertInclude,
      });

      return rows.map((row) => this.toView(row));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async countActiveByUser(userId: string): Promise<number> {
    try {
      return await prisma.priceAlert.count({
        where: {
          userId,
          status: PriceAlertStatus.ACTIVE,
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findAllActive(): Promise<PriceAlert[]> {
    try {
      const rows = await prisma.priceAlert.findMany({
        where: { status: PriceAlertStatus.ACTIVE },
        orderBy: { createdAt: "asc" },
      });
      return rows.map((row) => this.toDomain(row));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async update(alert: PriceAlert): Promise<PriceAlertView> {
    try {
      const updated = await prisma.priceAlert.update({
        where: { id: alert.id },
        data: {
          condition: alert.condition,
          targetPrice: alert.targetPrice,
          note: alert.note,
          status: alert.status,
          lastObservedPrice: alert.lastObservedPrice,
          triggeredPrice: alert.triggeredPrice,
          triggeredAt: alert.triggeredAt,
          updatedAt: alert.updatedAt,
        },
        include: alertInclude,
      });

      return this.toView(updated);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async markTriggeredIfActive(
    id: string,
    triggeredPrice: number,
    triggeredAt: Date
  ): Promise<boolean> {
    try {
      const result = await prisma.priceAlert.updateMany({
        where: {
          id,
          status: PriceAlertStatus.ACTIVE,
        },
        data: {
          status: PriceAlertStatus.TRIGGERED,
          triggeredPrice: Number(triggeredPrice.toFixed(2)),
          lastObservedPrice: Number(triggeredPrice.toFixed(2)),
          triggeredAt,
          updatedAt: triggeredAt,
        },
      });

      return result.count === 1;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async updateLastObservedPriceBySymbol(
    symbol: string,
    lastObservedPrice: number
  ): Promise<void> {
    try {
      await prisma.priceAlert.updateMany({
        where: {
          symbol: symbol.toUpperCase().trim(),
          status: PriceAlertStatus.ACTIVE,
        },
        data: {
          lastObservedPrice: Number(lastObservedPrice.toFixed(2)),
        },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async deleteForUser(id: string, userId: string): Promise<PriceAlert | null> {
    try {
      const existing = await prisma.priceAlert.findFirst({
        where: { id, userId },
      });
      if (!existing) {
        return null;
      }

      await prisma.priceAlert.delete({
        where: { id: existing.id },
      });

      return this.toDomain(existing);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toDomain(row: RawPriceAlert): PriceAlert {
    return PriceAlert.reconstitute({
      id: row.id,
      userId: row.userId,
      stockId: row.stockId,
      symbol: row.symbol,
      exchange: row.exchange,
      condition: row.condition as PriceAlertCondition,
      targetPrice: Number(row.targetPrice),
      note: row.note,
      status: row.status as PriceAlertStatus,
      lastObservedPrice:
        row.lastObservedPrice !== null ? Number(row.lastObservedPrice) : null,
      triggeredPrice:
        row.triggeredPrice !== null ? Number(row.triggeredPrice) : null,
      triggeredAt: row.triggeredAt,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    });
  }

  private toView(row: RawPriceAlertWithStock): PriceAlertView {
    return {
      alert: this.toDomain(row),
      stockName: row.stock?.name ?? null,
    };
  }
}
