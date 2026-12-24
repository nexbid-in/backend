import { JournalMood } from "../../../domain/entities/journal/JournalNote";
import { JournalTagCategory } from "../../../domain/entities/journal/JournalTag";
import {
  JournalLinkedTradeSummary,
  JournalNoteView,
  JournalTagSummary,
} from "../../../domain/repositories/journal/IJournalRepository";

export type JournalNoteDTO = JournalNoteView;
export type JournalTagDTO = JournalTagSummary & {
  createdAt: Date;
};

export interface CreateJournalNoteDTO {
  tradeDate: string;
  title: string;
  content: string;
  mood?: JournalMood | null;
  rating?: number | null;
  tradeIds?: string[];
  tagIds?: string[];
}

export interface UpdateJournalNoteDTO {
  tradeDate?: string;
  title?: string;
  content?: string;
  mood?: JournalMood | null;
  rating?: number | null;
  tradeIds?: string[];
  tagIds?: string[];
}

export interface JournalCalendarQueryDTO {
  from?: string;
  to?: string;
}

export interface JournalCalendarDayDTO {
  date: string;
  grossPnL: number;
  netPnL: number;
  tradesCount: number;
  closedTradesCount: number;
  notesCount: number;
}

export interface JournalCalendarResponseDTO {
  from: string;
  to: string;
  days: JournalCalendarDayDTO[];
}

export interface JournalDayDetailResponseDTO {
  date: string;
  summary: {
    grossPnL: number;
    netPnL: number;
    totalCharges: number;
    tradesCount: number;
    closedTradesCount: number;
    notesCount: number;
  };
  trades: JournalLinkedTradeSummary[];
  notes: JournalNoteDTO[];
}

export interface CreateJournalTagDTO {
  name: string;
  category?: JournalTagCategory;
  color?: string;
}
