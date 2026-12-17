import express from "express";
import ClassControler from "../controllers/ClassControler.js";
import { verifyToken } from "../middleware/authMiddleware.js";
import { isAdmin } from "../middleware/roleMiddleware.js";

const router = express.Router();

router.post("/class", verifyToken, isAdmin, ClassControler.create_class);
router.get("/classes", verifyToken, isAdmin, ClassControler.classes_data);
router.post(
  "/teacher_to_class",
  verifyToken,
  isAdmin,
  ClassControler.assign_teacher_to_class,
);

export default router;
