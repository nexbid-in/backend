import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const JournalMood = {
  DISCIPLINED: "DISCIPLINED",
  CONFIDENT: "CONFIDENT",
  NEUTRAL: "NEUTRAL",
  ANXIOUS: "ANXIOUS",
  FOMO: "FOMO",
  GREEDY: "GREEDY",
  REVENGE: "REVENGE",
} as const;

export type JournalMood = (typeof JournalMood)[keyof typeof JournalMood];

export interface JournalNoteProps {
  id: string;
  userId: string;
  tradeDate: string;
  title: string;
  content: string;
  mood?: JournalMood | null;
  rating?: number | null;
  tradeIds?: string[];
  tagIds?: string[];
  createdAt?: Date;
  updatedAt?: Date;
}

const DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Domain entity representing a user's trading journal reflection for a trading day,
 * optionally linked to specific executed trades, tags, mood, and execution rating.
 */
export class JournalNote {
  private constructor(
    private readonly props: {
      id: string;
      userId: string;
      tradeDate: string;
      title: string;
      content: string;
      mood: JournalMood | null;
      rating: number | null;
      tradeIds: string[];
      tagIds: string[];
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static create(props: JournalNoteProps): JournalNote {
    const title = props.title?.trim() ?? "";
    const content = props.content?.trim() ?? "";
    const tradeDate = props.tradeDate?.trim() ?? "";

    if (!props.id || !props.userId || !DATE_REGEX.test(tradeDate)) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (!title || title.length > 150) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (!content || content.length > 5000) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (
      props.rating !== undefined &&
      props.rating !== null &&
      (!Number.isInteger(props.rating) || props.rating < 1 || props.rating > 5)
    ) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    return new JournalNote({
      id: props.id,
      userId: props.userId,
      tradeDate,
      title,
      content,
      mood: props.mood ?? null,
      rating: props.rating ?? null,
      tradeIds: Array.from(new Set(props.tradeIds ?? [])),
      tagIds: Array.from(new Set(props.tagIds ?? [])),
      createdAt: props.createdAt ?? new Date(),
      updatedAt: props.updatedAt ?? new Date(),
    });
  }

  public update(input: {
    tradeDate?: string;
    title?: string;
    content?: string;
    mood?: JournalMood | null;
    rating?: number | null;
    tradeIds?: string[];
    tagIds?: string[];
  }): void {
    if (input.tradeDate !== undefined) {
      const nextDate = input.tradeDate.trim();
      if (!DATE_REGEX.test(nextDate)) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      this.props.tradeDate = nextDate;
    }

    if (input.title !== undefined) {
      const nextTitle = input.title.trim();
      if (!nextTitle || nextTitle.length > 150) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      this.props.title = nextTitle;
    }

    if (input.content !== undefined) {
      const nextContent = input.content.trim();
      if (!nextContent || nextContent.length > 5000) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      this.props.content = nextContent;
    }

    if (input.mood !== undefined) {
      this.props.mood = input.mood;
    }

    if (input.rating !== undefined) {
      if (
        input.rating !== null &&
        (!Number.isInteger(input.rating) || input.rating < 1 || input.rating > 5)
      ) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      this.props.rating = input.rating;
    }

    if (input.tradeIds !== undefined) {
      this.props.tradeIds = Array.from(new Set(input.tradeIds));
    }

    if (input.tagIds !== undefined) {
      this.props.tagIds = Array.from(new Set(input.tagIds));
    }

    this.props.updatedAt = new Date();
  }

  get id(): string { return this.props.id; }
  get userId(): string { return this.props.userId; }
  get tradeDate(): string { return this.props.tradeDate; }
  get title(): string { return this.props.title; }
  get content(): string { return this.props.content; }
  get mood(): JournalMood | null { return this.props.mood; }
  get rating(): number | null { return this.props.rating; }
  get tradeIds(): string[] { return [...this.props.tradeIds]; }
  get tagIds(): string[] { return [...this.props.tagIds]; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
