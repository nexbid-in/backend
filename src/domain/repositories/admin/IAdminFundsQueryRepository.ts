import { PaymentStatus } from "../../entities/PaymentOrder";
import { WalletStatus } from "../../entities/Wallet";

export interface AdminFundsMetrics {
  totalRealRevenue: number;
  todayRealRevenue: number;
  totalVirtualIssued: number;
  totalBonusGiven: number;
  bonusTransactionsCount: number;
  totalActiveWalletBalance: number;
  totalLockedMargin: number;
  successfulTopupsCount: number;
  pendingTopupsCount: number;
  pendingRealAmount: number;
  failedTopupsCount: number;
  successRatePercentage: number;
}

export interface AdminPaymentOrderFilterOptions {
  page: number;
  limit: number;
  search?: string;
  status?: PaymentStatus | "ALL";
  startDate?: Date;
  endDate?: Date;
}

export interface AdminFundsUserSummary {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImage: string | null;
}

export interface AdminPaymentOrderWithUser {
  id: string;
  userId: string;
  orderId: string;
  paymentId: string | null;
  realAmount: number;
  virtualAmount: number;
  status: PaymentStatus;
  auditRemark: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: AdminFundsUserSummary;
}

export interface PaginatedAdminPaymentOrdersResult {
  data: AdminPaymentOrderWithUser[];
  total: number;
  totalRevenue: number;
}

export interface AdminWalletFilterOptions {
  page: number;
  limit: number;
  search?: string;
  status?: WalletStatus | "ALL";
}

export interface AdminWalletWithUser {
  id: string;
  userId: string;
  balance: number;
  usedMargin: number;
  availableMargin: number;
  totalVirtualBought: number;
  totalRealSpent: number;
  status: WalletStatus;
  createdAt: Date;
  updatedAt: Date;
  user: AdminFundsUserSummary;
}

export interface PaginatedAdminWalletsResult {
  data: AdminWalletWithUser[];
  total: number;
}

/**
 * Read-optimized query repository contract for administrative revenue,
 * top-up payment ledger, and platform wallet oversight.
 */
export interface IAdminFundsQueryRepository {
  getMetrics(): Promise<AdminFundsMetrics>;
  findPaymentOrders(
    options: AdminPaymentOrderFilterOptions
  ): Promise<PaginatedAdminPaymentOrdersResult>;
  findWallets(
    options: AdminWalletFilterOptions
  ): Promise<PaginatedAdminWalletsResult>;
}
