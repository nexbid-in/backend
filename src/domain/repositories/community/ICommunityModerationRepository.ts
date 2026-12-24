import { CommunityUserModeration } from "../../entities/community/CommunityModeration";
import {
  CommunityMessageReport,
  CommunityReportReason,
  CommunityReportStatus,
} from "../../entities/community/CommunityReport";

export interface CommunityReportView {
  report: CommunityMessageReport;
  reporter: {
    id: string;
    firstName: string;
    lastName: string;
  };
  reportedUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
    communityModeration: CommunityUserModeration | null;
  };
  message: {
    id: string;
    channelId: string;
    channelName: string;
    senderId: string;
    senderName: string;
    body: string;
    attachmentUrls: string[];
    isDeleted: boolean;
    createdAt: Date;
  };
}

export interface CommunityReportFilterOptions {
  page: number;
  limit: number;
  status?: CommunityReportStatus;
  reason?: CommunityReportReason;
}

export interface PaginatedCommunityReports {
  items: CommunityReportView[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Persistence contract for user community moderation states and abuse reports.
 */
export interface ICommunityModerationRepository {
  findUserModeration(userId: string): Promise<CommunityUserModeration | null>;

  findUserModerationsByUserIds(
    userIds: string[]
  ): Promise<CommunityUserModeration[]>;

  saveUserModeration(
    moderation: CommunityUserModeration
  ): Promise<CommunityUserModeration>;

  createReport(report: CommunityMessageReport): Promise<CommunityMessageReport>;

  findReportById(id: string): Promise<CommunityMessageReport | null>;

  findReportViewById(id: string): Promise<CommunityReportView | null>;

  hasUserReportedMessage(
    messageId: string,
    reporterId: string
  ): Promise<boolean>;

  findReports(
    options: CommunityReportFilterOptions
  ): Promise<PaginatedCommunityReports>;

  updateReport(
    report: CommunityMessageReport
  ): Promise<CommunityMessageReport>;
}
