import {
  VerifyStockSymbolDTO,
  VerifyStockSymbolResponseDTO,
} from "../../dto/admin/AdminStockDTOs";
import { IVerifyStockSymbolUseCase } from "../../interface/use-cases/admin/IVerifyStockSymbolUseCase";
import { StockFeedVerificationService } from "../../services/admin/StockFeedVerificationService";

/**
 * Verifies instrument ticker validity and live market availability against the exchange feed.
 */
export class VerifyStockSymbolUseCase implements IVerifyStockSymbolUseCase {
  constructor(
    private readonly _feedVerificationService: StockFeedVerificationService
  ) {}

  async execute(
    dto: VerifyStockSymbolDTO
  ): Promise<VerifyStockSymbolResponseDTO> {
    return this._feedVerificationService.verifyTicker(
      dto.symbol,
      dto.feedSymbol
    );
  }
}
