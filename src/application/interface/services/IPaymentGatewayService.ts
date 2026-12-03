export interface GatewayOrderResult {
  orderId: string;
  amount: number;
  currency: string;
}

export interface GatewayPaymentItem {
  id: string;
  // Gateway status: 'captured' | 'failed' | 'authorized' | 'created'
  status: string;
  amount: number;
}

/**
 * Port for third-party fiat payment gateway integration (Razorpay).
 * Handles order creation in paise, cryptographic signature verification, and reconciliation.
 */
export interface IPaymentGatewayService {
  createOrder(amountInPaise: number, receipt: string): Promise<GatewayOrderResult>;
  verifySignature(orderId: string, paymentId: string, signature: string): boolean;
  getKeyId(): string;
  getOrderPayments(orderId: string): Promise<GatewayPaymentItem[]>;
}
