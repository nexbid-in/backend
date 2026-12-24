import {
  AdminDashboardAlerts,
  AdminDashboardConcentratedSymbol,
  AdminDashboardKPIs,
  AdminDashboardRange as DomainAdminDashboardRange,
  AdminDashboardRecentOrder,
  AdminDashboardRecentTopup,
  AdminDashboardSummary,
  AdminDashboardTrendPoint,
} from "../../../domain/repositories/admin/IAdminDashboardQueryRepository";

export type AdminDashboardRange = DomainAdminDashboardRange;

export interface GetAdminDashboardQueryDTO {
  range: AdminDashboardRange;
}

export type AdminDashboardKPIsDTO = AdminDashboardKPIs;
export type AdminDashboardTrendPointDTO = AdminDashboardTrendPoint;
export type AdminDashboardAlertsDTO = AdminDashboardAlerts;
export type AdminDashboardConcentratedSymbolDTO = AdminDashboardConcentratedSymbol;
export type AdminDashboardRecentOrderDTO = AdminDashboardRecentOrder;
export type AdminDashboardRecentTopupDTO = AdminDashboardRecentTopup;
export type AdminDashboardDTO = AdminDashboardSummary;
