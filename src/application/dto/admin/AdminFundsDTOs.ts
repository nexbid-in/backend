import { PaymentStatus } from "../../../domain/entities/PaymentOrder";
import { WalletStatus } from "../../../domain/entities/Wallet";
import {
  AdminFundsMetrics,
  AdminPaymentOrderWithUser,
  AdminWalletWithUser,
} from "../../../domain/repositories/admin/IAdminFundsQueryRepository";

export type AdminFundsMetricsDTO = AdminFundsMetrics;

export type AdminPaymentOrdersQueryDTO = {
  page: number;
  limit: number;
  search?: string;
  status?: PaymentStatus | "ALL";
  startDate?: string;
  endDate?: string;
};

export type AdminPaymentOrderItemDTO = AdminPaymentOrderWithUser;

export type PaginatedAdminPaymentOrdersResponseDTO = {
  payments: AdminPaymentOrderItemDTO[];
  summary: {
    totalRevenue: number;
  };
  pagination: {
    page: number;
    limit: number;
    totalPayments: number;
    totalPages: number;
  };
};

export type ReconcileAdminPaymentOrderDTO = {
  paymentOrderId: string;
};

export type ReconcilePaymentOutcome =
  | "RECONCILED_SUCCESS"
  | "MARKED_FAILED"
  | "STILL_PENDING"
  | "ALREADY_SETTLED";

export type ReconcileAdminPaymentOrderResponseDTO = {
  id: string;
  orderId: string;
  paymentId: string | null;
  status: PaymentStatus;
  outcome: ReconcilePaymentOutcome;
  message: string;
};

export type AdminWalletsQueryDTO = {
  page: number;
  limit: number;
  search?: string;
  status?: WalletStatus | "ALL";
};

export type AdminWalletItemDTO = AdminWalletWithUser;

export type PaginatedAdminWalletsResponseDTO = {
  wallets: AdminWalletItemDTO[];
  pagination: {
    page: number;
    limit: number;
    totalWallets: number;
    totalPages: number;
  };
};

export type UpdateAdminWalletStatusDTO = {
  userId: string;
  status: "ACTIVE" | "FROZEN";
};

export type UpdateAdminWalletStatusResponseDTO = {
  id: string;
  userId: string;
  status: WalletStatus;
  updatedAt: Date;
};
