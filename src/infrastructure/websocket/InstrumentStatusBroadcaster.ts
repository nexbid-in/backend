import {
  IInstrumentStatusBroadcaster,
  InstrumentStatusEvent,
} from "../../application/interface/services/IInstrumentStatusBroadcaster";

/**
 * In-process pub/sub hub decoupling application use cases from the HTTP/WebSocket
 * server startup lifecycle. Allows `UpdateStockStatusUseCase` to emit instrument status
 * transitions before or after `MarketWebSocketGateway` binds to the HTTP server.
 */
export class InstrumentStatusBroadcaster implements IInstrumentStatusBroadcaster {
  private readonly listeners = new Set<(event: InstrumentStatusEvent) => void>();

  broadcastStatusChange(event: InstrumentStatusEvent): void {
    for (const listener of this.listeners) {
      listener(event);
    }
  }

  onStatusChange(listener: (event: InstrumentStatusEvent) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
