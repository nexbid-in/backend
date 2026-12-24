import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const JournalTagCategory = {
  STRATEGY: "STRATEGY",
  MISTAKE: "MISTAKE",
  GENERAL: "GENERAL",
} as const;

export type JournalTagCategory =
  (typeof JournalTagCategory)[keyof typeof JournalTagCategory];

export interface JournalTagProps {
  id: string;
  userId: string;
  name: string;
  category?: JournalTagCategory;
  color?: string;
  createdAt?: Date;
}

const HEX_COLOR_REGEX = /^#[0-9A-Fa-f]{6}$/;

/**
 * Domain entity representing a user-defined trading journal tag
 * categorized by strategy, mistake, or general label.
 */
export class JournalTag {
  private constructor(
    private readonly props: {
      id: string;
      userId: string;
      name: string;
      category: JournalTagCategory;
      color: string;
      createdAt: Date;
    }
  ) {}

  static create(props: JournalTagProps): JournalTag {
    const name = props.name?.trim() ?? "";
    const color = props.color?.trim() ?? "#10B981";

    if (!props.id || !props.userId || !name || name.length > 40) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (!HEX_COLOR_REGEX.test(color)) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    return new JournalTag({
      id: props.id,
      userId: props.userId,
      name,
      category: props.category ?? JournalTagCategory.GENERAL,
      color,
      createdAt: props.createdAt ?? new Date(),
    });
  }

  get id(): string { return this.props.id; }
  get userId(): string { return this.props.userId; }
  get name(): string { return this.props.name; }
  get category(): JournalTagCategory { return this.props.category; }
  get color(): string { return this.props.color; }
  get createdAt(): Date { return this.props.createdAt; }
}
