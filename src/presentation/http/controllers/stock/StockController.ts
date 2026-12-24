import { Request, Response, NextFunction } from "express";
import { ISearchStocksUseCase } from "../../../../application/interface/use-cases/watchlist/ISearchStocksUseCase";
import { searchStocksQuerySchema } from "../../validators/WatchlistValidator";
import { ApiResponse } from "../../utils/ApiResponse";
import { HttpStatus } from "../../constants/HttpStatus";
import { SuccessMessages } from "../../constants/SuccessMessages";

/**
 * HTTP controller handling public stock search and instrument discovery queries.
 */
export class StockController {
  constructor(private readonly _searchStocks: ISearchStocksUseCase) {}

  async search(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const validatedQuery = searchStocksQuerySchema.parse(req.query);

      const result = await this._searchStocks.execute({
        query: validatedQuery.q,
        type: validatedQuery.type,
        page: validatedQuery.page,
        limit: validatedQuery.limit,
      });

      ApiResponse.success(
        res,
        HttpStatus.OK,
        SuccessMessages.INSTRUMENTS_RETRIEVED,
        result
      );
    } catch (error) {
      next(error);
    }
  }
}
