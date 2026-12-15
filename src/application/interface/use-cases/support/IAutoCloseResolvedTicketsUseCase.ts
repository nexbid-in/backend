export interface AutoCloseTicketsResultDTO {
  scannedCount: number;
  closedCount: number;
}

export interface IAutoCloseResolvedTicketsUseCase {
  execute(inactivityDays?: number): Promise<AutoCloseTicketsResultDTO>;
}
