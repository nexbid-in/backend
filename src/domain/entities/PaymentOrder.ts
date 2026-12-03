import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/ErrorCodes";

export const PaymentStatus = {
  PENDING: "PENDING",
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
} as const;

export type PaymentStatus = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export interface PaymentOrderProps {
  id: string;
  userId: string;
  orderId: string;       
  paymentId?: string | null; 
  realAmount: number;    
  virtualAmount: number; 
  status?: PaymentStatus;
  auditRemark?: string | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Payment gateway order lifecycle entity tracking real fiat payment status
 * and credited virtual wallet amounts.
 */
export class PaymentOrder {
  private constructor(private readonly props: {
    id: string;
    userId: string;
    orderId: string;
    paymentId: string | null;
    realAmount: number;
    virtualAmount: number;
    status: PaymentStatus;
    auditRemark: string | null;
    createdAt: Date;
    updatedAt: Date;
  }) {}

  static create(props: PaymentOrderProps): PaymentOrder {
    if (!props.id || !props.userId || !props.orderId) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    if (props.realAmount <= 0 || props.virtualAmount <= 0) {
      throw new AppError(ErrorCodes.INVALID_AMOUNT);
    }

    return new PaymentOrder({
      id: props.id,
      userId: props.userId,
      orderId: props.orderId,
      paymentId: props.paymentId ?? null,
      realAmount: props.realAmount,
      virtualAmount: props.virtualAmount,
      status: props.status ?? PaymentStatus.PENDING,
      auditRemark: props.auditRemark ?? null,
      createdAt: props.createdAt ?? new Date(),
      updatedAt: props.updatedAt ?? new Date(),
    });
  }

  get id(): string { return this.props.id; }
  get userId(): string { return this.props.userId; }
  get orderId(): string { return this.props.orderId; }
  get paymentId(): string | null { return this.props.paymentId; }
  get realAmount(): number { return this.props.realAmount; }
  get virtualAmount(): number { return this.props.virtualAmount; }
  get status(): PaymentStatus { return this.props.status; }
  get auditRemark(): string | null { return this.props.auditRemark; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  public markAsSuccess(paymentId: string, auditRemark?: string | null): void {
    if (this.props.status === PaymentStatus.SUCCESS) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED); 
    }
    this.props.status = PaymentStatus.SUCCESS;
    this.props.paymentId = paymentId;
    this.props.auditRemark = auditRemark ?? "Credited to margin";
    this.props.updatedAt = new Date();
  }

  public markAsFailed(paymentId?: string | null, auditRemark?: string | null): void {
    if (this.props.status === PaymentStatus.SUCCESS) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    this.props.status = PaymentStatus.FAILED;
    if (paymentId) {
      this.props.paymentId = paymentId;
    }
    if (auditRemark !== undefined) {
      this.props.auditRemark = auditRemark;
    }
    this.props.updatedAt = new Date();
  }
}
