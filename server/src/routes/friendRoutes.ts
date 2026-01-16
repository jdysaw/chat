import { Router } from "express";
import { FriendController } from "../controller/FriendController";
import { authMiddleware } from "../middleware/authMiddleware";

const router = Router();

router.use(authMiddleware);

router.post("/request", FriendController.sendRequest);
router.post("/accept", FriendController.acceptRequest);
router.get("/list", FriendController.listFriends);
router.get("/requests", FriendController.listRequests);

export default router;
