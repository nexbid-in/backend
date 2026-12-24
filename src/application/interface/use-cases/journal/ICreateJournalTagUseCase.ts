import {
  CreateJournalTagDTO,
  JournalTagDTO,
} from "../../../dto/journal/JournalDTOs";

export interface ICreateJournalTagUseCase {
  execute(userId: string, input: CreateJournalTagDTO): Promise<JournalTagDTO>;
}
