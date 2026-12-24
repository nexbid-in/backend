import {
  ReconcileAdminPaymentOrderDTO,
  ReconcileAdminPaymentOrderResponseDTO,
} from "../../../dto/admin/AdminFundsDTOs";

export interface IReconcileAdminPaymentOrderUseCase {
  execute(
    dto: ReconcileAdminPaymentOrderDTO
  ): Promise<ReconcileAdminPaymentOrderResponseDTO>;
}
