import { JournalRepository } from "../../infrastructure/repositories/journal/JournalRepository";
import { positionRepository, tradeRepository } from "../trading/container";

import { GetJournalCalendarUseCase } from "../../application/use-cases/journal/GetJournalCalendarUseCase";
import { GetJournalDayDetailUseCase } from "../../application/use-cases/journal/GetJournalDayDetailUseCase";
import { CreateJournalNoteUseCase } from "../../application/use-cases/journal/CreateJournalNoteUseCase";
import { UpdateJournalNoteUseCase } from "../../application/use-cases/journal/UpdateJournalNoteUseCase";
import { DeleteJournalNoteUseCase } from "../../application/use-cases/journal/DeleteJournalNoteUseCase";
import { GetJournalTagsUseCase } from "../../application/use-cases/journal/GetJournalTagsUseCase";
import { CreateJournalTagUseCase } from "../../application/use-cases/journal/CreateJournalTagUseCase";
import { DeleteJournalTagUseCase } from "../../application/use-cases/journal/DeleteJournalTagUseCase";

import { JournalController } from "../../presentation/http/controllers/journal/JournalController";

/**
 * Composition root for the Trading Journal domain.
 *
 * Wires journal note/tag persistence, trading execution read repositories,
 * journal use cases, and `JournalController`.
 */
export const journalRepository = new JournalRepository();

const getJournalCalendarUseCase = new GetJournalCalendarUseCase(
  journalRepository,
  tradeRepository,
  positionRepository
);

const getJournalDayDetailUseCase = new GetJournalDayDetailUseCase(
  journalRepository,
  tradeRepository,
  positionRepository
);

const createJournalNoteUseCase = new CreateJournalNoteUseCase(journalRepository);
const updateJournalNoteUseCase = new UpdateJournalNoteUseCase(journalRepository);
const deleteJournalNoteUseCase = new DeleteJournalNoteUseCase(journalRepository);

const getJournalTagsUseCase = new GetJournalTagsUseCase(journalRepository);
const createJournalTagUseCase = new CreateJournalTagUseCase(journalRepository);
const deleteJournalTagUseCase = new DeleteJournalTagUseCase(journalRepository);

export const journalController = new JournalController(
  getJournalCalendarUseCase,
  getJournalDayDetailUseCase,
  createJournalNoteUseCase,
  updateJournalNoteUseCase,
  deleteJournalNoteUseCase,
  getJournalTagsUseCase,
  createJournalTagUseCase,
  deleteJournalTagUseCase
);
