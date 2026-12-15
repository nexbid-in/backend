import { TicketMessage } from "../../../domain/entities/support/TicketMessage";
import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { ILogger } from "../../interface/services/ILogger";
import {
  AutoCloseTicketsResultDTO,
  IAutoCloseResolvedTicketsUseCase,
} from "../../interface/use-cases/support/IAutoCloseResolvedTicketsUseCase";
import { SupportTicketCoordinator } from "../../services/support/SupportTicketCoordinator";

const DEFAULT_INACTIVITY_DAYS = 3;
const AUTO_CLOSE_BATCH_LIMIT = 100;

/**
 * Automatically closes resolved support tickets whose user inactivity exceeds
 * the configured threshold, recording a system timeline entry and notifying users.
 */
export class AutoCloseResolvedTicketsUseCase
  implements IAutoCloseResolvedTicketsUseCase
{
  constructor(
    private readonly _ticketRepo: ISupportTicketRepository,
    private readonly _coordinator: SupportTicketCoordinator,
    private readonly _logger: ILogger
  ) {}

  async execute(
    inactivityDays: number = DEFAULT_INACTIVITY_DAYS
  ): Promise<AutoCloseTicketsResultDTO> {
    const cutoffDate = new Date(
      Date.now() - inactivityDays * 24 * 60 * 60 * 1000
    );

    const candidates = await this._ticketRepo.findResolvedTicketsOlderThan(
      cutoffDate,
      AUTO_CLOSE_BATCH_LIMIT
    );

    let closedCount = 0;

    for (const candidate of candidates) {
      try {
        const current = await this._ticketRepo.findById(candidate.id);
        if (!current) {
          continue;
        }

        const now = new Date();
        const transitioned = current.autoClose(now);
        if (!transitioned) {
          continue;
        }

        const systemMessage = TicketMessage.createSystemEvent(
          current.id,
          `Ticket automatically closed after ${inactivityDays} days of inactivity following resolution.`,
          now
        );

        const updated = await this._ticketRepo.updateTicketWithSystemMessage(
          current,
          systemMessage
        );

        this._coordinator.emitRealtime(updated, "STATUS_UPDATED", {
          notifyUser: true,
          notifyAdmins: true,
        });

        await this._coordinator.notifyUserOnAutoClose(updated, inactivityDays);
        closedCount += 1;
      } catch (error) {
        this._logger.error(
          { error, ticketId: candidate.id, ticketNumber: candidate.ticketNumber },
          "Failed to auto-close resolved support ticket"
        );
      }
    }

    return {
      scannedCount: candidates.length,
      closedCount,
    };
  }
}
