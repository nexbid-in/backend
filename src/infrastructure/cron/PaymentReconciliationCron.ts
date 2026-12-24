import cron from "node-cron";
import { IReconcilePendingOrdersUseCase } from "../../application/interface/use-cases/wallet/IReconcilePendingOrdersUseCase";
import { logger } from "../logging/logger";

/**
 * Periodic background task to reconcile pending wallet top-up payment orders with Razorpay.
 *
 * Webhooks may fail or be delayed; this job queries Razorpay for payments that have remained
 * in `PENDING` state beyond a threshold (default 15 minutes), ensuring user balances are
 * accurately credited without requiring manual customer support intervention.
 */
export class PaymentReconciliationCron {
  private _isExecuting = false;

  constructor(
    private readonly _reconcilePendingOrders: IReconcilePendingOrdersUseCase,
    private readonly _cronSchedule: string = "*/15 * * * *",
    private readonly _olderThanMinutes: number = 15
  ) {}

  /**
   * Registers the cron schedule and triggers an initial reconciliation 5 seconds after startup.
   */
  public start(): void {
    logger.info(
      { schedule: this._cronSchedule, olderThanMinutes: this._olderThanMinutes },
      "Initializing Payment Reconciliation Cron"
    );

    setTimeout(() => {
      this.runJob().catch((err) => {
        logger.error({ error: err }, "Error running initial payment reconciliation job");
      });
    }, 5000);

    cron.schedule(this._cronSchedule, async () => {
      await this.runJob();
    });
  }

  /**
   * Executes the reconciliation pass. Guarded by an in-memory lock `_isExecuting`
   * to avoid overlapping executions when upstream gateway latency is elevated.
   */
  public async runJob(): Promise<void> {
    if (this._isExecuting) {
      logger.warn("Payment reconciliation job is already running. Skipping cycle.");
      return;
    }

    this._isExecuting = true;
    try {
      logger.info("Starting background payment reconciliation job...");
      const result = await this._reconcilePendingOrders.execute(this._olderThanMinutes);
      logger.info(
        result,
        "Completed background payment reconciliation job"
      );
    } catch (error) {
      logger.error({ error }, "Error during payment reconciliation job execution");
    } finally {
      this._isExecuting = false;
    }
  }
}
