import {
  CommunityModerationAction,
  CommunityUserModeration,
} from "../../../domain/entities/community/CommunityModeration";
import { ICommunityMessageRepository } from "../../../domain/repositories/community/ICommunityMessageRepository";
import { ICommunityModerationRepository } from "../../../domain/repositories/community/ICommunityModerationRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CommunityReportItemDTO,
  ReviewCommunityReportRequestDTO,
} from "../../dto/community/CommunityDTOs";
import { IReviewCommunityReportUseCase } from "../../interface/use-cases/community/IReviewCommunityReportUseCase";
import { CommunityDTOMapper } from "../../mapper/community/CommunityDTOMapper";
import { CommunityCoordinator } from "../../services/community/CommunityCoordinator";

/**
 * Resolves or dismisses a community report and optionally deletes the flagged message
 * or mutes its author in a single coordinated administrative workflow.
 */
export class ReviewCommunityReportUseCase
  implements IReviewCommunityReportUseCase
{
  constructor(
    private readonly _moderationRepo: ICommunityModerationRepository,
    private readonly _messageRepo: ICommunityMessageRepository,
    private readonly _coordinator: CommunityCoordinator
  ) {}

  async execute(
    adminId: string,
    reportId: string,
    payload: ReviewCommunityReportRequestDTO
  ): Promise<CommunityReportItemDTO> {
    const report = await this._moderationRepo.findReportById(reportId);
    if (!report) {
      throw new AppError(ErrorCodes.COMMUNITY_REPORT_NOT_FOUND);
    }

    report.resolve(adminId, payload.status, payload.resolutionNote);
    await this._moderationRepo.updateReport(report);

    const message = await this._messageRepo.findById(report.messageId);
    if (message && payload.status === "REVIEWED") {
      if (payload.deleteMessage && !message.isDeleted) {
        message.softDelete(adminId, "ADMIN");
        await this._messageRepo.update(message, adminId);
        this._coordinator.emitMessageDeleted(message.channelId, message.id);
      }

      if (payload.muteSenderMinutes && payload.muteSenderMinutes > 0) {
        const existing = await this._moderationRepo.findUserModeration(
          message.senderId
        );
        const moderation =
          existing ?? CommunityUserModeration.createDefault(message.senderId);
        moderation.applyAction(CommunityModerationAction.MUTE, adminId, {
          muteDurationMinutes: payload.muteSenderMinutes,
          reason: payload.resolutionNote ?? "Muted following community report review",
        });
        const savedModeration =
          await this._moderationRepo.saveUserModeration(moderation);
        this._coordinator.emitModerationUpdated(
          message.senderId,
          savedModeration
        );
      }
    }

    const matched = await this._moderationRepo.findReportViewById(report.id);
    if (!matched) {
      throw new AppError(ErrorCodes.COMMUNITY_REPORT_NOT_FOUND);
    }

    return CommunityDTOMapper.toReportDTO(matched);
  }
}
