export const ApiRoutes = {
  BASE: "/api",

  AUTH: {
    BASE: "/auth",
    REGISTER: "/register",
    VERIFY_EMAIL: "/verify-email",
    RESEND_OTP: "/resend-otp",
    LOGIN: "/login",
    LOGOUT: "/logout",
    FORGOT_PASSWORD: "/forgot-password",
    RESET_PASSWORD: "/reset-password",
    REFRESH: "/refresh",
    ME: "/me",
    GOOGLE: "/google",
  },

  USER: {
    BASE: "/users",
    PROFILE: "/profile",
    UPLOAD_SIGNATURE: "/profile/upload-signature",
    CHANGE_PASSWORD: "/profile/change-password",
  },

  ADMIN: {
    BASE: "/admin",
    DASHBOARD: "/dashboard",
    USERS: "/users",
    UPDATE_USER_STATUS: "/users/:userId/status",
    ORDERS: "/orders",
    ORDER_METRICS: "/orders/metrics",
    ORDER_DETAILS: "/orders/:orderId",
    CANCEL_ORDER: "/orders/:orderId/cancel",
    STOCKS: "/stocks",
    CREATE_STOCK: "/stocks",
    VERIFY_STOCK: "/stocks/verify",
    UPDATE_STOCK_STATUS: "/stocks/:stockId/status",
    UPDATE_STOCK: "/stocks/:stockId",
    DELETE_STOCK: "/stocks/:stockId",
    FUNDS_METRICS: "/funds/metrics",
    FUNDS_PAYMENTS: "/funds/payments",
    RECONCILE_PAYMENT: "/funds/payments/:paymentOrderId/reconcile",
    FUNDS_WALLETS: "/funds/wallets",
    UPDATE_WALLET_STATUS: "/funds/wallets/:userId/status",
    FUNDS_CURRENCY_RATE: "/funds/currency-rate",
    BROADCAST_NOTIFICATION: "/notifications/broadcast",
    TICKETS: "/tickets",
    TICKET_METRICS: "/tickets/metrics",
    TICKET_UPLOAD_SIGNATURE: "/tickets/upload-signature",
    TICKET_DETAILS: "/tickets/:id",
    TICKET_MESSAGES: "/tickets/:id/messages",
    TICKET_STATUS: "/tickets/:id/status",
    COMMUNITY_CHANNELS: "/community/channels",
    COMMUNITY_CHANNEL_ITEM: "/community/channels/:channelId",
    COMMUNITY_MESSAGE_PIN: "/community/messages/:messageId/pin",
    COMMUNITY_MESSAGE_DELETE: "/community/messages/:messageId",
    COMMUNITY_USER_MODERATION: "/community/users/:userId/moderation",
    COMMUNITY_REPORTS: "/community/reports",
    COMMUNITY_REPORT_REVIEW: "/community/reports/:reportId",
  },

  WALLET: {
    BASE: "/wallet",
    OVERVIEW: "/overview",
    STATEMENT: "/statement",
    CREATE_ORDER: "/create-order",
    VERIFY_PAYMENT: "/verify-payment",
    FAIL_PAYMENT: "/fail-payment",
    TOPUP_HISTORY: "/topup-history",
  },

  STOCKS: {
    BASE: "/stocks",
    SEARCH: "/search",
  },

  WATCHLIST: {
    BASE: "/watchlist",
    ROOT: "/",
    ITEM: "/:stockId",
  },

  MARKET: {
    BASE: "/market",
    HISTORY: "/history",
    QUOTE: "/quote",
    OVERVIEW: "/overview/:symbol",
  },

  ORDERS: {
    BASE: "/orders",
    ROOT: "/",
    MARKET_STATUS: "/market-status",
    ITEM: "/:id",
  },

  PORTFOLIO: {
    BASE: "/portfolio",
    POSITIONS: "/positions",
    HOLDINGS: "/holdings",
    PNL: "/pnl",
    TRADEBOOK: "/tradebook",
    SQUARE_OFF: "/positions/:id/square-off",
  },

  DASHBOARD: {
    BASE: "/dashboard",
    OVERVIEW: "/overview",
  },

  JOURNAL: {
    BASE: "/journal",
    CALENDAR: "/calendar",
    DAY: "/day/:date",
    NOTES: "/notes",
    NOTE_ITEM: "/notes/:id",
    TAGS: "/tags",
    TAG_ITEM: "/tags/:id",
  },

  NOTIFICATIONS: {
    BASE: "/notifications",
    ROOT: "/",
    UNREAD_COUNT: "/unread-count",
    MARK_READ: "/:id/read",
    MARK_ALL_READ: "/read-all",
  },

  TICKETS: {
    BASE: "/tickets",
    ROOT: "/",
    UPLOAD_SIGNATURE: "/upload-signature",
    ITEM: "/:id",
    MESSAGES: "/:id/messages",
    CLOSE: "/:id/close",
  },

  COMMUNITY: {
    BASE: "/community",
    UPLOAD_SIGNATURE: "/upload-signature",
    CHANNELS: "/channels",
    CHANNEL_JOIN: "/channels/:channelId/join",
    CHANNEL_LEAVE: "/channels/:channelId/leave",
    CHANNEL_MESSAGES: "/channels/:channelId/messages",
    CHANNEL_READ: "/channels/:channelId/read",
    MESSAGE_ITEM: "/messages/:messageId",
    MESSAGE_REACTIONS: "/messages/:messageId/reactions",
    MESSAGE_REPORT: "/messages/:messageId/report",
  },

  ALERTS: {
    BASE: "/alerts",
    ROOT: "/",
    ITEM: "/:alertId",
  },
} as const;
