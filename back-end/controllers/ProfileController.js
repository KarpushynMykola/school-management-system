import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";

const PASSW_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const NAME_FIELDS = {
  firstname: "Ім'я",
  surname: "Прізвище",
  patronymic: "По-батькові",
};

const getModel = (role) => (role === "student" ? Student : Teacher);

const normalizeName = (value) =>
  String(value ?? "")
    .trim()
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(/(^|[-\s])(\S)/g, (match, separator, char) => {
      return separator + char.toUpperCase();
    });

const toPublicUser = (user, fallbackRole) => {
  const userData = user.toObject();
  delete userData.password;
  userData.role = userData.role || fallbackRole;
  return userData;
};

export const update_profile = async (req, res) => {
  try {
    const { userId, role } = req.user;
    const Model = getModel(role);

    const user = await Model.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "Користувача не знайдено" });
    }

    if (user.status && user.status !== "active") {
      return res.status(403).json({ message: "Обліковий запис неактивний" });
    }

    for (const [field, label] of Object.entries(NAME_FIELDS)) {
      if (req.body[field] === undefined) continue;

      const value = normalizeName(req.body[field]);
      if (!value) {
        return res
          .status(400)
          .json({ message: `Поле «${label}» не може бути порожнім` });
      }
      user[field] = value;
    }

    if (req.body.email !== undefined) {
      const email = String(req.body.email).trim().toLowerCase();

      if (!EMAIL_REGEX.test(email)) {
        return res.status(400).json({ message: "Некоректна електронна пошта" });
      }

      if (email !== user.email) {
        // Вхід спільний для учнів і вчителів, тому перевіряємо обидві колекції
        const taken =
          (await Teacher.findOne({ email, _id: { $ne: user._id } })) ||
          (await Student.findOne({ email, _id: { $ne: user._id } }));

        if (taken) {
          return res
            .status(409)
            .json({ message: "Ця електронна пошта вже використовується" });
        }

        user.email = email;
      }
    }

    if (role !== "student") {
      if (req.body.phone !== undefined) {
        user.phone = String(req.body.phone).trim();
      }

      if (req.body.subjects !== undefined) {
        if (!Array.isArray(req.body.subjects)) {
          return res
            .status(400)
            .json({ message: "Предмети мають бути списком" });
        }

        user.subjects = req.body.subjects
          .map((subject) => String(subject).trim())
          .filter(Boolean);
      }
    }

    await user.save();

    return res.status(200).json({
      message: "Профіль оновлено",
      user: toPublicUser(user, role),
    });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ message: "Ця електронна пошта вже використовується" });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({ message: error.message });
    }

    return res.status(500).json({
      message: "Помилка при оновленні профілю",
      error: error.message,
    });
  }
};

export const change_password = async (req, res) => {
  try {
    const { userId, role } = req.user;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res
        .status(400)
        .json({ message: "Вкажіть поточний і новий пароль" });
    }

    if (!PASSW_REGEX.test(newPassword)) {
      return res.status(400).json({
        message:
          "Пароль занадто простий! Має бути від 8 символів, містити хоча б одну велику та одну маленьку літеру.",
      });
    }

    if (currentPassword === newPassword) {
      return res
        .status(400)
        .json({ message: "Новий пароль має відрізнятися від поточного" });
    }

    const Model = getModel(role);

    // password має select: false, тому просимо його явно
    const user = await Model.findById(userId).select("+password");
    if (!user) {
      return res.status(404).json({ message: "Користувача не знайдено" });
    }

    if (user.status && user.status !== "active") {
      return res.status(403).json({ message: "Обліковий запис неактивний" });
    }

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: "Поточний пароль невірний" });
    }

    user.password = newPassword;
    await user.save();

    return res.status(200).json({ message: "Пароль успішно змінено" });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при зміні пароля",
      error: error.message,
    });
  }
};

export default {
  update_profile,
  change_password,
};
