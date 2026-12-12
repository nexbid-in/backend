import {
  JournalCalendarQueryDTO,
  JournalCalendarResponseDTO,
} from "../../../dto/journal/JournalDTOs";

export interface IGetJournalCalendarUseCase {
  execute(
    userId: string,
    query: JournalCalendarQueryDTO
  ): Promise<JournalCalendarResponseDTO>;
}
