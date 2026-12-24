import { Prisma } from "../../database/generated/prisma/client";
import { handlePrismaError } from "../../database/handlePrismaError";
import { prisma } from "../../database/prisma";
import {
  VirtualCurrencyConfigSnapshot,
  VirtualCurrencyRateHistoryEntry,
} from "../../../domain/entities/wallet/VirtualCurrencyRate";
import {
  IVirtualCurrencyRateRepository,
  PaginatedRateHistoryResult,
  RateHistoryQueryOptions,
} from "../../../domain/repositories/wallet/IVirtualCurrencyRateRepository";

const DEFAULT_CONFIG_KEY = "DEFAULT";

const updatedBySelect = {
  select: {
    id: true,
    firstName: true,
    lastName: true,
    email: true,
  },
} as const;

type RawConfig = Prisma.VirtualCurrencyConfigGetPayload<{
  include: { updatedBy: typeof updatedBySelect };
}>;

type RawHistory = Prisma.VirtualCurrencyRateHistoryGetPayload<{
  include: { updatedBy: typeof updatedBySelect };
}>;

/**
 * Prisma persistence adapter for `IVirtualCurrencyRateRepository`.
 */
export class VirtualCurrencyRateRepository
  implements IVirtualCurrencyRateRepository
{
  async getCurrentConfig(): Promise<VirtualCurrencyConfigSnapshot | null> {
    try {
      const row = await prisma.virtualCurrencyConfig.findUnique({
        where: { key: DEFAULT_CONFIG_KEY },
        include: { updatedBy: updatedBySelect },
      });
      return row ? this.toConfigSnapshot(row) : null;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async updateRateWithHistory(input: {
    previousRate: number;
    newRate: number;
    reason: string | null;
    updatedById: string;
  }): Promise<{
    config: VirtualCurrencyConfigSnapshot;
    historyEntry: VirtualCurrencyRateHistoryEntry;
  }> {
    try {
      const result = await prisma.$transaction(async (tx) => {
        const config = await tx.virtualCurrencyConfig.upsert({
          where: { key: DEFAULT_CONFIG_KEY },
          update: {
            rate: input.newRate,
            updatedById: input.updatedById,
          },
          create: {
            key: DEFAULT_CONFIG_KEY,
            rate: input.newRate,
            updatedById: input.updatedById,
          },
          include: { updatedBy: updatedBySelect },
        });

        const historyEntry = await tx.virtualCurrencyRateHistory.create({
          data: {
            previousRate: input.previousRate,
            newRate: input.newRate,
            reason: input.reason,
            updatedById: input.updatedById,
          },
          include: { updatedBy: updatedBySelect },
        });

        return { config, historyEntry };
      });

      return {
        config: this.toConfigSnapshot(result.config),
        historyEntry: this.toHistoryEntry(result.historyEntry),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async getHistory(
    options: RateHistoryQueryOptions
  ): Promise<PaginatedRateHistoryResult> {
    try {
      const skip = (options.page - 1) * options.limit;

      const [rows, total] = await Promise.all([
        prisma.virtualCurrencyRateHistory.findMany({
          orderBy: { createdAt: "desc" },
          skip,
          take: options.limit,
          include: { updatedBy: updatedBySelect },
        }),
        prisma.virtualCurrencyRateHistory.count(),
      ]);

      return {
        items: rows.map((row) => this.toHistoryEntry(row)),
        total,
        page: options.page,
        limit: options.limit,
        totalPages: Math.max(1, Math.ceil(total / options.limit)),
      };
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toConfigSnapshot(row: RawConfig): VirtualCurrencyConfigSnapshot {
    return {
      id: row.id,
      rate: Number(row.rate),
      updatedAt: row.updatedAt,
      updatedBy: row.updatedBy ? { ...row.updatedBy } : null,
    };
  }

  private toHistoryEntry(row: RawHistory): VirtualCurrencyRateHistoryEntry {
    return {
      id: row.id,
      previousRate: Number(row.previousRate),
      newRate: Number(row.newRate),
      reason: row.reason,
      updatedBy: row.updatedBy ? { ...row.updatedBy } : null,
      createdAt: row.createdAt,
    };
  }
}
