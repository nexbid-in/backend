import { Router } from "express";
import { authMiddleware } from "../../../../di/auth/container";
import { supportTicketController } from "../../../../di/support/container";
import { ApiRoutes } from "../../constants/ApiRoutes";

/**
 * User-facing support ticket routes guarded by authentication.
 */
const router = Router();

router.get(
  ApiRoutes.TICKETS.UPLOAD_SIGNATURE,
  authMiddleware,
  supportTicketController.getUploadSignature.bind(supportTicketController)
);

router.get(
  ApiRoutes.TICKETS.ROOT,
  authMiddleware,
  supportTicketController.getTickets.bind(supportTicketController)
);

router.post(
  ApiRoutes.TICKETS.ROOT,
  authMiddleware,
  supportTicketController.createTicket.bind(supportTicketController)
);

router.get(
  ApiRoutes.TICKETS.ITEM,
  authMiddleware,
  supportTicketController.getTicketDetail.bind(supportTicketController)
);

router.post(
  ApiRoutes.TICKETS.MESSAGES,
  authMiddleware,
  supportTicketController.replyToTicket.bind(supportTicketController)
);

router.patch(
  ApiRoutes.TICKETS.CLOSE,
  authMiddleware,
  supportTicketController.closeTicket.bind(supportTicketController)
);

router.patch(
  ApiRoutes.TICKETS.REOPEN,
  authMiddleware,
  supportTicketController.reopenTicket.bind(supportTicketController)
);

export default router;
