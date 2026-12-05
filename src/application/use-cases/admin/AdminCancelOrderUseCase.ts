import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { AdminCancelOrderDTO } from "../../dto/admin/AdminOrderDTOs";
import { OrderResponseDTO } from "../../dto/trading/OrderDTOs";
import { IAdminCancelOrderUseCase } from "../../interface/use-cases/admin/IAdminCancelOrderUseCase";
import { OrderResponseMapper } from "../../mapper/trading/OrderResponseMapper";
import { OrderCancellationService } from "../../services/trading/OrderCancellationService";

/**
 * Cancels any active pending order on behalf of administration,
 * withdrawing it from the matching book and unlocking user margin.
 * 
 * @throws {ORDER_NOT_FOUND} If order does not exist.
 * @throws {ORDER_CANNOT_BE_CANCELLED} If order has already executed or been cancelled.
 */
export class AdminCancelOrderUseCase implements IAdminCancelOrderUseCase {
  constructor(
    private readonly _orderRepo: IOrderRepository,
    private readonly _cancellationService: OrderCancellationService
  ) {}

  async execute(dto: AdminCancelOrderDTO): Promise<OrderResponseDTO> {
    const order = await this._orderRepo.findById(dto.orderId);
    if (!order) {
      throw new AppError(ErrorCodes.ORDER_NOT_FOUND);
    }

    const cancelled = await this._cancellationService.cancelOrder(
      order,
      "Cancelled by administrator"
    );
    return OrderResponseMapper.toDTO(cancelled);
  }
}
