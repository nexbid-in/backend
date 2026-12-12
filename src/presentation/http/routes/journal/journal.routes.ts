import { Router } from "express";
import { journalController } from "../../../../di/journal/container";
import { authMiddleware } from "../../../../di/auth/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * Trading journal routes (calendar heatmap, day detail, notes, tags)
 * guarded by user authentication.
 */
const router = Router();

router.get(
  ApiRoutes.JOURNAL.CALENDAR,
  authMiddleware,
  journalController.getCalendar.bind(journalController)
);

router.get(
  ApiRoutes.JOURNAL.DAY,
  authMiddleware,
  journalController.getDayDetail.bind(journalController)
);

router.post(
  ApiRoutes.JOURNAL.NOTES,
  authMiddleware,
  journalController.createNote.bind(journalController)
);

router.patch(
  ApiRoutes.JOURNAL.NOTE_ITEM,
  authMiddleware,
  journalController.updateNote.bind(journalController)
);

router.delete(
  ApiRoutes.JOURNAL.NOTE_ITEM,
  authMiddleware,
  journalController.deleteNote.bind(journalController)
);

router.get(
  ApiRoutes.JOURNAL.TAGS,
  authMiddleware,
  journalController.getTags.bind(journalController)
);

router.post(
  ApiRoutes.JOURNAL.TAGS,
  authMiddleware,
  journalController.createTag.bind(journalController)
);

router.delete(
  ApiRoutes.JOURNAL.TAG_ITEM,
  authMiddleware,
  journalController.deleteTag.bind(journalController)
);

export default router;
