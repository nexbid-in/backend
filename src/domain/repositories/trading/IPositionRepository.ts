import { Position, ProductType } from "../../entities/trading/Position";

export interface IPositionRepository {
  findById(id: string): Promise<Position | null>;
  findByUserAndSymbol(userId: string, symbol: string, productType: ProductType): Promise<Position | null>;
  findAllPositionsByUserId(userId: string): Promise<Position[]>;
  /**
   * Retrieves all open intraday (MIS) positions across all users,
   * invoked during the scheduled 15:20 IST auto-square-off procedure prior to market close.
   */
  findAllOpenMisPositions(): Promise<Position[]>;
  /**
   * Retrieves all open intraday (MIS) positions for a specific instrument,
   * invoked when an instrument is deactivated or halted for trading.
   */
  findOpenMisPositionsByStockId(stockId: string): Promise<Position[]>;
  save(position: Position): Promise<Position>;
  update(position: Position): Promise<Position>;
}

