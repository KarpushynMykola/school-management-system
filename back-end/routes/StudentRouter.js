import express from "express";
import StudentController from "../controllers/StudentController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/students", verifyToken, StudentController.students_data);
router.post(
  "/student_to_class",
  verifyToken,
  isAdmin,
  StudentController.assign_student_to_class,
);

export default router;
