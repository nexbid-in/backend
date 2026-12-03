import crypto from "crypto";
import { AppError } from "../../shared/errors/AppError";
import { ErrorCodes } from "../../shared/errors/ErrorCodes";

export const InstrumentType = {
  EQUITY: "EQUITY",
  INDEX: "INDEX",
} as const;

export type InstrumentType = (typeof InstrumentType)[keyof typeof InstrumentType];

export interface StockProps {
  id?: string;
  symbol: string;
  name: string;
  exchange?: string;
  sector?: string | null;
  type?: InstrumentType;
  feedSymbol?: string | null;
  isActive?: boolean;
  isTradable?: boolean;
  deactivatedPrice?: number | null;
  createdAt?: Date;
  updatedAt?: Date;
}

/**
 * Tradable financial instrument entity representing an equity stock or market benchmark index.
 */
export class Stock {
  private constructor(
    private readonly props: {
      id: string;
      symbol: string;
      name: string;
      exchange: string;
      sector: string | null;
      type: InstrumentType;
      feedSymbol: string | null;
      isActive: boolean;
      isTradable: boolean;
      deactivatedPrice: number | null;
      createdAt: Date;
      updatedAt: Date;
    }
  ) {}

  /**
   * Factory method creating a `Stock` entity while enforcing core domain invariants:
   * - Market indices (`INDEX`) are never tradable.
   * - Inactive instruments (`isActive === false`) cannot be tradable.
   */
  static create(props: StockProps): Stock {
    if (!props.symbol || !props.name) {
      throw new AppError(ErrorCodes.VALIDATION_FAILED);
    }

    const id = props.id ?? crypto.randomUUID();
    const type = props.type ?? InstrumentType.EQUITY;
    const isActive = props.isActive ?? true;
    const isTradable =
      type === InstrumentType.INDEX || !isActive
        ? false
        : (props.isTradable ?? true);
    const deactivatedPrice = isActive ? null : (props.deactivatedPrice ?? null);

    return new Stock({
      id,
      symbol: props.symbol.toUpperCase().trim(),
      name: props.name.trim(),
      exchange: props.exchange ?? "NSE",
      sector: props.sector ?? null,
      type,
      feedSymbol: props.feedSymbol ? props.feedSymbol.toUpperCase().trim() : null,
      isActive,
      isTradable,
      deactivatedPrice,
      createdAt: props.createdAt ?? new Date(),
      updatedAt: props.updatedAt ?? new Date(),
    });
  }

  get id(): string { return this.props.id; }
  get symbol(): string { return this.props.symbol; }
  get name(): string { return this.props.name; }
  get exchange(): string { return this.props.exchange; }
  get sector(): string | null { return this.props.sector; }
  get type(): InstrumentType { return this.props.type; }
  get feedSymbol(): string | null { return this.props.feedSymbol; }
  get isActive(): boolean { return this.props.isActive; }
  get isTradable(): boolean { return this.props.isTradable; }
  get deactivatedPrice(): number | null { return this.props.deactivatedPrice; }
  get createdAt(): Date { return this.props.createdAt; }
  get updatedAt(): Date { return this.props.updatedAt; }

  /**
   * Updates the instrument's catalog visibility (`isActive`) and trading eligibility (`isTradable`).
   *
   * Coupled state invariants:
   * - `INDEX` instruments cannot be marked tradable (`INDEX_CANNOT_BE_TRADABLE`).
   * - Deactivating an instrument (`isActive = false`) automatically sets `isTradable = false`
   *   and preserves the frozen `deactivatedPrice` snapshot if provided.
   * - Activating an `EQUITY` instrument (`isActive = true`) automatically sets `isTradable = true`
   *   unless `isTradable` is explicitly provided as `false`, and clears any `deactivatedPrice`.
   * - `isTradable` cannot be enabled while `isActive` remains `false`.
   */
  updateStatus(
    isActive?: boolean,
    isTradable?: boolean,
    deactivatedPrice?: number | null
  ): void {
    if (this.props.type === InstrumentType.INDEX && isTradable === true) {
      throw new AppError(ErrorCodes.INDEX_CANNOT_BE_TRADABLE);
    }

    if (isActive !== undefined) {
      this.props.isActive = isActive;

      if (!isActive) {
        this.props.isTradable = false;
        if (deactivatedPrice !== undefined && deactivatedPrice !== null && deactivatedPrice > 0) {
          this.props.deactivatedPrice = deactivatedPrice;
        }
      } else {
        this.props.deactivatedPrice = null;
        if (this.props.type === InstrumentType.EQUITY && isTradable === undefined) {
          this.props.isTradable = true;
        }
      }
    }

    if (isTradable !== undefined) {
      this.props.isTradable =
        this.props.type === InstrumentType.INDEX || !this.props.isActive
          ? false
          : isTradable;
    }

    this.props.updatedAt = new Date();
  }

  updateMetadata(data: {
    name?: string;
    exchange?: string;
    sector?: string | null;
    type?: InstrumentType;
    feedSymbol?: string | null;
  }): void {
    if (data.name !== undefined) {
      this.props.name = data.name.trim();
    }
    if (data.exchange !== undefined) {
      this.props.exchange = data.exchange.toUpperCase().trim();
    }
    if (data.sector !== undefined) {
      this.props.sector = data.sector ? data.sector.trim() : null;
    }
    if (data.type !== undefined) {
      this.props.type = data.type;
      if (data.type === InstrumentType.INDEX) {
        this.props.isTradable = false;
      }
    }
    if (data.feedSymbol !== undefined) {
      this.props.feedSymbol = data.feedSymbol ? data.feedSymbol.toUpperCase().trim() : null;
    }
    this.props.updatedAt = new Date();
  }
}
