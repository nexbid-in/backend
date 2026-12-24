import { Router } from "express";
import { marketController } from "../../../../di/market/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Public market data routes for historical OHLCV candles and stock overview statistics.
 */
const router = Router();

router.get(ApiRoutes.MARKET.HISTORY, marketController.getHistory.bind(marketController));
router.get(ApiRoutes.MARKET.OVERVIEW, marketController.getOverview.bind(marketController));

export default router;