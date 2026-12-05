import Razorpay from "razorpay";
import crypto from "crypto";
import {
  IPaymentGatewayService,
  GatewayOrderResult,
  GatewayPaymentItem,
} from "../../../application/interface/services/IPaymentGatewayService";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

interface RazorpayPaymentResponseItem {
  id: string;
  status: string;
  amount: number | string;
}

interface RazorpayOrderPaymentsResponse {
  entity?: string;
  count?: number;
  items?: RazorpayPaymentResponseItem[];
}

/**
 * Payment gateway adapter for Razorpay handling wallet top-up transactions.
 *
 * Requirements & Security considerations:
 * - Currency: All order amounts are transmitted in smallest currency units (Indian Paise).
 * - Cryptographic verification: Validates payment authenticity via HMAC-SHA256 over
 *   `${orderId}|${paymentId}` with `crypto.timingSafeEqual` to thwart timing attacks.
 */
export class RazorpayService implements IPaymentGatewayService {
  private readonly _razorpay: Razorpay;
  private readonly _keyId: string;
  private readonly _keySecret: string;

  constructor(_keyId: string, _keySecret: string) {
    this._keyId = _keyId;
    this._keySecret = _keySecret;
    this._razorpay = new Razorpay({
      key_id: _keyId,
      key_secret: _keySecret,
    });
  }

  getKeyId(): string {
    return this._keyId;
  }

  async createOrder(amountInPaise: number, receipt: string): Promise<GatewayOrderResult> {
    try {
      const order = await this._razorpay.orders.create({
        amount: amountInPaise,
        currency: "INR",
        receipt,
      });

      return {
        orderId: order.id,
        amount: Number(order.amount),
        currency: order.currency,
      };
    } catch {
      throw new AppError(ErrorCodes.INTERNAL_SERVER_ERROR);
    }
  }

  verifySignature(orderId: string, paymentId: string, signature: string): boolean {
    try {
      const expectedSignature = crypto
        .createHmac("sha256", this._keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest("hex");

      const expectedBuffer = Buffer.from(expectedSignature, "utf-8");
      const actualBuffer = Buffer.from(signature, "utf-8");

      if (expectedBuffer.length !== actualBuffer.length) {
        return false;
      }

      return crypto.timingSafeEqual(expectedBuffer, actualBuffer);
    } catch {
      return false;
    }
  }

  async getOrderPayments(orderId: string): Promise<GatewayPaymentItem[]> {
    try {
      const response = (await this._razorpay.orders.fetchPayments(
        orderId
      )) as RazorpayOrderPaymentsResponse;
      const items = response?.items ?? [];
      return items.map((item: RazorpayPaymentResponseItem) => ({
        id: String(item.id),
        status: String(item.status),
        amount: Number(item.amount),
      }));
    } catch {
      return [];
    }
  }
}

