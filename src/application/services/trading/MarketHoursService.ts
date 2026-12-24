export interface MarketStatusInfo {
  isOpen: boolean;
  isMisAllowed: boolean;
  isAmoAllowed: boolean;
  session: "REGULAR" | "PRE_MARKET" | "POST_MARKET" | "CLOSED";
  currentIstTime: string;
  enforceMarketHours: boolean;
}

/**
 * Evaluates Indian exchange (NSE/BSE) trading sessions in Indian Standard Time (UTC+05:30).
 * Enforces regular market hours (09:15 - 15:30 IST), intraday MIS order cutoff (15:20 IST),
 * and After Market Order (AMO) submission windows.
 */
export class MarketHoursService {
  public static getIstDateComponents(date: Date = new Date()): {
    dayOfWeek: number;
    hour: number;
    minute: number;
    minuteOfDay: number;
    formattedTime: string;
  } {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(date.getTime() + istOffsetMs);

    const dayOfWeek = istDate.getUTCDay();
    const hour = istDate.getUTCHours();
    const minute = istDate.getUTCMinutes();
    const minuteOfDay = hour * 60 + minute;
    const formattedTime = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")} IST`;

    return { dayOfWeek, hour, minute, minuteOfDay, formattedTime };
  }

  // NSE regular trading session: 09:15 to 15:30 IST on weekdays (Monday - Friday).
  public static isMarketOpen(date: Date = new Date()): boolean {
    const { dayOfWeek, minuteOfDay } = this.getIstDateComponents(date);
    if (dayOfWeek < 1 || dayOfWeek > 5) return false;
    return minuteOfDay >= 555 && minuteOfDay <= 930;
  }

  // New intraday (MIS) orders are blocked after 15:20 IST to prepare for auto-square-off.
  public static isMisAllowed(date: Date = new Date()): boolean {
    const { dayOfWeek, minuteOfDay } = this.getIstDateComponents(date);
    if (dayOfWeek < 1 || dayOfWeek > 5) return false;
    return minuteOfDay >= 555 && minuteOfDay <= 920;
  }

  // AMOs are permitted strictly outside regular market operating hours.
  public static isAmoAllowed(date: Date = new Date()): boolean {
    return !this.isMarketOpen(date);
  }

  public static getStartOfTodayIst(): Date {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const nowIst = new Date(Date.now() + istOffsetMs);
    nowIst.setUTCHours(0, 0, 0, 0);
    return new Date(nowIst.getTime() - istOffsetMs);
  }

  public static toIstDateKey(date: Date = new Date()): string {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(date.getTime() + istOffsetMs);
    return istDate.toISOString().split("T")[0];
  }

  public static getIstDayBounds(dateKey: string): { start: Date; end: Date } {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const [year, month, day] = dateKey.split("-").map(Number);
    const utcMidnight = Date.UTC(year, month - 1, day, 0, 0, 0, 0);
    const start = new Date(utcMidnight - istOffsetMs);
    const end = new Date(start.getTime() + 24 * 60 * 60 * 1000 - 1);
    return { start, end };
  }

  public static getDefaultIstMonthRange(referenceDate: Date = new Date()): {
    fromDate: string;
    toDate: string;
  } {
    const istOffsetMs = 5.5 * 60 * 60 * 1000;
    const istDate = new Date(referenceDate.getTime() + istOffsetMs);
    const year = istDate.getUTCFullYear();
    const month = istDate.getUTCMonth();
    const firstDay = new Date(Date.UTC(year, month, 1));
    const lastDay = new Date(Date.UTC(year, month + 1, 0));
    return {
      fromDate: firstDay.toISOString().split("T")[0],
      toDate: lastDay.toISOString().split("T")[0],
    };
  }

  public static getMarketStatus(
    enforceMarketHours: boolean,
    date: Date = new Date()
  ): MarketStatusInfo {
    const { dayOfWeek, minuteOfDay, formattedTime } = this.getIstDateComponents(date);
    const isWeekday = dayOfWeek >= 1 && dayOfWeek <= 5;
    const isOpen = isWeekday && minuteOfDay >= 555 && minuteOfDay <= 930;
    const isMisAllowed = isWeekday && minuteOfDay >= 555 && minuteOfDay <= 920;

    let session: "REGULAR" | "PRE_MARKET" | "POST_MARKET" | "CLOSED" = "CLOSED";
    if (isWeekday) {
      if (minuteOfDay >= 540 && minuteOfDay < 555) {
        session = "PRE_MARKET";
      } else if (minuteOfDay >= 555 && minuteOfDay <= 930) {
        session = "REGULAR";
      } else if (minuteOfDay > 930 && minuteOfDay <= 960) {
        session = "POST_MARKET";
      }
    }

    return {
      isOpen,
      isMisAllowed,
      isAmoAllowed: !isOpen,
      session,
      currentIstTime: formattedTime,
      enforceMarketHours,
    };
  }
}

