import { IHistoricalMarketDataReader } from "../../interface/services/IMarketDataService";
import { Candle } from "../../../domain/entities/market/Candle";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { IGetHistoricalCandlesUseCase } from "../../interface/use-cases/market/IGetHistoricalCandlesUseCase";
import { GetHistoricalCandlesRequestDTO } from "../../dto/market/GetHistoricalCandlesDTO";

/**
 * Retrieves historical OHLCV candle charts across specified time horizons and bar resolutions.
 * 
 * @throws {VALIDATION_FAILED} If instrument symbol is omitted.
 */
export class GetHistoricalCandlesUseCase implements IGetHistoricalCandlesUseCase {
    constructor(private readonly _historicalDataReader: IHistoricalMarketDataReader) { }

    async execute(data: GetHistoricalCandlesRequestDTO): Promise<Candle[]> {
        if (!data.symbol) {
            throw new AppError(ErrorCodes.VALIDATION_FAILED);
        }

        const toTimestamp = data.to || Date.now();
        const fromTimestamp = data.from || toTimestamp - 30 * 24 * 60 * 60 * 1000;

        return await this._historicalDataReader.getHistoricalCandles(
            data.symbol.toUpperCase().trim(),
            data.resolution,
            fromTimestamp,
            toTimestamp
        );
    }
}