import express from "express";
import StatsController from "../controllers/StatsController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/stats", verifyToken, isAdmin, StatsController.admin_stats);

export default router;
