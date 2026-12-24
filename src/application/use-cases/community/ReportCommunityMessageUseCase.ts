import { CommunityMessageReport } from "../../../domain/entities/community/CommunityReport";
import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { ReportCommunityMessageRequestDTO } from "../../dto/community/CommunityDTOs";
import { IRateLimiter } from "../../interface/services/IRateLimiter";
import { IReportCommunityMessageUseCase } from "../../interface/use-cases/community/IReportCommunityMessageUseCase";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

const REPORT_RATE_LIMIT = 10;
const REPORT_RATE_WINDOW_SECONDS = 3600;

/**
 * Allows community members to flag abusive, spam, or pump-and-dump messages for moderation.
 */
export class ReportCommunityMessageUseCase
  implements IReportCommunityMessageUseCase
{
  constructor(
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _moderationRepo: ICommunityModerationRepository,
    private readonly _rateLimiter: IRateLimiter,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    reporterId: string,
    messageId: string,
    payload: ReportCommunityMessageRequestDTO
  ): Promise<{ reportId: string; status: string }> {
    await this._coordinator.assertCanAccessCommunity(reporterId);

    const allowed = await this._rateLimiter.incrementAndCheck(
      `community_report:user:${reporterId}`,
      REPORT_RATE_LIMIT,
      REPORT_RATE_WINDOW_SECONDS
    );
    if (!allowed) {
      throw new AppError(ErrorCodes.COMMUNITY_RATE_LIMIT_EXCEEDED);
    }

    const message = await this._messageRepo.findById(messageId);
    if (!message) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_NOT_FOUND);
    }
    if (message.isDeleted) {
      throw new AppError(ErrorCodes.COMMUNITY_MESSAGE_ALREADY_DELETED);
    }

    const alreadyReported = await this._moderationRepo.hasUserReportedMessage(
      message.id,
      reporterId
    );
    if (alreadyReported) {
      throw new AppError(ErrorCodes.COMMUNITY_REPORT_ALREADY_EXISTS);
    }

    const report = CommunityMessageReport.create({
      messageId: message.id,
      reporterId,
      reason: payload.reason,
      details: payload.details ?? null,
    });

    const saved = await this._moderationRepo.createReport(report);

    return {
      reportId: saved.id,
      status: saved.status,
    };
  }
}
