import Class from "../models/Class.js";
import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";

export const admin_stats = async (req, res) => {
  try {
    const [
      activeClasses,
      activeStudents,
      activeTeachers,
      classesWithoutTeacher,
      studentsWithoutClass,
      distribution,
    ] = await Promise.all([
      Class.countDocuments({ status: "active" }),
      Student.countDocuments({ status: "active" }),
      Teacher.countDocuments({ status: "active" }),
      Class.countDocuments({ status: "active", teacher_id: null }),
      Student.countDocuments({ status: "active", classId: null }),

      // Рахуємо від колекції класів, щоб класи без учнів теж були в списку з нулем
      Class.aggregate([
        { $match: { status: "active" } },
        {
          $lookup: {
            from: Student.collection.name,
            let: { classId: "$_id" },
            pipeline: [
              {
                $match: {
                  $expr: { $eq: ["$classId", "$$classId"] },
                  status: "active",
                },
              },
              { $count: "count" },
            ],
            as: "counts",
          },
        },
        {
          $project: {
            _id: 0,
            classId: "$_id",
            name: 1,
            academicYear: 1,
            count: { $ifNull: [{ $arrayElemAt: ["$counts.count", 0] }, 0] },
          },
        },
      ]),
    ]);

    // Сортуємо в JS, щоб "2А" ішло перед "10А" (числове порівняння)
    distribution.sort((a, b) =>
      a.name.localeCompare(b.name, "uk", { numeric: true }),
    );

    return res.status(200).json({
      totals: { activeClasses, activeStudents, activeTeachers },
      distribution,
      attention: { classesWithoutTeacher, studentsWithoutClass },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка сервера при отриманні статистики",
      error: error.message,
    });
  }
};

export default {
  admin_stats,
};
