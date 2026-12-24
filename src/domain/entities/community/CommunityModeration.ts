import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const CommunityModerationAction = {
  MUTE: "MUTE",
  UNMUTE: "UNMUTE",
  BAN: "BAN",
  UNBAN: "UNBAN",
} as const;

export type CommunityModerationAction =
  (typeof CommunityModerationAction)[keyof typeof CommunityModerationAction];

export interface CommunityUserModerationProps {
  id?: string;
  userId: string;
  isMuted?: boolean;
  mutedUntil?: Date | null;
  isBanned?: boolean;
  reason?: string | null;
  moderatedById?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ReconstituteCommunityUserModerationProps =
  Required<CommunityUserModerationProps>;

/**
 * Domain entity capturing a user's community chat moderation state (mute/ban).
 */
export class CommunityUserModeration {
  private constructor(
    private readonly props: {
      id: string;
      userId: string;
      isMuted: boolean;
      mutedUntil: Date | null;
      isBanned: boolean;
      reason: string | null;
      moderatedById: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static createDefault(userId: string): CommunityUserModeration {
    const now = new Date();
    return new CommunityUserModeration({
      id: crypto.randomUUID(),
      userId,
      isMuted: false,
      mutedUntil: null,
      isBanned: false,
      reason: null,
      moderatedById: null,
      createdAt: now,
      updatedAt: now,
    });
  }

  static reconstitute(
    props: ReconstituteCommunityUserModerationProps
  ): CommunityUserModeration {
    return new CommunityUserModeration({ ...props });
  }

  public isActivelyMuted(now: Date = new Date()): boolean {
    if (!this.props.isMuted) {
      return false;
    }
    if (this.props.mutedUntil && this.props.mutedUntil.getTime() <= now.getTime()) {
      return false;
    }
    return true;
  }

  public assertCanAccessCommunity(): void {
    if (this.props.isBanned) {
      throw new AppError(ErrorCodes.COMMUNITY_USER_BANNED);
    }
  }

  public assertCanParticipate(now: Date = new Date()): void {
    this.assertCanAccessCommunity();
    if (this.isActivelyMuted(now)) {
      throw new AppError(ErrorCodes.COMMUNITY_USER_MUTED);
    }
  }

  public applyAction(
    action: CommunityModerationAction,
    adminId: string,
    options?: { muteDurationMinutes?: number; reason?: string },
    now: Date = new Date()
  ): void {
    const reason = options?.reason?.trim() || null;

    switch (action) {
      case CommunityModerationAction.MUTE: {
        this.props.isMuted = true;
        this.props.mutedUntil = options?.muteDurationMinutes
          ? new Date(now.getTime() + options.muteDurationMinutes * 60_000)
          : null;
        this.props.reason = reason;
        break;
      }
      case CommunityModerationAction.UNMUTE: {
        this.props.isMuted = false;
        this.props.mutedUntil = null;
        this.props.reason = reason;
        break;
      }
      case CommunityModerationAction.BAN: {
        this.props.isBanned = true;
        this.props.reason = reason;
        break;
      }
      case CommunityModerationAction.UNBAN: {
        this.props.isBanned = false;
        this.props.reason = reason;
        break;
      }
    }

    this.props.moderatedById = adminId;
    this.props.updatedAt = now;
  }

  get id(): string { return this.props.id; }
  get userId(): string { return this.props.userId; }
  get isMuted(): boolean { return this.props.isMuted; }
  get mutedUntil(): Date | null { return this.props.mutedUntil; }
  get isBanned(): boolean { return this.props.isBanned; }
  get reason(): string | null { return this.props.reason; }
  get moderatedById(): string | null { return this.props.moderatedById; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
