import mongoose from "mongoose";
import Student from "../models/Student.js";
import Class from "../models/Class.js";

export const students_data = async (req, res) => {
  try {
    const students = await Student.find({})
      .select("-password")
      .populate("classId", "name");

    res.status(200).json(students);
  } catch (error) {
    res.status(500).json({
      message: "Помилка сервера",
      error: error.message,
    });
  }
};

export const assign_student_to_class = async (req, res) => {
  try {
    const { studentId, classId } = req.body;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ message: "Некоректний ID учня" });
    }

    let targetClassId = null;

    if (classId !== null && classId !== undefined && classId !== "") {
      if (!mongoose.Types.ObjectId.isValid(classId)) {
        return res.status(400).json({ message: "Некоректний ID класу" });
      }

      const targetClass = await Class.findById(classId);
      if (!targetClass) {
        return res.status(404).json({ message: "Клас не знайдено" });
      }

      targetClassId = targetClass._id;
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      studentId,
      { classId: targetClassId },
      { new: true, runValidators: true },
    ).populate("classId", "name academicYear status");

    if (!updatedStudent) {
      return res.status(404).json({ message: "Учня не знайдено" });
    }

    return res.status(200).json({
      message: targetClassId
        ? "Учня призначено до класу"
        : "Учня відкріплено від класу",
      student: updatedStudent,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при призначенні учня до класу",
      error: error.message,
    });
  }
};

export default {
  students_data,
  assign_student_to_class,
};
