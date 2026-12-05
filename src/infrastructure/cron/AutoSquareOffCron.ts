import cron from "node-cron";
import { IPositionRepository } from "../../domain/repositories/trading/IPositionRepository";
import { ISquareOffPositionUseCase } from "../../application/interface/use-cases/trading/ISquareOffPositionUseCase";
import { logger } from "../logging/logger";

/**
 * Scheduled cron job executing at 15:20 IST on Indian market trading days (Monday - Friday).
 * Liquidates all remaining open intraday (MIS) positions 10 minutes prior to regular NSE market close (15:30 IST).
 */
export class AutoSquareOffCron {
  private isExecuting = false;

  constructor(
    private readonly _positionRepo: IPositionRepository,
    private readonly _squareOffUseCase: ISquareOffPositionUseCase,
    private readonly _cronSchedule: string = "20 15 * * 1-5"
  ) {}

  public start(): void {
    logger.info(
      { schedule: this._cronSchedule },
      "Initializing Intraday MIS Auto-Square-Off Cron (03:20 PM IST)"
    );

    cron.schedule(
      this._cronSchedule,
      async () => {
        await this.runJob();
      },
      { timezone: "Asia/Kolkata" }
    );
  }

  public async runJob(): Promise<void> {
    if (this.isExecuting) {
      logger.warn("Auto square-off job is already running; skipping cycle");
      return;
    }

    this.isExecuting = true;
    try {
      logger.info("Executing scheduled intraday MIS auto square-off...");
      const openMisPositions = await this._positionRepo.findAllOpenMisPositions();

      if (openMisPositions.length === 0) {
        logger.info("No open MIS intraday positions to square off");
        return;
      }

      logger.info(
        { count: openMisPositions.length },
        "Squaring off open intraday MIS positions"
      );

      for (const pos of openMisPositions) {
        try {
          await this._squareOffUseCase.execute({
            userId: pos.userId,
            positionId: pos.id,
          });
          logger.info(
            { positionId: pos.id, symbol: pos.symbol, userId: pos.userId },
            "Successfully auto-squared off MIS position"
          );
        } catch (posErr) {
          logger.error(
            { posErr, positionId: pos.id, symbol: pos.symbol },
            "Failed to auto square-off MIS position"
          );
        }
      }
    } catch (err) {
      logger.error({ err }, "Error executing auto square-off job");
    } finally {
      this.isExecuting = false;
    }
  }
}

