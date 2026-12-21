import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";

const getModel = (role) => (role === "student" ? Student : Teacher);

export const requireRole =
  (...allowedRoles) =>
  async (req, res, next) => {
    try {
      const userId = req.user?.userId;

      if (!userId) {
        return res.status(401).json({ message: "Некоректний payload токена" });
      }

      const account = await getModel(req.user?.role)
        .findById(userId)
        .select("role status");

      if (!account) {
        return res.status(401).json({ message: "Користувача не знайдено" });
      }

      if (account.status && account.status !== "active") {
        return res.status(403).json({ message: "Обліковий запис неактивний" });
      }

      const actualRole = account.role || req.user.role;

      if (!allowedRoles.includes(actualRole)) {
        return res.status(403).json({ message: "Доступ заборонено" });
      }

      req.account = account;
      next();
    } catch (error) {
      console.error("Помилка перевірки ролі:", error);
      res.status(500).json({ message: "Помилка сервера при перевірці прав" });
    }
  };

export const isAdmin = requireRole("admin");
export const isTeacher = requireRole("teacher");
export const isStudent = requireRole("student");
