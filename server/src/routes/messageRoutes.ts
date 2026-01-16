import { Router } from "express";
import { MessageController } from "../controller/MessageController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

router.get("/history/:friendId", MessageController.getHistory);

export default router;
