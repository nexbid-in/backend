import {
  SupportTicket,
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from "../../entities/support/SupportTicket";
import { TicketMessage } from "../../entities/support/TicketMessage";

export interface UserTicketFilterOptions {
  userId: string;
  page: number;
  limit: number;
  status?: TicketStatus;
  category?: TicketCategory;
  search?: string;
}

export interface AdminTicketFilterOptions {
  page: number;
  limit: number;
  status?: TicketStatus;
  category?: TicketCategory;
  priority?: TicketPriority;
  awaitingAdminReply?: boolean;
  search?: string;
}

export interface TicketUserSnapshot {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  profileImage: string | null;
  isBlocked: boolean;
  walletBalance: number;
  walletStatus: string | null;
}

export interface TicketRelatedOrderSnapshot {
  id: string;
  symbol: string;
  side: string;
  orderType: string;
  productType: string;
  status: string;
  quantity: number;
  price: number | null;
  averagePrice: number | null;
  rejectionReason: string | null;
  createdAt: Date;
}

export interface TicketRelatedPaymentSnapshot {
  id: string;
  orderId: string;
  paymentId: string | null;
  realAmount: number;
  virtualAmount: number;
  status: string;
  auditRemark: string | null;
  createdAt: Date;
}

export interface TicketMessageView {
  message: TicketMessage;
  senderName: string | null;
}

export interface AdminTicketQueueItem {
  ticket: SupportTicket;
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
  };
}

export interface TicketDetailView {
  ticket: SupportTicket;
  messages: TicketMessageView[];
  user: TicketUserSnapshot;
  relatedOrder: TicketRelatedOrderSnapshot | null;
  relatedPaymentOrder: TicketRelatedPaymentSnapshot | null;
}

export interface AdminSupportMetrics {
  openCount: number;
  inProgressCount: number;
  waitingOnUserCount: number;
  resolvedCount: number;
  closedCount: number;
  awaitingAdminReplyCount: number;
}

export interface PaginatedTicketsResult<T> {
  items: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

/**
 * Persistence contract for support ticket aggregates, conversation threads, and context lookups.
 */
export interface ISupportTicketRepository {
  createWithInitialMessage(
    ticket: SupportTicket,
    initialMessage: TicketMessage
  ): Promise<SupportTicket>;

  findById(id: string): Promise<SupportTicket | null>;

  findDetailById(id: string): Promise<TicketDetailView | null>;

  findUserTickets(
    options: UserTicketFilterOptions
  ): Promise<PaginatedTicketsResult<SupportTicket>>;

  findAdminTickets(
    options: AdminTicketFilterOptions
  ): Promise<PaginatedTicketsResult<AdminTicketQueueItem>>;

  getAdminMetrics(): Promise<AdminSupportMetrics>;

  addMessageAndUpdateTicket(
    ticket: SupportTicket,
    message: TicketMessage,
    systemMessage?: TicketMessage
  ): Promise<TicketMessageView>;

  updateTicketWithSystemMessage(
    ticket: SupportTicket,
    systemMessage: TicketMessage
  ): Promise<SupportTicket>;

  findResolvedTicketsOlderThan(
    cutoffDate: Date,
    limit?: number
  ): Promise<SupportTicket[]>;

  validateOrderOwnership(orderId: string, userId: string): Promise<boolean>;

  validatePaymentOrderOwnership(
    paymentOrderId: string,
    userId: string
  ): Promise<boolean>;
}
