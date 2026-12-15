import { ISupportTicketRepository } from "../../../domain/repositories/support/ISupportTicketRepository";
import { AdminSupportMetricsResponseDTO } from "../../dto/support/SupportTicketDTOs";
import { IGetAdminSupportMetricsUseCase } from "../../interface/use-cases/support/IGetAdminSupportMetricsUseCase";

/**
 * Retrieves queue status counts and awaiting-admin metrics for the Admin Support console.
 */
export class GetAdminSupportMetricsUseCase implements IGetAdminSupportMetricsUseCase {
  constructor(private readonly _ticketRepo: ISupportTicketRepository) {}

  async execute(): Promise<AdminSupportMetricsResponseDTO> {
    return await this._ticketRepo.getAdminMetrics();
  }
}
