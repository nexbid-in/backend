export interface IDeletePriceAlertUseCase {
  execute(userId: string, alertId: string): Promise<{ deletedId: string }>;
}
