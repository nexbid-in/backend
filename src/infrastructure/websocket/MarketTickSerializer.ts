import { InstrumentStatusEvent } from "../../application/interface/services/IInstrumentStatusBroadcaster";
import { MarketQuote } from "../../domain/entities/market/MarketQuote";
import { MarketTick } from "../../domain/entities/market/MarketTick";

/**
 * Serializes market tick and quote domain entities into the standardized JSON payload
 * expected by connected client WebSocket subscribers.
 */
export function serializeMarketTickPayload(
  tick: MarketTick | MarketQuote
): string {
  return JSON.stringify({
    type: "TICK",
    symbol: tick.symbol,
    data: {
      ltp: tick.ltp,
      price: tick.ltp,
      open: tick.open,
      high: tick.high,
      low: tick.low,
      close: tick.close,
      volume: tick.volume,
      atp: tick.atp,
      bidPrice: tick.bidPrice,
      askPrice: tick.askPrice,
      totalBuyQty: tick.totalBuyQty,
      totalSellQty: tick.totalSellQty,
      timestamp: tick.timestamp,
    },
    ltp: tick.ltp,
    price: tick.ltp,
    change: tick.change,
    changePercent: tick.changePercent,
    atp: tick.atp,
    bidPrice: tick.bidPrice,
    askPrice: tick.askPrice,
    totalBuyQty: tick.totalBuyQty,
    totalSellQty: tick.totalSellQty,
  });
}

/**
 * Serializes an administrative instrument status update into a broadcast WebSocket payload.
 */
export function serializeInstrumentStatusPayload(
  event: InstrumentStatusEvent
): string {
  return JSON.stringify({
    type: "INSTRUMENT_STATUS",
    stockId: event.stockId,
    symbol: event.symbol,
    isActive: event.isActive,
    isTradable: event.isTradable,
    timestamp: event.timestamp,
  });
}
