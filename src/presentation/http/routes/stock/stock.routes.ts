import { Router } from "express";
import { stockController } from "../../../../di/watchlist/container";
import { authMiddleware } from "../../../../di/auth/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Stock and index discovery search routes guarded by authentication.
 */
const router = Router();

router.get(
  ApiRoutes.STOCKS.SEARCH,
  authMiddleware,
  stockController.search.bind(stockController)
);

export default router;
