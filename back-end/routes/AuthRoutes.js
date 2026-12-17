import express from "express";
import AuthController from "../controllers/AuthController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post(
  "/teacher_registration",
  verifyToken,
  isAdmin,
  AuthController.teacher_registration,
);
router.post(
  "/student_registration",
  verifyToken,
  isAdmin,
  AuthController.student_registration,
);
router.post("/login", AuthController.login);
router.get("/profile", verifyToken, AuthController.get_data_user);

export default router;
