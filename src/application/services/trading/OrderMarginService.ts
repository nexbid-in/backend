import { IPositionRepository } from "../../../domain/repositories/trading/IPositionRepository";
import { IWalletRepository } from "../../../domain/repositories/wallet/IWalletRepository";
import { PlaceOrderRequestDTO } from "../../dto/trading/OrderDTOs";
import { OrderSide, OrderType, ProductType } from "../../../domain/entities/trading/Order";
import { PositionSide } from "../../../domain/entities/trading/Position";
import { MarginCalculatorService } from "./MarginCalculatorService";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

/**
 * Validates wallet margin collateral availability and blocks collateral before order placement.
 */
export class OrderMarginService {
  constructor(
    private readonly _positionRepo: IPositionRepository,
    private readonly _walletRepo: IWalletRepository,
    private readonly _marginCalculator: MarginCalculatorService = new MarginCalculatorService()
  ) {}

  async validateAndHoldMargin(
    dto: PlaceOrderRequestDTO,
    cleanSymbol: string,
    referencePrice: number
  ): Promise<number> {
    const existingPosition = await this._positionRepo.findByUserAndSymbol(
      dto.userId,
      cleanSymbol,
      dto.productType
    );

    const isCoveringPosition =
      existingPosition &&
      existingPosition.isOpen() &&
      ((existingPosition.side === PositionSide.LONG && dto.side === OrderSide.SELL) ||
        (existingPosition.side === PositionSide.SHORT && dto.side === OrderSide.BUY));

    let requiredMargin = 0;
    if (!isCoveringPosition) {
      requiredMargin = this._marginCalculator.calculateRequiredMargin(
        dto.productType,
        dto.quantity,
        referencePrice
      );
    }

    const wallet = await this._walletRepo.findOrCreateByUserId(dto.userId);
    if (!wallet.isActive()) {
      throw new AppError(ErrorCodes.WALLET_FROZEN);
    }

    if (requiredMargin > 0) {
      if (wallet.availableMargin.isLessThan(requiredMargin)) {
        throw new AppError(ErrorCodes.INSUFFICIENT_FUNDS);
      }

      if (dto.productType === ProductType.MIS || dto.orderType === OrderType.LIMIT) {
        wallet.blockMargin(requiredMargin);
        await this._walletRepo.update(wallet);
      }
    }

    return requiredMargin;
  }

  async releaseMargin(userId: string, amount: number): Promise<void> {
    if (amount <= 0) {
      return;
    }
    const wallet = await this._walletRepo.findByUserId(userId);
    if (!wallet) {
      return;
    }
    wallet.releaseMargin(amount);
    await this._walletRepo.update(wallet);
  }
}
