export interface IDeleteJournalNoteUseCase {
  execute(userId: string, noteId: string): Promise<void>;
}
