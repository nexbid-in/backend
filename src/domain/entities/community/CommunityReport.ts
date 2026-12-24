import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const CommunityReportReason = {
  SPAM: "SPAM",
  ABUSE: "ABUSE",
  SCAM_OR_PUMP: "SCAM_OR_PUMP",
  FINANCIAL_ADVICE_SPAM: "FINANCIAL_ADVICE_SPAM",
  OTHER: "OTHER",
} as const;

export type CommunityReportReason =
  (typeof CommunityReportReason)[keyof typeof CommunityReportReason];

export const CommunityReportStatus = {
  PENDING: "PENDING",
  REVIEWED: "REVIEWED",
  DISMISSED: "DISMISSED",
} as const;

export type CommunityReportStatus =
  (typeof CommunityReportStatus)[keyof typeof CommunityReportStatus];

export interface CommunityReportProps {
  id?: string;
  messageId: string;
  reporterId: string;
  reason: CommunityReportReason;
  details?: string | null;
  status?: CommunityReportStatus;
  reviewedById?: string | null;
  reviewedAt?: Date | null;
  resolutionNote?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ReconstituteCommunityReportProps = Required<CommunityReportProps>;

const MAX_DETAILS_LENGTH = 500;

/**
 * Domain entity representing a user report filed against a community message.
 */
export class CommunityMessageReport {
  private constructor(
    private readonly props: {
      id: string;
      messageId: string;
      reporterId: string;
      reason: CommunityReportReason;
      details: string | null;
      status: CommunityReportStatus;
      reviewedById: string | null;
      reviewedAt: Date | null;
      resolutionNote: string | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static create(props: CommunityReportProps): CommunityMessageReport {
    const messageId = props.messageId?.trim() ?? "";
    const reporterId = props.reporterId?.trim() ?? "";
    const details = props.details?.trim() || null;

    if (!messageId || !reporterId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (details && details.length > MAX_DETAILS_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const now = props.createdAt ?? new Date();

    return new CommunityMessageReport({
      id: props.id ?? crypto.randomUUID(),
      messageId,
      reporterId,
      reason: props.reason,
      details,
      status: props.status ?? CommunityReportStatus.PENDING,
      reviewedById: props.reviewedById ?? null,
      reviewedAt: props.reviewedAt ?? null,
      resolutionNote: props.resolutionNote ?? null,
      createdAt: now,
      updatedAt: props.updatedAt ?? now,
    });
  }

  static reconstitute(
    props: ReconstituteCommunityReportProps
  ): CommunityMessageReport {
    return new CommunityMessageReport({ ...props });
  }

  public resolve(
    reviewerId: string,
    status: "REVIEWED" | "DISMISSED",
    resolutionNote?: string,
    now: Date = new Date()
  ): void {
    if (this.props.status !== CommunityReportStatus.PENDING) {
      throw new AppError(ErrorCodes.COMMUNITY_REPORT_ALREADY_RESOLVED);
    }

    this.props.status = status;
    this.props.reviewedById = reviewerId;
    this.props.reviewedAt = now;
    this.props.resolutionNote = resolutionNote?.trim() || null;
    this.props.updatedAt = now;
  }

  get id(): string { return this.props.id; }
  get messageId(): string { return this.props.messageId; }
  get reporterId(): string { return this.props.reporterId; }
  get reason(): CommunityReportReason { return this.props.reason; }
  get details(): string | null { return this.props.details; }
  get status(): CommunityReportStatus { return this.props.status; }
  get reviewedById(): string | null { return this.props.reviewedById; }
  get reviewedAt(): Date | null { return this.props.reviewedAt; }
  get resolutionNote(): string | null { return this.props.resolutionNote; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
