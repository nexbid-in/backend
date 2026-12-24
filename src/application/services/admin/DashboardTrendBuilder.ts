import {
  AdminDashboardRange,
  AdminDashboardTrendPointDTO,
} from "../../dto/admin/AdminDashboardDTOs";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export interface TradeTrendRow {
  executedAt: Date;
  tradeValue: number;
}

export interface PaymentTrendRow {
  createdAt: Date;
  realAmount: number;
}

/**
 * Pure helper responsible for generating IST-aligned time-series buckets
 * and aggregating trade volume & real revenue trends into zero-filled points.
 */
export class DashboardTrendBuilder {
  public static getRangeStartDate(range: AdminDashboardRange): Date {
    const nowIst = new Date(Date.now() + IST_OFFSET_MS);

    if (range === "7d") {
      nowIst.setUTCHours(0, 0, 0, 0);
      nowIst.setUTCDate(nowIst.getUTCDate() - 6);
      return new Date(nowIst.getTime() - IST_OFFSET_MS);
    }

    if (range === "30d") {
      nowIst.setUTCHours(0, 0, 0, 0);
      nowIst.setUTCDate(nowIst.getUTCDate() - 29);
      return new Date(nowIst.getTime() - IST_OFFSET_MS);
    }

    // "12m": Start of the month 11 months ago in IST
    nowIst.setUTCDate(1);
    nowIst.setUTCHours(0, 0, 0, 0);
    nowIst.setUTCMonth(nowIst.getUTCMonth() - 11);
    return new Date(nowIst.getTime() - IST_OFFSET_MS);
  }

  public static buildTrends(
    range: AdminDashboardRange,
    trades: TradeTrendRow[],
    payments: PaymentTrendRow[]
  ): AdminDashboardTrendPointDTO[] {
    const buckets = this.createEmptyBuckets(range);
    const bucketMap = new Map<string, AdminDashboardTrendPointDTO>(
      buckets.map((bucket) => [bucket.dateKey, bucket])
    );

    for (const trade of trades) {
      const key = this.toBucketKey(trade.executedAt, range);
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.tradesCount += 1;
        bucket.turnover = +(bucket.turnover + trade.tradeValue).toFixed(2);
      }
    }

    for (const payment of payments) {
      const key = this.toBucketKey(payment.createdAt, range);
      const bucket = bucketMap.get(key);
      if (bucket) {
        bucket.realRevenue = +(bucket.realRevenue + payment.realAmount).toFixed(2);
      }
    }

    return buckets;
  }

  private static createEmptyBuckets(
    range: AdminDashboardRange
  ): AdminDashboardTrendPointDTO[] {
    const nowIst = new Date(Date.now() + IST_OFFSET_MS);
    const buckets: AdminDashboardTrendPointDTO[] = [];

    if (range === "12m") {
      const cursor = new Date(
        Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth() - 11, 1)
      );

      for (let i = 0; i < 12; i++) {
        const year = cursor.getUTCFullYear();
        const month = cursor.getUTCMonth();
        const dateKey = `${year}-${String(month + 1).padStart(2, "0")}`;
        buckets.push({
          dateKey,
          label: MONTH_NAMES[month],
          tradesCount: 0,
          turnover: 0,
          realRevenue: 0,
        });
        cursor.setUTCMonth(cursor.getUTCMonth() + 1);
      }

      return buckets;
    }

    const totalDays = range === "7d" ? 7 : 30;
    const cursor = new Date(
      Date.UTC(
        nowIst.getUTCFullYear(),
        nowIst.getUTCMonth(),
        nowIst.getUTCDate() - (totalDays - 1)
      )
    );

    for (let i = 0; i < totalDays; i++) {
      const year = cursor.getUTCFullYear();
      const month = cursor.getUTCMonth();
      const day = cursor.getUTCDate();
      const dateKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      const label = `${String(day).padStart(2, "0")} ${MONTH_NAMES[month]}`;
      buckets.push({
        dateKey,
        label,
        tradesCount: 0,
        turnover: 0,
        realRevenue: 0,
      });
      cursor.setUTCDate(cursor.getUTCDate() + 1);
    }

    return buckets;
  }

  private static toBucketKey(date: Date, range: AdminDashboardRange): string {
    const istDate = new Date(date.getTime() + IST_OFFSET_MS);
    const year = istDate.getUTCFullYear();
    const month = String(istDate.getUTCMonth() + 1).padStart(2, "0");

    if (range === "12m") {
      return `${year}-${month}`;
    }

    const day = String(istDate.getUTCDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }
}
