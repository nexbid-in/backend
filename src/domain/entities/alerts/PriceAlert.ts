import crypto from "crypto";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export const PriceAlertCondition = {
  ABOVE: "ABOVE",
  BELOW: "BELOW",
  CROSSING: "CROSSING",
} as const;

export type PriceAlertCondition =
  (typeof PriceAlertCondition)[keyof typeof PriceAlertCondition];

export const PriceAlertStatus = {
  ACTIVE: "ACTIVE",
  TRIGGERED: "TRIGGERED",
  DISABLED: "DISABLED",
} as const;

export type PriceAlertStatus =
  (typeof PriceAlertStatus)[keyof typeof PriceAlertStatus];

export const MAX_ACTIVE_PRICE_ALERTS_PER_USER = 50;
export const MAX_PRICE_ALERT_NOTE_LENGTH = 120;

export interface PriceAlertProps {
  id?: string;
  userId: string;
  stockId?: string | null;
  symbol: string;
  exchange?: string;
  condition: PriceAlertCondition;
  targetPrice: number;
  note?: string | null;
  status?: PriceAlertStatus;
  lastObservedPrice?: number | null;
  triggeredPrice?: number | null;
  triggeredAt?: Date | null;
  createdAt?: Date;
  updatedAt?: Date;
}

export type ReconstitutePriceAlertProps = Required<PriceAlertProps>;

/**
 * Domain entity representing a user-configured market price alert and its trigger evaluation rules.
 */
export class PriceAlert {
  private constructor(
    private readonly props: {
      id: string;
      userId: string;
      stockId: string | null;
      symbol: string;
      exchange: string;
      condition: PriceAlertCondition;
      targetPrice: number;
      note: string | null;
      status: PriceAlertStatus;
      lastObservedPrice: number | null;
      triggeredPrice: number | null;
      triggeredAt: Date | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  static create(props: PriceAlertProps): PriceAlert {
    const userId = props.userId?.trim() ?? "";
    const symbol = props.symbol?.toUpperCase().trim() ?? "";
    const exchange = props.exchange?.toUpperCase().trim() || "NSE";
    const note = PriceAlert.normalizeNote(props.note);

    if (!userId || !symbol) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    if (!Number.isFinite(props.targetPrice) || props.targetPrice <= 0) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const now = props.createdAt ?? new Date();

    return new PriceAlert({
      id: props.id ?? crypto.randomUUID(),
      userId,
      stockId: props.stockId ?? null,
      symbol,
      exchange,
      condition: props.condition,
      targetPrice: Number(props.targetPrice.toFixed(2)),
      note,
      status: props.status ?? PriceAlertStatus.ACTIVE,
      lastObservedPrice:
        props.lastObservedPrice !== undefined && props.lastObservedPrice !== null
          ? Number(props.lastObservedPrice.toFixed(2))
          : null,
      triggeredPrice:
        props.triggeredPrice !== undefined && props.triggeredPrice !== null
          ? Number(props.triggeredPrice.toFixed(2))
          : null,
      triggeredAt: props.triggeredAt ?? null,
      createdAt: now,
      updatedAt: props.updatedAt ?? now,
    });
  }

  static reconstitute(props: ReconstitutePriceAlertProps): PriceAlert {
    return new PriceAlert({ ...props });
  }

  private static normalizeNote(note?: string | null): string | null {
    const trimmed = note?.trim() ?? "";
    if (!trimmed) {
      return null;
    }
    if (trimmed.length > MAX_PRICE_ALERT_NOTE_LENGTH) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }
    return trimmed;
  }

  public isActive(): boolean {
    return this.props.status === PriceAlertStatus.ACTIVE;
  }

  /**
   * Evaluates whether an incoming live price tick satisfies this alert's trigger condition.
   */
  public shouldTrigger(ltp: number): boolean {
    if (!this.isActive() || !Number.isFinite(ltp) || ltp <= 0) {
      return false;
    }

    const target = this.props.targetPrice;
    const prev = this.props.lastObservedPrice;

    switch (this.props.condition) {
      case PriceAlertCondition.ABOVE:
        return prev !== null
          ? (prev < target && ltp >= target) || ltp >= target
          : ltp >= target;

      case PriceAlertCondition.BELOW:
        return prev !== null
          ? (prev > target && ltp <= target) || ltp <= target
          : ltp <= target;

      case PriceAlertCondition.CROSSING:
        if (prev === null) {
          return ltp === target;
        }
        return (
          (prev < target && ltp >= target) ||
          (prev > target && ltp <= target) ||
          ltp === target
        );
    }
  }

  public updateLastObservedPrice(ltp: number): void {
    if (Number.isFinite(ltp) && ltp > 0) {
      this.props.lastObservedPrice = Number(ltp.toFixed(2));
    }
  }

  public markTriggered(ltp: number, triggeredAt: Date = new Date()): void {
    this.props.status = PriceAlertStatus.TRIGGERED;
    this.props.triggeredPrice = Number(ltp.toFixed(2));
    this.props.triggeredAt = triggeredAt;
    this.props.lastObservedPrice = Number(ltp.toFixed(2));
    this.props.updatedAt = triggeredAt;
  }

  public applyUpdates(
    updates: {
      condition?: PriceAlertCondition;
      targetPrice?: number;
      note?: string | null;
      status?: PriceAlertStatus;
    },
    currentLtp: number | null,
    now: Date = new Date()
  ): void {
    const previousStatus = this.props.status;
    let shouldRearmBaseline = false;

    if (updates.condition !== undefined) {
      if (updates.condition !== this.props.condition) {
        shouldRearmBaseline = true;
      }
      this.props.condition = updates.condition;
    }

    if (updates.targetPrice !== undefined) {
      if (!Number.isFinite(updates.targetPrice) || updates.targetPrice <= 0) {
        throw new AppError(ErrorCodes.VALIDATION_FAILED);
      }
      const normalizedPrice = Number(updates.targetPrice.toFixed(2));
      if (normalizedPrice !== this.props.targetPrice) {
        shouldRearmBaseline = true;
      }
      this.props.targetPrice = normalizedPrice;
    }

    if (updates.note !== undefined) {
      this.props.note = PriceAlert.normalizeNote(updates.note);
    }

    if (updates.status !== undefined) {
      this.props.status = updates.status;
      if (
        updates.status === PriceAlertStatus.ACTIVE &&
        previousStatus !== PriceAlertStatus.ACTIVE
      ) {
        shouldRearmBaseline = true;
      }
    }

    if (shouldRearmBaseline) {
      this.props.triggeredPrice = null;
      this.props.triggeredAt = null;
      this.props.lastObservedPrice =
        currentLtp !== null && Number.isFinite(currentLtp) && currentLtp > 0
          ? Number(currentLtp.toFixed(2))
          : null;
    }

    this.props.updatedAt = now;
  }

  get id(): string { return this.props.id; }
  get userId(): string { return this.props.userId; }
  get stockId(): string | null { return this.props.stockId; }
  get symbol(): string { return this.props.symbol; }
  get exchange(): string { return this.props.exchange; }
  get condition(): PriceAlertCondition { return this.props.condition; }
  get targetPrice(): number { return this.props.targetPrice; }
  get note(): string | null { return this.props.note; }
  get status(): PriceAlertStatus { return this.props.status; }
  get lastObservedPrice(): number | null { return this.props.lastObservedPrice; }
  get triggeredPrice(): number | null { return this.props.triggeredPrice; }
  get triggeredAt(): Date | null { return this.props.triggeredAt; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }
}
