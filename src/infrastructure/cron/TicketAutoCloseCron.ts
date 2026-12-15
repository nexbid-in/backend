import cron from "node-cron";
import { IAutoCloseResolvedTicketsUseCase } from "../../application/interface/use-cases/support/IAutoCloseResolvedTicketsUseCase";
import { logger } from "../logging/logger";

/**
 * Periodic background task automatically closing resolved support tickets
 * that have had no user activity beyond the configured inactivity window (default 3 days).
 */
export class TicketAutoCloseCron {
  private _isExecuting = false;

  constructor(
    private readonly _autoCloseResolvedTickets: IAutoCloseResolvedTicketsUseCase,
    private readonly _cronSchedule: string = "0 * * * *",
    private readonly _inactivityDays: number = 3
  ) {}

  public start(): void {
    logger.info(
      { schedule: this._cronSchedule, inactivityDays: this._inactivityDays },
      "Initializing Support Ticket Auto-Close Cron"
    );

    setTimeout(() => {
      this.runJob().catch((err) => {
        logger.error({ error: err }, "Error running initial support ticket auto-close job");
      });
    }, 10_000);

    cron.schedule(this._cronSchedule, async () => {
      await this.runJob();
    });
  }

  public async runJob(): Promise<void> {
    if (this._isExecuting) {
      logger.warn("Support ticket auto-close job is already running. Skipping cycle.");
      return;
    }

    this._isExecuting = true;
    try {
      const result = await this._autoCloseResolvedTickets.execute(
        this._inactivityDays
      );
      if (result.closedCount > 0) {
        logger.info(result, "Completed support ticket auto-close job");
      }
    } catch (error) {
      logger.error({ error }, "Error during support ticket auto-close job execution");
    } finally {
      this._isExecuting = false;
    }
  }
}
