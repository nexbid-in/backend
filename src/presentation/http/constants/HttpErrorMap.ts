import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { HttpStatus } from "./HttpStatus";
import { ErrorMessages } from "./ErrorMessages";

/**
 * Translation dictionary mapping internal domain `ErrorCodes` to HTTP response statuses and user-friendly error messages.
 */
export const HttpErrorMap: Record<
  ErrorCodes,
  { status: HttpStatus; message: string }
> = {
  [ErrorCodes.INVALID_EMAIL]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_EMAIL,
  },

  [ErrorCodes.EMAIL_ALREADY_EXISTS]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.EMAIL_ALREADY_EXISTS,
  },

  [ErrorCodes.OTP_INVALID]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.OTP_INVALID,
  },

  [ErrorCodes.OTP_EXPIRED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.OTP_EXPIRED,
  },

  [ErrorCodes.FAILED_TO_SEND_OTP]: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    message: ErrorMessages.FAILED_TO_SEND_OTP,
  },

  [ErrorCodes.VALIDATION_FAILED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.VALIDATION_FAILED,
  },

  [ErrorCodes.INVALID_JSON]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_JSON,
  },

  [ErrorCodes.UNAUTHORIZED]: {
    status: HttpStatus.UNAUTHORIZED,
    message: ErrorMessages.UNAUTHORIZED,
  },

  [ErrorCodes.FORBIDDEN]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.FORBIDDEN,
  },

  [ErrorCodes.NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.NOT_FOUND,
  },

  [ErrorCodes.OTP_TOO_MANY_ATTEMPTS]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    message: ErrorMessages.OTP_TOO_MANY_ATTEMPTS
  },

  [ErrorCodes.USER_ID_GENERATION_FAILED]: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    message: ErrorMessages.USER_ID_GENERATION_FAILED,
  },

  [ErrorCodes.INTERNAL_SERVER_ERROR]: {
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    message: ErrorMessages.INTERNAL_SERVER_ERROR,
  },

  [ErrorCodes.OTP_RATE_LIMIT_EXCEEDED]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    message: ErrorMessages.OTP_RATE_LIMIT_EXCEEDED,
  },

  [ErrorCodes.LOGIN_RATE_LIMIT_EXCEEDED]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    message: ErrorMessages.LOGIN_RATE_LIMIT_EXCEEDED,
  },

  [ErrorCodes.INVALID_CREDENTIALS]: {
    status: HttpStatus.UNAUTHORIZED,
    message: ErrorMessages.INVALID_CREDENTIALS,
  },

  [ErrorCodes.ACCOUNT_BLOCKED]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.ACCOUNT_BLOCKED,
  },

  [ErrorCodes.PASSWORD_NOT_SET]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.PASSWORD_NOT_SET,
  },

  [ErrorCodes.INVALID_CURRENT_PASSWORD]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_CURRENT_PASSWORD,
  },

  [ErrorCodes.NEW_PASSWORD_SAME_AS_CURRENT]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.NEW_PASSWORD_SAME_AS_CURRENT,
  },

  [ErrorCodes.WALLET_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.WALLET_NOT_FOUND,
  },

  [ErrorCodes.WALLET_FROZEN]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.WALLET_FROZEN,
  },

  [ErrorCodes.INSUFFICIENT_FUNDS]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INSUFFICIENT_FUNDS,
  },

  [ErrorCodes.INVALID_AMOUNT]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_AMOUNT,
  },

  [ErrorCodes.PAYMENT_VERIFICATION_FAILED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.PAYMENT_VERIFICATION_FAILED,
  },

  [ErrorCodes.PAYMENT_ORDER_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.PAYMENT_ORDER_NOT_FOUND,
  },

  [ErrorCodes.ORDER_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.ORDER_NOT_FOUND,
  },

  [ErrorCodes.STOCK_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.STOCK_NOT_FOUND,
  },

  [ErrorCodes.STOCK_ALREADY_IN_WATCHLIST]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.STOCK_ALREADY_IN_WATCHLIST,
  },

  [ErrorCodes.WATCHLIST_ITEM_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.WATCHLIST_ITEM_NOT_FOUND,
  },
  
  [ErrorCodes.WATCHLIST_LIMIT_EXCEEDED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.WATCHLIST_LIMIT_EXCEEDED,
  },

  [ErrorCodes.MARKET_DATA_SERVICE_UNAVAILABLE]: {
    status: HttpStatus.SERVICE_UNAVAILABLE,
    message: ErrorMessages.MARKET_DATA_SERVICE_UNAVAILABLE,
  },

  [ErrorCodes.STOCK_NOT_TRADABLE]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.STOCK_NOT_TRADABLE,
  },

  [ErrorCodes.STOCK_STATUS_CHANGE_NOT_ALLOWED_DURING_MARKET]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.STOCK_STATUS_CHANGE_NOT_ALLOWED_DURING_MARKET,
  },

  [ErrorCodes.STOCK_SYMBOL_ALREADY_EXISTS]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.STOCK_SYMBOL_ALREADY_EXISTS,
  },

  [ErrorCodes.STOCK_FEED_SYMBOL_ALREADY_EXISTS]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.STOCK_FEED_SYMBOL_ALREADY_EXISTS,
  },

  [ErrorCodes.CANNOT_DELETE_STOCK_WITH_ORDERS]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.CANNOT_DELETE_STOCK_WITH_ORDERS,
  },

  [ErrorCodes.INDEX_CANNOT_BE_TRADABLE]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INDEX_CANNOT_BE_TRADABLE,
  },

  [ErrorCodes.INVALID_BROKER_FEED_SYMBOL]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_BROKER_FEED_SYMBOL,
  },

  [ErrorCodes.ORDER_CANNOT_BE_CANCELLED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.ORDER_CANNOT_BE_CANCELLED,
  },

  [ErrorCodes.POSITION_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.POSITION_NOT_FOUND,
  },

  [ErrorCodes.POSITION_ALREADY_CLOSED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.POSITION_ALREADY_CLOSED,
  },

  [ErrorCodes.SHORT_SELLING_NOT_ALLOWED_IN_CNC]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.SHORT_SELLING_NOT_ALLOWED_IN_CNC,
  },

  [ErrorCodes.INSUFFICIENT_HOLDINGS]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INSUFFICIENT_HOLDINGS,
  },

  [ErrorCodes.INVALID_ORDER_QUANTITY]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_ORDER_QUANTITY,
  },

  [ErrorCodes.INVALID_ORDER_PRICE]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_ORDER_PRICE,
  },

  [ErrorCodes.MARKET_CLOSED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.MARKET_CLOSED,
  },

  [ErrorCodes.MIS_ORDER_CUTOFF_EXCEEDED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.MIS_ORDER_CUTOFF_EXCEEDED,
  },

  [ErrorCodes.AMO_NOT_ALLOWED_DURING_MARKET]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.AMO_NOT_ALLOWED_DURING_MARKET,
  },

  [ErrorCodes.INVALID_GOOGLE_TOKEN]: {
    status: HttpStatus.UNAUTHORIZED,
    message: ErrorMessages.INVALID_GOOGLE_TOKEN,
  },

  [ErrorCodes.GOOGLE_AUTH_FAILED]: {
    status: HttpStatus.UNAUTHORIZED,
    message: ErrorMessages.GOOGLE_AUTH_FAILED,
  },

  [ErrorCodes.JOURNAL_NOTE_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.JOURNAL_NOTE_NOT_FOUND,
  },

  [ErrorCodes.JOURNAL_TAG_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.JOURNAL_TAG_NOT_FOUND,
  },

  [ErrorCodes.JOURNAL_TAG_ALREADY_EXISTS]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.JOURNAL_TAG_ALREADY_EXISTS,
  },

  [ErrorCodes.INVALID_JOURNAL_TRADE_LINK]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_JOURNAL_TRADE_LINK,
  },

  [ErrorCodes.INVALID_JOURNAL_TAG_LINK]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_JOURNAL_TAG_LINK,
  },

  [ErrorCodes.NOTIFICATION_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.NOTIFICATION_NOT_FOUND,
  },

  [ErrorCodes.TICKET_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.TICKET_NOT_FOUND,
  },

  [ErrorCodes.TICKET_ALREADY_CLOSED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.TICKET_ALREADY_CLOSED,
  },

  [ErrorCodes.TICKET_INVALID_STATUS_TRANSITION]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.TICKET_INVALID_STATUS_TRANSITION,
  },

  [ErrorCodes.TICKET_REOPEN_LIMIT_REACHED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.TICKET_REOPEN_LIMIT_REACHED,
  },

  [ErrorCodes.TICKET_RATE_LIMIT_EXCEEDED]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    message: ErrorMessages.TICKET_RATE_LIMIT_EXCEEDED,
  },

  [ErrorCodes.INVALID_TICKET_REFERENCE_LINK]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_TICKET_REFERENCE_LINK,
  },

  [ErrorCodes.INVALID_TICKET_ATTACHMENT_URL]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_TICKET_ATTACHMENT_URL,
  },

  [ErrorCodes.COMMUNITY_CHANNEL_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.COMMUNITY_CHANNEL_NOT_FOUND,
  },

  [ErrorCodes.COMMUNITY_CHANNEL_ALREADY_EXISTS]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.COMMUNITY_CHANNEL_ALREADY_EXISTS,
  },

  [ErrorCodes.COMMUNITY_CHANNEL_ARCHIVED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_CHANNEL_ARCHIVED,
  },

  [ErrorCodes.COMMUNITY_CHANNEL_READ_ONLY]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.COMMUNITY_CHANNEL_READ_ONLY,
  },

  [ErrorCodes.COMMUNITY_CHANNEL_NOT_JOINED]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.COMMUNITY_CHANNEL_NOT_JOINED,
  },

  [ErrorCodes.COMMUNITY_MESSAGE_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.COMMUNITY_MESSAGE_NOT_FOUND,
  },

  [ErrorCodes.COMMUNITY_MESSAGE_ALREADY_DELETED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_MESSAGE_ALREADY_DELETED,
  },

  [ErrorCodes.COMMUNITY_MESSAGE_EDIT_FORBIDDEN]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.COMMUNITY_MESSAGE_EDIT_FORBIDDEN,
  },

  [ErrorCodes.COMMUNITY_MESSAGE_DELETE_FORBIDDEN]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.COMMUNITY_MESSAGE_DELETE_FORBIDDEN,
  },

  [ErrorCodes.COMMUNITY_RATE_LIMIT_EXCEEDED]: {
    status: HttpStatus.TOO_MANY_REQUESTS,
    message: ErrorMessages.COMMUNITY_RATE_LIMIT_EXCEEDED,
  },

  [ErrorCodes.COMMUNITY_USER_MUTED]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.COMMUNITY_USER_MUTED,
  },

  [ErrorCodes.COMMUNITY_USER_BANNED]: {
    status: HttpStatus.FORBIDDEN,
    message: ErrorMessages.COMMUNITY_USER_BANNED,
  },

  [ErrorCodes.COMMUNITY_INVALID_ATTACHMENT_URL]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_INVALID_ATTACHMENT_URL,
  },

  [ErrorCodes.COMMUNITY_INVALID_PARENT_MESSAGE]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_INVALID_PARENT_MESSAGE,
  },

  [ErrorCodes.COMMUNITY_INVALID_REACTION]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_INVALID_REACTION,
  },

  [ErrorCodes.COMMUNITY_REPORT_ALREADY_EXISTS]: {
    status: HttpStatus.CONFLICT,
    message: ErrorMessages.COMMUNITY_REPORT_ALREADY_EXISTS,
  },

  [ErrorCodes.COMMUNITY_REPORT_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.COMMUNITY_REPORT_NOT_FOUND,
  },

  [ErrorCodes.COMMUNITY_REPORT_ALREADY_RESOLVED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_REPORT_ALREADY_RESOLVED,
  },

  [ErrorCodes.COMMUNITY_CANNOT_MODERATE_ADMIN]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.COMMUNITY_CANNOT_MODERATE_ADMIN,
  },

  [ErrorCodes.PRICE_ALERT_NOT_FOUND]: {
    status: HttpStatus.NOT_FOUND,
    message: ErrorMessages.PRICE_ALERT_NOT_FOUND,
  },

  [ErrorCodes.PRICE_ALERT_LIMIT_EXCEEDED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.PRICE_ALERT_LIMIT_EXCEEDED,
  },

  [ErrorCodes.INVALID_CURRENCY_RATE]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.INVALID_CURRENCY_RATE,
  },

  [ErrorCodes.CURRENCY_RATE_UNCHANGED]: {
    status: HttpStatus.BAD_REQUEST,
    message: ErrorMessages.CURRENCY_RATE_UNCHANGED,
  },
};

