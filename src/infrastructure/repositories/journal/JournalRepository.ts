import { Prisma } from "../../database/generated/prisma/client";
import { prisma } from "../../database/prisma";
import { handlePrismaError } from "../../database/handlePrismaError";
import {
  JournalMood,
  JournalNote,
} from "../../../domain/entities/journal/JournalNote";
import {
  JournalTag,
  JournalTagCategory,
} from "../../../domain/entities/journal/JournalTag";
import {
  IJournalRepository,
  JournalLinkedTradeSummary,
  JournalNoteView,
} from "../../../domain/repositories/journal/IJournalRepository";
import {
  OrderSide,
  OrderType,
  ProductType,
} from "../../../domain/entities/trading/Order";

const journalTradeSummarySelect = {
  id: true,
  orderId: true,
  symbol: true,
  side: true,
  productType: true,
  quantity: true,
  price: true,
  tradeValue: true,
  executedAt: true,
  order: {
    select: {
      orderType: true,
    },
  },
} satisfies Prisma.TradeSelect;

const journalNoteWithRelations = {
  trades: {
    include: {
      trade: {
        select: journalTradeSummarySelect,
      },
    },
  },
  tags: {
    include: {
      tag: {
        select: {
          id: true,
          name: true,
          category: true,
          color: true,
        },
      },
    },
  },
} satisfies Prisma.JournalNoteInclude;

type RawJournalTradeSummary = Prisma.TradeGetPayload<{
  select: typeof journalTradeSummarySelect;
}>;

type RawJournalNoteWithRelations = Prisma.JournalNoteGetPayload<{
  include: typeof journalNoteWithRelations;
}>;

/**
 * Prisma persistence adapter for `IJournalRepository`.
 *
 * Manages journal notes, trade links, and custom strategy/mistake tags.
 */
export class JournalRepository implements IJournalRepository {
  async createNote(note: JournalNote): Promise<JournalNoteView> {
    try {
      const tradeIds = note.tradeIds;
      const tagIds = note.tagIds;

      const created = await prisma.journalNote.create({
        data: {
          id: note.id,
          userId: note.userId,
          tradeDate: note.tradeDate,
          title: note.title,
          content: note.content,
          mood: note.mood,
          rating: note.rating,
          ...(tradeIds.length > 0
            ? {
                trades: {
                  create: tradeIds.map((tradeId) => ({ tradeId })),
                },
              }
            : {}),
          ...(tagIds.length > 0
            ? {
                tags: {
                  create: tagIds.map((tagId) => ({ tagId })),
                },
              }
            : {}),
        },
        include: journalNoteWithRelations,
      });

      return this.toNoteView(created);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async updateNote(note: JournalNote): Promise<JournalNoteView> {
    try {
      const tradeIds = note.tradeIds;
      const tagIds = note.tagIds;

      const updated = await prisma.$transaction(async (tx) => {
        await tx.journalNoteTrade.deleteMany({
          where: { noteId: note.id },
        });
        await tx.journalNoteTag.deleteMany({
          where: { noteId: note.id },
        });

        return await tx.journalNote.update({
          where: { id: note.id },
          data: {
            tradeDate: note.tradeDate,
            title: note.title,
            content: note.content,
            mood: note.mood,
            rating: note.rating,
            updatedAt: note.updatedAt,
            ...(tradeIds.length > 0
              ? {
                  trades: {
                    create: tradeIds.map((tradeId) => ({ tradeId })),
                  },
                }
              : {}),
            ...(tagIds.length > 0
              ? {
                  tags: {
                    create: tagIds.map((tagId) => ({ tagId })),
                  },
                }
              : {}),
          },
          include: journalNoteWithRelations,
        });
      });

      return this.toNoteView(updated);
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findNoteByIdAndUserId(
    id: string,
    userId: string
  ): Promise<JournalNote | null> {
    try {
      const raw = await prisma.journalNote.findFirst({
        where: { id, userId },
        include: {
          trades: { select: { tradeId: true } },
          tags: { select: { tagId: true } },
        },
      });

      if (!raw) return null;

      return JournalNote.create({
        id: raw.id,
        userId: raw.userId,
        tradeDate: raw.tradeDate,
        title: raw.title,
        content: raw.content,
        mood: (raw.mood as JournalMood | null) ?? null,
        rating: raw.rating,
        tradeIds: raw.trades.map((t) => t.tradeId),
        tagIds: raw.tags.map((t) => t.tagId),
        createdAt: raw.createdAt,
        updatedAt: raw.updatedAt,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async deleteNote(id: string, userId: string): Promise<boolean> {
    try {
      const result = await prisma.journalNote.deleteMany({
        where: { id, userId },
      });
      return result.count > 0;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findNotesByDate(
    userId: string,
    date: string
  ): Promise<JournalNoteView[]> {
    try {
      const rawNotes = await prisma.journalNote.findMany({
        where: { userId, tradeDate: date },
        orderBy: { createdAt: "desc" },
        include: journalNoteWithRelations,
      });

      return rawNotes.map((r) => this.toNoteView(r));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findDayTrades(
    userId: string,
    from: Date,
    to: Date
  ): Promise<JournalLinkedTradeSummary[]> {
    try {
      const rawTrades = await prisma.trade.findMany({
        where: {
          userId,
          executedAt: {
            gte: from,
            lte: to,
          },
        },
        orderBy: { executedAt: "desc" },
        select: journalTradeSummarySelect,
      });

      return rawTrades.map((trade) => this.toTradeSummary(trade));
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findNoteCountsByDate(
    userId: string,
    fromDate: string,
    toDate: string
  ): Promise<Map<string, number>> {
    try {
      const grouped = await prisma.journalNote.groupBy({
        by: ["tradeDate"],
        where: {
          userId,
          tradeDate: {
            gte: fromDate,
            lte: toDate,
          },
        },
        _count: { id: true },
      });

      const counts = new Map<string, number>();
      for (const row of grouped) {
        counts.set(row.tradeDate, row._count.id);
      }
      return counts;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async countNotesByUserId(userId: string): Promise<number> {
    try {
      return await prisma.journalNote.count({
        where: { userId },
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findTagsByUserId(userId: string): Promise<JournalTag[]> {
    try {
      const raw = await prisma.journalTag.findMany({
        where: { userId },
        orderBy: [{ category: "asc" }, { name: "asc" }],
      });

      return raw.map((t) =>
        JournalTag.create({
          id: t.id,
          userId: t.userId,
          name: t.name,
          category: t.category as JournalTagCategory,
          color: t.color,
          createdAt: t.createdAt,
        })
      );
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async findTagByName(
    userId: string,
    name: string
  ): Promise<JournalTag | null> {
    try {
      const raw = await prisma.journalTag.findFirst({
        where: {
          userId,
          name: { equals: name, mode: "insensitive" },
        },
      });
      if (!raw) return null;

      return JournalTag.create({
        id: raw.id,
        userId: raw.userId,
        name: raw.name,
        category: raw.category as JournalTagCategory,
        color: raw.color,
        createdAt: raw.createdAt,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async createTag(tag: JournalTag): Promise<JournalTag> {
    try {
      const created = await prisma.journalTag.create({
        data: {
          id: tag.id,
          userId: tag.userId,
          name: tag.name,
          category: tag.category,
          color: tag.color,
          createdAt: tag.createdAt,
        },
      });

      return JournalTag.create({
        id: created.id,
        userId: created.userId,
        name: created.name,
        category: created.category as JournalTagCategory,
        color: created.color,
        createdAt: created.createdAt,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async createTagsBatch(tags: JournalTag[]): Promise<void> {
    try {
      if (tags.length === 0) return;
      await prisma.journalTag.createMany({
        data: tags.map((tag) => ({
          id: tag.id,
          userId: tag.userId,
          name: tag.name,
          category: tag.category,
          color: tag.color,
          createdAt: tag.createdAt,
        })),
        skipDuplicates: true,
      });
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async deleteTag(id: string, userId: string): Promise<boolean> {
    try {
      const result = await prisma.journalTag.deleteMany({
        where: { id, userId },
      });
      return result.count > 0;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async validateUserTradeIds(
    userId: string,
    tradeIds: string[]
  ): Promise<boolean> {
    try {
      if (tradeIds.length === 0) return true;
      const count = await prisma.trade.count({
        where: {
          userId,
          id: { in: tradeIds },
        },
      });
      return count === tradeIds.length;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  async validateUserTagIds(
    userId: string,
    tagIds: string[]
  ): Promise<boolean> {
    try {
      if (tagIds.length === 0) return true;
      const count = await prisma.journalTag.count({
        where: {
          userId,
          id: { in: tagIds },
        },
      });
      return count === tagIds.length;
    } catch (error) {
      handlePrismaError(error);
    }
  }

  private toTradeSummary(
    trade: RawJournalTradeSummary
  ): JournalLinkedTradeSummary {
    return {
      id: trade.id,
      orderId: trade.orderId,
      symbol: trade.symbol,
      side: trade.side as OrderSide,
      orderType: trade.order.orderType as OrderType,
      productType: trade.productType as ProductType,
      quantity: trade.quantity,
      price: Number(trade.price),
      tradeValue: Number(trade.tradeValue),
      executedAt: trade.executedAt,
    };
  }

  private toNoteView(raw: RawJournalNoteWithRelations): JournalNoteView {
    return {
      id: raw.id,
      userId: raw.userId,
      tradeDate: raw.tradeDate,
      title: raw.title,
      content: raw.content,
      mood: (raw.mood as JournalMood | null) ?? null,
      rating: raw.rating,
      trades: raw.trades.map(({ trade }) => this.toTradeSummary(trade)),
      tags: raw.tags.map(({ tag }) => ({
        id: tag.id,
        name: tag.name,
        category: tag.category as JournalTagCategory,
        color: tag.color,
      })),
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
    };
  }
}
