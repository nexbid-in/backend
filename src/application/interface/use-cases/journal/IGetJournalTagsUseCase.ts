import { JournalTagDTO } from "../../../dto/journal/JournalDTOs";

export interface IGetJournalTagsUseCase {
  execute(userId: string): Promise<JournalTagDTO[]>;
}
