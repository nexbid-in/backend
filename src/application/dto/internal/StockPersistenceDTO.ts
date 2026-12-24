import { InstrumentType } from "../../../domain/entities/Stock";

export type StockPersistenceDTO = {
  id: string;
  symbol: string;
  name: string;
  exchange: string;
  sector: string | null;
  type: InstrumentType;
  feedSymbol: string | null;
  isActive: boolean;
  isTradable: boolean;
  deactivatedPrice?: number | { toNumber(): number } | null;
  createdAt: Date;
  updatedAt: Date;
};
