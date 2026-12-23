import { PriceAlertEvaluatorService } from "../../application/services/alerts/PriceAlertEvaluatorService";
import { CreatePriceAlertUseCase } from "../../application/use-cases/alerts/CreatePriceAlertUseCase";
import { DeletePriceAlertUseCase } from "../../application/use-cases/alerts/DeletePriceAlertUseCase";
import { GetPriceAlertsUseCase } from "../../application/use-cases/alerts/GetPriceAlertsUseCase";
import { UpdatePriceAlertUseCase } from "../../application/use-cases/alerts/UpdatePriceAlertUseCase";
import { logger } from "../../infrastructure/logging/logger";
import { PriceAlertRepository } from "../../infrastructure/repositories/alerts/PriceAlertRepository";
import { PriceAlertController } from "../../presentation/http/controllers/alerts/PriceAlertController";
import { marketDataService, stockRepository } from "../market/container";
import { notificationService } from "../notification/container";

/**
 * Composition root for the Price Alerts domain.
 *
 * Wires PostgreSQL persistence, real-time tick evaluation engine, notification dispatch,
 * CRUD use cases, and HTTP controller.
 */
export const priceAlertRepository = new PriceAlertRepository();

export const priceAlertEvaluator = new PriceAlertEvaluatorService(
  priceAlertRepository,
  marketDataService,
  notificationService,
  logger
);

const getPriceAlertsUseCase = new GetPriceAlertsUseCase(priceAlertRepository);
const createPriceAlertUseCase = new CreatePriceAlertUseCase(
  priceAlertRepository,
  stockRepository,
  marketDataService,
  priceAlertEvaluator
);
const updatePriceAlertUseCase = new UpdatePriceAlertUseCase(
  priceAlertRepository,
  marketDataService,
  priceAlertEvaluator
);
const deletePriceAlertUseCase = new DeletePriceAlertUseCase(
  priceAlertRepository,
  priceAlertEvaluator
);

export const priceAlertController = new PriceAlertController(
  getPriceAlertsUseCase,
  createPriceAlertUseCase,
  updatePriceAlertUseCase,
  deletePriceAlertUseCase
);
