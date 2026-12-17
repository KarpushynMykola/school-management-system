import Teacher from "../models/Teacher.js";

export const teacher_data = async (req, res) => {
  try {
    const teachers = await Teacher.find({}).select("-password");

    res.status(200).json(teachers);
  } catch (error) {
    res.status(500).json({
      message: "Помилка сервера",
      error: error.message,
    });
  }
};

export default {
  teacher_data,
};
