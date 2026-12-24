import {
  NotificationSeverity,
  NotificationType,
} from "../../../domain/entities/notification/Notification";
import { IOrderRepository } from "../../../domain/repositories/trading/IOrderRepository";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { AdminCancelOrderDTO } from "../../dto/admin/AdminOrderDTOs";
import { OrderResponseDTO } from "../../dto/trading/OrderDTOs";
import { INotificationService } from "../../interface/services/INotificationService";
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
    private readonly _cancellationService: OrderCancellationService,
    private readonly _notificationService?: INotificationService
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

    await this._notificationService?.notifyUser({
      userId: cancelled.userId,
      type: NotificationType.ORDER_CANCELLED,
      severity: NotificationSeverity.WARNING,
      title: `Order Cancelled by Admin: ${cancelled.symbol}`,
      message: `Your pending ${cancelled.side} order for ${cancelled.quantity} shares of ${cancelled.symbol} was cancelled by an administrator. Any blocked margin has been released.`,
      metadata: {
        orderId: cancelled.id,
        symbol: cancelled.symbol,
        side: cancelled.side,
        quantity: cancelled.quantity,
      },
      dedupKey: `admin_cancel:${cancelled.id}`,
    });

    return OrderResponseMapper.toDTO(cancelled);
  }
}
