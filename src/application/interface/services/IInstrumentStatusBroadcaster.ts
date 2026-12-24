export interface InstrumentStatusEvent {
  stockId: string;
  symbol: string;
  isActive: boolean;
  isTradable: boolean;
  timestamp: number;
}

/**
 * Port for broadcasting real-time instrument status transitions (active/tradable updates)
 * to connected client sessions.
 */
export interface IInstrumentStatusBroadcaster {
  broadcastStatusChange(event: InstrumentStatusEvent): void;
}
