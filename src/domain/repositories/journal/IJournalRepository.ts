import { JournalMood, JournalNote } from "../../entities/journal/JournalNote";
import { JournalTag, JournalTagCategory } from "../../entities/journal/JournalTag";
import { OrderSide, OrderType, ProductType } from "../../entities/trading/Order";

export interface JournalLinkedTradeSummary {
  id: string;
  orderId: string;
  symbol: string;
  side: OrderSide;
  orderType: OrderType;
  productType: ProductType;
  quantity: number;
  price: number;
  tradeValue: number;
  executedAt: Date;
}

export interface JournalTagSummary {
  id: string;
  name: string;
  category: JournalTagCategory;
  color: string;
}

export interface JournalNoteView {
  id: string;
  userId: string;
  tradeDate: string;
  title: string;
  content: string;
  mood: JournalMood | null;
  rating: number | null;
  trades: JournalLinkedTradeSummary[];
  tags: JournalTagSummary[];
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Persistence contract for user trading journal notes, linked trade executions, and tags.
 */
export interface IJournalRepository {
  createNote(note: JournalNote): Promise<JournalNoteView>;
  updateNote(note: JournalNote): Promise<JournalNoteView>;
  findNoteByIdAndUserId(id: string, userId: string): Promise<JournalNote | null>;
  deleteNote(id: string, userId: string): Promise<boolean>;
  findNotesByDate(userId: string, date: string): Promise<JournalNoteView[]>;
  findDayTrades(
    userId: string,
    from: Date,
    to: Date
  ): Promise<JournalLinkedTradeSummary[]>;
  findNoteCountsByDate(
    userId: string,
    fromDate: string,
    toDate: string
  ): Promise<Map<string, number>>;
  countNotesByUserId(userId: string): Promise<number>;

  findTagsByUserId(userId: string): Promise<JournalTag[]>;
  findTagByName(userId: string, name: string): Promise<JournalTag | null>;
  createTag(tag: JournalTag): Promise<JournalTag>;
  createTagsBatch(tags: JournalTag[]): Promise<void>;
  deleteTag(id: string, userId: string): Promise<boolean>;

  validateUserTradeIds(userId: string, tradeIds: string[]): Promise<boolean>;
  validateUserTagIds(userId: string, tagIds: string[]): Promise<boolean>;
}
