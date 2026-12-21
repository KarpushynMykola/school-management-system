import express from "express";
import StudentController from "../controllers/StudentController.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin, isStudent } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.get("/students", verifyToken, isAdmin, StudentController.students_data);
router.post(
  "/student_to_class",
  verifyToken,
  isAdmin,
  StudentController.assign_student_to_class,
);
router.post(
  "/student_status",
  verifyToken,
  isAdmin,
  StudentController.update_student_status,
);
router.get("/my_history", verifyToken, isStudent, StudentController.my_history);

export default router;
