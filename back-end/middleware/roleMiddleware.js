import Teacher from "../models/Teacher.js";

export const isAdmin = async (req, res, next) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return res.status(401).json({ message: "Некоректний payload токена" });
    }

    const currentUser = await Teacher.findById(userId).select("role status");

    if (!currentUser) {
      return res.status(401).json({ message: "Користувача не знайдено" });
    }

    if (currentUser.status && currentUser.status !== "active") {
      return res.status(403).json({ message: "Обліковий запис неактивний" });
    }

    if (currentUser.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Доступ заборонено. Потрібні права адміністратора." });
    }

    next();
  } catch (error) {
    console.error("Помилка перевірки прав адміністратора:", error);
    res.status(500).json({ message: "Помилка сервера при перевірці прав" });
  }
};
