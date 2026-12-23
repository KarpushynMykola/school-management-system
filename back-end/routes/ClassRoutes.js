import express from "express";
import ClassControler from "../controllers/ClassControler.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin, requireRole } from "../middleware/roleMiddleware.js";
import {
  new_year_preview,
  new_year_apply,
} from "../controllers/NewYearController.js";

const router = express.Router();

router.post("/class", verifyToken, isAdmin, ClassControler.create_class);
router.get("/classes", verifyToken, isAdmin, ClassControler.classes_data);
router.post(
  "/teacher_to_class",
  verifyToken,
  isAdmin,
  ClassControler.assign_teacher_to_class,
);
router.get(
  "/my_class",
  verifyToken,
  requireRole("teacher", "student"),
  ClassControler.my_class,
);
router.get("/new_year_preview", verifyToken, isAdmin, new_year_preview);
router.post("/new_year", verifyToken, isAdmin, new_year_apply);
router.get(
  "/class_details",
  verifyToken,
  isAdmin,
  ClassControler.class_details,
);
router.get(
  "/archived_classes",
  verifyToken,
  requireRole("admin", "teacher", "student"),
  ClassControler.archived_classes,
);
router.get(
  "/archived_class_details",
  verifyToken,
  requireRole("admin", "teacher"),
  ClassControler.archived_class_details,
);
router.get(
  "/my_teaching_history",
  verifyToken,
  requireRole("teacher"),
  ClassControler.my_teaching_history,
);

export default router;
