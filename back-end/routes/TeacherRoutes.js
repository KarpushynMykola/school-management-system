import express from "express";
import TeacherController from "../controllers/TeacherController.js";
import {
  update_profile,
  change_password,
} from "../controllers/ProfileController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/teachers", verifyToken, isAdmin, TeacherController.teacher_data);
router.patch("/profile", verifyToken, update_profile);
router.patch("/password", verifyToken, change_password);
router.post(
  "/teacher_status",
  verifyToken,
  isAdmin,
  TeacherController.update_teacher_status,
);

export default router;
