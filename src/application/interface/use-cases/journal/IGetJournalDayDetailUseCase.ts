import { JournalDayDetailResponseDTO } from "../../../dto/journal/JournalDTOs";

export interface IGetJournalDayDetailUseCase {
  execute(userId: string, date: string): Promise<JournalDayDetailResponseDTO>;
}
