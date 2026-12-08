export interface IDeleteJournalTagUseCase {
  execute(userId: string, tagId: string): Promise<void>;
}
