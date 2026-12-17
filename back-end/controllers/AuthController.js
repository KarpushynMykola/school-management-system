import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";
import jwt from "jsonwebtoken";

const PASSW_REGEX = /^(?=.*[a-z])(?=.*[A-Z]).{8,}$/;

export const teacher_registration = async (req, res) => {
  try {
    const { firstname, surname, patronymic, email, password } = req.body;

    if (
      (await Teacher.findOne({ email })) ||
      (await Student.findOne({ email }))
    )
      return res.status(400).json({ message: "Користувач уже існує" });

    if (!PASSW_REGEX.test(password)) {
      return res.status(400).json({
        message:
          "Пароль занадто простий! Має бути від 8 символів, містити хоча б одну велику та одну маленьку літеру.",
      });
    }

    const newTeacher = new Teacher({
      firstname,
      surname,
      patronymic,
      email,
      password,
    });

    await newTeacher.save();

    res.status(201).json({ message: "Користувача успішно створено!" });
  } catch (error) {
    res.status(500).json({
      message: "Помилка реєстрації",
      error: error.message,
    });
  }
};

export const student_registration = async (req, res) => {
  try {
    const { firstname, surname, patronymic, email, password, birthDate } =
      req.body;

    console.log(birthDate);

    if (
      (await Teacher.findOne({ email })) ||
      (await Student.findOne({ email }))
    )
      return res.status(400).json({ message: "Користувач уже існує" });

    if (!PASSW_REGEX.test(password)) {
      return res.status(400).json({
        message:
          "Пароль занадто простий! Має бути від 8 символів, містити хоча б одну велику та одну маленьку літеру.",
      });
    }

    const newStudent = new Student({
      firstname,
      surname,
      patronymic,
      email,
      password,
      birthDate,
    });

    await newStudent.save();

    res.status(201).json({ message: "Користувача успішно створено!" });
  } catch (error) {
    res.status(500).json({
      message: "Помилка реєстрації",
      error: error.message,
    });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Вкажіть Email та пароль" });
    }

    const normalizedEmail = email.trim().toLowerCase();

    let account = await Teacher.findOne({ email: normalizedEmail }).select(
      "+password",
    );
    let role = account?.role || "teacher";

    if (!account) {
      account = await Student.findOne({ email: normalizedEmail }).select(
        "+password",
      );
      role = account?.role || "student";
    }

    if (!account || !(await account.comparePassword(password))) {
      return res.status(401).json({ message: "Невірний Email або пароль" });
    }

    if (account.status && account.status !== "active") {
      return res
        .status(403)
        .json({ message: "Обліковий запис неактивний або заблокований" });
    }

    const token = jwt.sign(
      {
        userId: account._id,
        role,
      },
      process.env.JWT_SECRET,
      { expiresIn: "24h" },
    );

    const userData = account.toObject();
    delete userData.password;
    userData.role = role;

    return res.json({
      token,
      user: userData,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка сервера",
      error: error.message,
    });
  }
};

export const get_data_user = async (req, res) => {
  try {
    const Model = req.user.role === "student" ? Student : Teacher;
    const user = await Model.findById(req.user.userId);

    if (!user) {
      return res.status(404).json({ message: "Користувача не знайдено" });
    }

    res.json(user);
  } catch (error) {
    res.status(500).json({ message: "Помилка отримання профілю" });
  }
};

export default {
  teacher_registration,
  student_registration,
  login,
  get_data_user,
};
