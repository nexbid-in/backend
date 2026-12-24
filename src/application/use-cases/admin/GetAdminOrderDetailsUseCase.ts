import { IAdminOrderQueryRepository } from "../../../domain/repositories/admin/IAdminOrderQueryRepository";
import { AdminOrderDetailsDTO } from "../../dto/admin/AdminOrderDTOs";
import { IGetAdminOrderDetailsUseCase } from "../../interface/use-cases/admin/IGetAdminOrderDetailsUseCase";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export class GetAdminOrderDetailsUseCase implements IGetAdminOrderDetailsUseCase {
  constructor(private readonly _orderQueryRepo: IAdminOrderQueryRepository) {}

  async execute(orderId: string): Promise<AdminOrderDetailsDTO> {
    const details = await this._orderQueryRepo.findDetailsById(orderId);
    if (!details) {
      throw new AppError(ErrorCodes.ORDER_NOT_FOUND);
    }
    return details;
  }
}
