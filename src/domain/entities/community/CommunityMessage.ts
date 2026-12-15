import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const CommunityMessageType = {
  TEXT: "TEXT",
  TRADE_IDEA: "TRADE_IDEA",
  SYSTEM: "SYSTEM",
} as const;

export type CommunityMessageType =
  (typeof CommunityMessageType)[keyof typeof CommunityMessageType];

export const ALLOWED_COMMUNITY_REACTIONS = [
  "👍",
  "🚀",
  "🔥",
  "❤️",
  "👀",
  "📉",
] as const;

export type AllowedCommunityReaction =
  (typeof ALLOWED_COMMUNITY_REACTIONS)[number];

export interface CommunityMessageProps {
  id?: string;
  channelId: string;
  senderId: string;
  parentMessageId?: string | null;
  type?: CommunityMessageType;
  body: string;
  attachmentUrls?: string[];
  mentionedSymbols?: string[];
  mentionedUserIds?: string[];
  isPinned?: boolean;
  editedAt?: Date | null;
  deletedAt?: Date | null;
  deletedById?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ReconstituteCommunityMessageProps = Required<CommunityMessageProps>;

const MAX_BODY_LENGTH = 2000;
const MAX_ATTACHMENTS = 3;
const MAX_MENTIONED_SYMBOLS = 5;
const MAX_MENTIONED_USERS = 10;

/**
 * Domain entity representing a message in a community chat channel.
 *
 * Enforces message content constraints, edit ownership, and soft-deletion rules.
 */
export class CommunityMessage {
  private constructor(
    private readonly props: {
      id: string;
      channelId: string;
      senderId: string;
      parentMessageId: string | null;
      type: CommunityMessageType;
      body: string;
      attachmentUrls: string[];
      mentionedSymbols: string[];
      mentionedUserIds: string[];
      isPinned: boolean;
      editedAt: Date | null;
      deletedAt: Date | null;
      deletedById: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static create(props: CommunityMessageProps): CommunityMessage {
    const channelId = props.channelId?.trim() ?? "";
    const senderId = props.senderId?.trim() ?? "";
    const body = props.body?.trim() ?? "";
    const attachmentUrls = CommunityMessage.dedupeList(props.attachmentUrls);
    const mentionedSymbols = CommunityMessage.dedupeList(props.mentionedSymbols);
    const mentionedUserIds = CommunityMessage.dedupeList(props.mentionedUserIds);

    if (!channelId || !senderId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if ((!body && attachmentUrls.length === 0) || body.length > MAX_BODY_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (attachmentUrls.length > MAX_ATTACHMENTS) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (mentionedSymbols.length > MAX_MENTIONED_SYMBOLS) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (mentionedUserIds.length > MAX_MENTIONED_USERS) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const now = props.createdAt ?? new Date();

    return new CommunityMessage({
      id: props.id ?? crypto.randomUUID(),
      channelId,
      senderId,
      parentMessageId: props.parentMessageId ?? null,
      type: props.type ?? CommunityMessageType.TEXT,
      body,
      attachmentUrls,
      mentionedSymbols,
      mentionedUserIds,
      isPinned: props.isPinned ?? false,
      editedAt: props.editedAt ?? null,
      deletedAt: props.deletedAt ?? null,
      deletedById: props.deletedById ?? null,
      createdAt: now,
      updatedAt: props.updatedAt ?? now,
    });
  }

  static reconstitute(props: ReconstituteCommunityMessageProps): CommunityMessage {
    return new CommunityMessage({
      ...props,
      attachmentUrls: [...props.attachmentUrls],
      mentionedSymbols: [...props.mentionedSymbols],
      mentionedUserIds: [...props.mentionedUserIds],
    });
  }

  private static dedupeList(values?: string[]): string[] {
    if (!values || values.length === 0) {
      return [];
    }
    return Array.from(new Set(values.map((v) => v.trim()).filter(Boolean)));
  }

  public edit(
    actorId: string,
    newBody: string,
    mentionedSymbols: string[],
    mentionedUserIds: string[],
    now: Date = new Date()
  ): void {
    if (this.props.deletedAt) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_ALREADY_DELETED);
    }

    if (this.props.senderId !== actorId) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_EDIT_FORBIDDEN);
    }

    const trimmed = newBody.trim();
    if (!trimmed || trimmed.length > MAX_BODY_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    this.props.body = trimmed;
    this.props.mentionedSymbols = CommunityMessage.dedupeList(mentionedSymbols).slice(
      0,
      MAX_MENTIONED_SYMBOLS
    );
    this.props.mentionedUserIds = CommunityMessage.dedupeList(mentionedUserIds).slice(
      0,
      MAX_MENTIONED_USERS
    );
    this.props.editedAt = now;
    this.props.updatedAt = now;
  }

  public softDelete(actorId: string, actorRole: string, now: Date = new Date()): void {
    if (this.props.deletedAt) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_ALREADY_DELETED);
    }

    if (this.props.senderId !== actorId && actorRole !== "ADMIN") {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_DELETE_FORBIDDEN);
    }

    this.props.deletedAt = now;
    this.props.deletedById = actorId;
    this.props.isPinned = false;
    this.props.updatedAt = now;
  }

  public setPinned(isPinned: boolean, now: Date = new Date()): void {
    if (this.props.deletedAt) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_ALREADY_DELETED);
    }

    this.props.isPinned = isPinned;
    this.props.updatedAt = now;
  }

  get id(): string { return this.props.id; }
  get channelId(): string { return this.props.channelId; }
  get senderId(): string { return this.props.senderId; }
  get parentMessageId(): string | null { return this.props.parentMessageId; }
  get type(): CommunityMessageType { return this.props.type; }
  get body(): string { return this.props.body; }
  get attachmentUrls(): string[] { return [...this.props.attachmentUrls]; }
  get mentionedSymbols(): string[] { return [...this.props.mentionedSymbols]; }
  get mentionedUserIds(): string[] { return [...this.props.mentionedUserIds]; }
  get isPinned(): boolean { return this.props.isPinned; }
  get isDeleted(): boolean { return this.props.deletedAt !== null; }
  get editedAt(): Date | null { return this.props.editedAt; }
  get deletedAt(): Date | null { return this.props.deletedAt; }
  get deletedById(): string | null { return this.props.deletedById; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
