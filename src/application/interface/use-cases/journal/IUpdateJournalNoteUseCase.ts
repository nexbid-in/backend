import {
  JournalNoteDTO,
  UpdateJournalNoteDTO,
} from "../../../dto/journal/JournalDTOs";

export interface IUpdateJournalNoteUseCase {
  execute(
    userId: string,
    noteId: string,
    input: UpdateJournalNoteDTO
  ): Promise<JournalNoteDTO>;
}
