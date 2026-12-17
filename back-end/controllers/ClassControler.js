import mongoose from "mongoose";
import Class from "../models/Class.js";
import Teacher from "../models/Teacher.js";

export const create_class = async (req, res) => {
  try {
    const { name, academicYear } = req.body;

    if (!name || !academicYear) {
      return res.status(400).json({
        message: "Вкажіть назву класу та навчальний рік (наприклад, 2026/2027)",
      });
    }

    if (!/^\d{4}\/\d{4}$/.test(academicYear)) {
      return res.status(400).json({
        message:
          "Некоректний формат навчального року. Очікується формат: 2026/2027",
      });
    }

    const existingClass = await Class.findOne({ name, academicYear });
    if (existingClass) {
      return res.status(409).json({
        message: "Клас вже існує",
      });
    }

    const newClass = new Class({
      name,
      academicYear,
    });

    await newClass.save();

    return res.status(201).json({
      message: "Клас успішно створено",
    });
  } catch {
    if (error.code === 11000) {
      return res.status(409).json({
        message: "Такий клас уже існує",
      });
    }

    if (error.name === "ValidationError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    return res.status(500).json({
      message: "Помилка сервера при створенні класу",
      error: error.message,
    });
  }
};

export const classes_data = async (req, res) => {
  try {
    const classes = await Class.find({})
      .populate("teacher_id", "firstname surname patronymic")
      .populate("studentsCount");

    res.status(200).json(classes);
  } catch (error) {
    res.status(500).json({
      message: "Помилка сервера",
      error: error.message,
    });
  }
};

export const assign_teacher_to_class = async (req, res) => {
  try {
    const { teacherId, classId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({ message: "Некоректний ID класу" });
    }

    let targetTeacherId = null;

    if (teacherId !== null && teacherId !== undefined && teacherId !== "") {
      if (!mongoose.Types.ObjectId.isValid(teacherId)) {
        return res.status(400).json({ message: "Некоректний ID вчителя" });
      }

      const teacher = await Teacher.findById(teacherId);
      if (!teacher) {
        return res.status(404).json({ message: "Вчителя не знайдено" });
      }

      targetTeacherId = teacher._id;
    }

    const updatedClass = await Class.findByIdAndUpdate(
      classId,
      { teacher_id: targetTeacherId },
      { new: true, runValidators: true },
    ).populate("teacher_id", "firstname surname patronymic email");

    if (!updatedClass) {
      return res.status(404).json({ message: "Клас не знайдено" });
    }

    return res.status(200).json({
      message: targetTeacherId
        ? "Класного керівника призначено"
        : "Класного керівника знято",
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        message:
          "Цей вчитель уже є класним керівником іншого класу в цьому навчальному році",
      });
    }

    return res.status(500).json({
      message: "Помилка при призначенні класного керівника",
      error: error.message,
    });
  }
};

export default {
  create_class,
  classes_data,
  assign_teacher_to_class,
};
