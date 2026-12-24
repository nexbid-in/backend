import {
  CreateJournalNoteDTO,
  JournalNoteDTO,
} from "../../../dto/journal/JournalDTOs";

export interface ICreateJournalNoteUseCase {
  execute(userId: string, input: CreateJournalNoteDTO): Promise<JournalNoteDTO>;
}
