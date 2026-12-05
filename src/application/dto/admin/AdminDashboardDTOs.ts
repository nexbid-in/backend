export type AdminDashboardRange = "7d" | "30d" | "12m";

export interface GetAdminDashboardQueryDTO {
  range: AdminDashboardRange;
}

export interface AdminDashboardKPIsDTO {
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

export interface AdminDashboardTrendPointDTO {
  dateKey: string;
  label: string;
  tradesCount: number;
  turnover: number;
  realRevenue: number;
}

export interface AdminDashboardAlertsDTO {
  pendingPaymentsCount: number;
  pendingPaymentsAmount: number;
  restrictedWalletsCount: number;
  frozenWalletsCount: number;
  suspendedWalletsCount: number;
  pendingAmoOrdersCount: number;
  haltedStocksCount: number;
}

export interface AdminDashboardConcentratedSymbolDTO {
  symbol: string;
  companyName: string;
  misPositionsCount: number;
  cncHoldingsCount: number;
  totalQuantity: number;
  blockedMargin: number;
}

export interface AdminDashboardRecentOrderDTO {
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

export interface AdminDashboardRecentTopupDTO {
  id: string;
  realAmount: number;
  virtualAmount: number;
  status: string;
  createdAt: Date;
  userId: string;
  userName: string;
}

export interface AdminDashboardDTO {
  range: AdminDashboardRange;
  kpis: AdminDashboardKPIsDTO;
  trends: AdminDashboardTrendPointDTO[];
  alerts: AdminDashboardAlertsDTO;
  topConcentratedSymbols: AdminDashboardConcentratedSymbolDTO[];
  recentOrders: AdminDashboardRecentOrderDTO[];
  recentTopups: AdminDashboardRecentTopupDTO[];
}
