import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import {
  CancelOrderRequestDTO,
  OrderResponseDTO,
} from "../../dto/trading/OrderDTOs";
import { ICancelOrderUseCase } from "../../interface/use-cases/trading/ICancelOrderUseCase";
import { OrderResponseMapper } from "../../mapper/trading/OrderResponseMapper";
import { OrderCancellationService } from "../../services/trading/OrderCancellationService";

/**
 * Cancels a pending order, removes it from the order matching book,
 * and releases blocked wallet margin collateral back to available balance.
 * 
 * @throws {ORDER_NOT_FOUND} If order does not exist or belongs to another user.
 * @throws {ORDER_CANNOT_BE_CANCELLED} If the order has already been executed, rejected, or cancelled.
 */
export class CancelOrderUseCase implements ICancelOrderUseCase {
  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _cancellationService: OrderCancellationService
  ) {}

  async execute(dto: CancelOrderRequestDTO): Promise<OrderResponseDTO> {
    const order = await this._orderRepo.findById(dto.orderId);
    if (!order || order.userId !== dto.userId) {
      throw new AppError(ErrorCodes.ORDER_NOT_FOUND);
    }

    const cancelled = await this._cancellationService.cancelOrder(order);
    return OrderResponseMapper.toDTO(cancelled);
  }
}
