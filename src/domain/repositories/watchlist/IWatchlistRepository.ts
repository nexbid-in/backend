import { WatchlistItem } from "../../entities/WatchlistItem";

export interface IWatchlistRepository {
  findByUserId(userId: string): Promise<WatchlistItem[]>;
  findByUserAndStockId(userId: string, stockId: string): Promise<WatchlistItem | null>;
  save(item: WatchlistItem): Promise<void>;
  delete(userId: string, stockId: string): Promise<void>;
  /**
   * Removes an instrument from all users' watchlists when deactivated by administration.
   */
  deleteByStockId(stockId: string): Promise<number>;
  countByUserId(userId: string): Promise<number>;
}
