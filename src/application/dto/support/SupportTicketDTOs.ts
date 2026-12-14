import {
  TicketCategory,
  TicketPriority,
  TicketSenderRole,
  TicketStatus,
} from "../../../domain/entities/support/SupportTicket";

export interface CreateSupportTicketRequestDTO {
  category: TicketCategory;
  priority?: TicketPriority;
  subject: string;
  description: string;
  relatedOrderId?: string;
  relatedPaymentOrderId?: string;
  attachmentUrls?: string[];
}

export interface ReplyTicketRequestDTO {
  body: string;
  attachmentUrls?: string[];
}

export interface AdminReplyTicketRequestDTO {
  body: string;
  attachmentUrls?: string[];
  nextStatus?: TicketStatus;
}

export interface AdminUpdateTicketStatusRequestDTO {
  status?: TicketStatus;
  priority?: TicketPriority;
}

export interface GetUserTicketsQueryDTO {
  page: number;
  limit: number;
  status?: TicketStatus;
  category?: TicketCategory;
  search?: string;
}

export interface GetAdminTicketsQueryDTO {
  page: number;
  limit: number;
  status?: TicketStatus;
  category?: TicketCategory;
  priority?: TicketPriority;
  awaitingAdminReply?: boolean;
  search?: string;
}

export interface SupportTicketSummaryDTO {
  id: string;
  ticketNumber: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  subject: string;
  relatedOrderId: string | null;
  relatedPaymentOrderId: string | null;
  lastMessageAt: string;
  lastMessageBy: TicketSenderRole;
  resolvedAt: string | null;
  closedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TicketMessageResponseDTO {
  id: string;
  ticketId: string;
  senderId: string | null;
  senderName: string | null;
  senderRole: TicketSenderRole;
  body: string;
  attachmentUrls: string[];
  createdAt: string;
}

export interface TicketRelatedOrderDTO {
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
  createdAt: string;
}

export interface TicketRelatedPaymentDTO {
  id: string;
  orderId: string;
  paymentId: string | null;
  realAmount: number;
  virtualAmount: number;
  status: string;
  auditRemark: string | null;
  createdAt: string;
}

export interface UserTicketDetailResponseDTO extends SupportTicketSummaryDTO {
  messages: TicketMessageResponseDTO[];
  relatedOrder: TicketRelatedOrderDTO | null;
  relatedPaymentOrder: TicketRelatedPaymentDTO | null;
}

export interface AdminTicketQueueItemDTO extends SupportTicketSummaryDTO {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
  };
}

export interface AdminTicketDetailResponseDTO extends UserTicketDetailResponseDTO {
  user: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    profileImage: string | null;
    isBlocked: boolean;
    walletBalance: number;
    walletStatus: string | null;
  };
}

export interface PaginatedResponseDTO<T> {
  tickets: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AdminSupportMetricsResponseDTO {
  openCount: number;
  inProgressCount: number;
  waitingOnUserCount: number;
  resolvedCount: number;
  closedCount: number;
  awaitingAdminReplyCount: number;
}
