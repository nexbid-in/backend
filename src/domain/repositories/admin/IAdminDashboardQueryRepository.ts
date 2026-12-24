export type AdminDashboardRange = "7d" | "30d" | "12m";

export interface AdminDashboardKPIs {
  totalUsers: number;
  newUsersThisWeek: number;
  dauCount: number;
  dauPercentage: number;
  blockedUsersCount: number;
  totalRealRevenue: number;
  todayRealRevenue: number;
  successfulTopupsCount: number;
  paymentSuccessRate: number;
  totalTradesCount: number;
  todayTradesCount: number;
  totalTurnover: number;
  orderFillRate: number;
  totalLockedMargin: number;
  openPositionsCount: number;
  misOpenPositionsCount: number;
  cncOpenPositionsCount: number;
}

export interface AdminDashboardTrendPoint {
  dateKey: string;
  label: string;
  tradesCount: number;
  turnover: number;
  realRevenue: number;
}

export interface AdminDashboardAlerts {
  pendingPaymentsCount: number;
  pendingPaymentsAmount: number;
  restrictedWalletsCount: number;
  frozenWalletsCount: number;
  suspendedWalletsCount: number;
  pendingAmoOrdersCount: number;
  haltedStocksCount: number;
}

export interface AdminDashboardConcentratedSymbol {
  symbol: string;
  companyName: string;
  misPositionsCount: number;
  cncHoldingsCount: number;
  totalQuantity: number;
  blockedMargin: number;
}

export interface AdminDashboardRecentOrder {
  id: string;
  symbol: string;
  side: string;
  productType: string;
  orderType: string;
  quantity: number;
  price: number;
  status: string;
  createdAt: Date;
  userId: string;
  userName: string;
}

export interface AdminDashboardRecentTopup {
  id: string;
  realAmount: number;
  virtualAmount: number;
  status: string;
  createdAt: Date;
  userId: string;
  userName: string;
}

export interface AdminDashboardSummary {
  range: AdminDashboardRange;
  kpis: AdminDashboardKPIs;
  trends: AdminDashboardTrendPoint[];
  alerts: AdminDashboardAlerts;
  topConcentratedSymbols: AdminDashboardConcentratedSymbol[];
  recentOrders: AdminDashboardRecentOrder[];
  recentTopups: AdminDashboardRecentTopup[];
}

/**
 * Read-only query repository for aggregated Administrative Executive Control Center metrics.
 */
export interface IAdminDashboardQueryRepository {
  getDashboardSummary(range: AdminDashboardRange): Promise<AdminDashboardSummary>;
}
