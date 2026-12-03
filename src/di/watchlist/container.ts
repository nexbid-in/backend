import { StockRepository } from "../../infrastructure/repositories/stock/StockRepository";
import { WatchlistRepository } from "../../infrastructure/repositories/watchlist/WatchlistRepository";
import { SearchStocksUseCase } from "../../application/use-cases/watchlist/SearchStockUseCase";
import { GetUserWatchlistUseCase } from "../../application/use-cases/watchlist/GetUserWatchlistUseCase";
import { AddToWatchlistUseCase } from "../../application/use-cases/watchlist/AddToWatchlistUseCase";
import { RemoveFromWatchlistUseCase } from "../../application/use-cases/watchlist/RemoveFromWatchlistUseCase";
import { StockController } from "../../presentation/http/controllers/stock/StockController";
import { WatchlistController } from "../../presentation/http/controllers/watchlist/WatchlistController";

/**
 * Composition root for Watchlists and Stock Discovery.
 *
 * Wires stock and watchlist repositories, discovery use cases, and respective controllers.
 */
export const stockRepository = new StockRepository();
export const watchlistRepository = new WatchlistRepository();

const searchStocksUseCase = new SearchStocksUseCase(stockRepository);
const getUserWatchlistUseCase = new GetUserWatchlistUseCase(watchlistRepository);
const addToWatchlistUseCase = new AddToWatchlistUseCase(watchlistRepository, stockRepository);
const removeFromWatchlistUseCase = new RemoveFromWatchlistUseCase(watchlistRepository);

export const stockController = new StockController(searchStocksUseCase);
export const watchlistController = new WatchlistController(
  getUserWatchlistUseCase,
  addToWatchlistUseCase,
  removeFromWatchlistUseCase
);
