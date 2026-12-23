import Class from "../models/Class.js";
import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";
import {
  forecastEnrollment,
  detectClassAnomalies,
} from "../services/analyticsService.js";

const COMPLETED_REASONS = ["promoted", "graduated"];

const LEVELS_META = [
  { key: "primary", label: "Початкова", range: "1–4 класи", min: 1, max: 4 },
  { key: "basic", label: "Базова", range: "5–9 класи", min: 5, max: 9 },
  { key: "senior", label: "Старша", range: "10–11 класи", min: 10, max: 12 },
];

const parseGrade = (className) => {
  const match = String(className ?? "").match(/^(\d+)/);
  return match ? parseInt(match[1], 10) : null;
};

export const admin_stats = async (req, res) => {
  try {
    const [
      studentStatusRaw,
      teacherStatusRaw,
      classesWithoutTeacher,
      studentsWithoutClass,
      teachersIncompleteProfile,
      busyTeacherIds,
      distribution,
      archivedClassesList,
      subjectsRaw,
    ] = await Promise.all([
      Student.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Teacher.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
      Class.countDocuments({ status: "active", teacher_id: null }),
      Student.countDocuments({ status: "active", classId: null }),
      Teacher.countDocuments({
        status: "active",
        role: "teacher",
        $or: [
          { phone: { $exists: false } },
          { phone: null },
          { phone: "" },
          { phone: { $regex: /^\s*$/ } },
          { subjects: { $exists: false } },
          { subjects: { $size: 0 } },
        ],
      }),
      Class.distinct("teacher_id", {
        status: "active",
        teacher_id: { $ne: null },
      }),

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
            hasTeacher: { $ne: ["$teacher_id", null] },
            count: { $ifNull: [{ $arrayElemAt: ["$counts.count", 0] }, 0] },
          },
        },
      ]),

      Class.find({ status: "archived" }).select("_id academicYear").lean(),

      Teacher.aggregate([
        { $match: { status: "active" } },
        { $unwind: "$subjects" },
        {
          $project: {
            subject: { $trim: { input: "$subjects" } },
          },
        },
        { $match: { subject: { $ne: "" } } },
        { $group: { _id: "$subject", count: { $sum: 1 } } },
        { $project: { _id: 0, name: "$_id", count: 1 } },
      ]),
    ]);

    const archivedClassIds = archivedClassesList.map((c) => c._id);

    const [teachersWithClass, archivedYearlyStudentsRaw] = await Promise.all([
      busyTeacherIds.length
        ? Teacher.countDocuments({
            _id: { $in: busyTeacherIds },
            status: "active",
          })
        : 0,
      archivedClassIds.length
        ? Student.aggregate([
            {
              $match: {
                classHistory: {
                  $elemMatch: {
                    classId: { $in: archivedClassIds },
                    reason: { $in: COMPLETED_REASONS },
                  },
                },
              },
            },
            { $unwind: "$classHistory" },
            {
              $match: {
                "classHistory.classId": { $in: archivedClassIds },
                "classHistory.reason": { $in: COMPLETED_REASONS },
              },
            },
            {
              $group: {
                _id: {
                  academicYear: "$classHistory.academicYear",
                  studentId: "$_id",
                },
              },
            },
            {
              $group: {
                _id: "$_id.academicYear",
                studentsCount: { $sum: 1 },
              },
            },
          ])
        : [],
    ]);

    const studentStatuses = { active: 0, graduated: 0, left: 0 };
    for (const row of studentStatusRaw) {
      if (row._id in studentStatuses) {
        studentStatuses[row._id] = row.count;
      }
    }
    const totalStudents =
      studentStatuses.active + studentStatuses.graduated + studentStatuses.left;

    const teacherStatuses = { active: 0, inactive: 0 };
    for (const row of teacherStatusRaw) {
      if (row._id in teacherStatuses) {
        teacherStatuses[row._id] = row.count;
      }
    }

    const activeTeachers = teacherStatuses.active;
    const freeTeachers = Math.max(0, activeTeachers - teachersWithClass);

    distribution.sort(
      (a, b) =>
        b.academicYear.localeCompare(a.academicYear) ||
        a.name.localeCompare(b.name, "uk", { numeric: true }),
    );

    const activeClasses = distribution.length;
    const archivedClasses = archivedClassesList.length;
    const emptyClasses = distribution.filter((c) => c.count === 0).length;
    const currentYears = [
      ...new Set(distribution.map((c) => c.academicYear).filter(Boolean)),
    ].sort((a, b) => b.localeCompare(a));

    const classCounts = distribution.map((c) => c.count);
    const assignedStudentsTotal = classCounts.reduce((sum, n) => sum + n, 0);
    const avgClassSize =
      activeClasses > 0
        ? Number((assignedStudentsTotal / activeClasses).toFixed(1))
        : null;
    const minClassSize =
      classCounts.length > 0 ? Math.min(...classCounts) : null;
    const maxClassSize =
      classCounts.length > 0 ? Math.max(...classCounts) : null;

    const levelsMap = new Map(
      LEVELS_META.map((lvl) => [
        lvl.key,
        {
          key: lvl.key,
          label: lvl.label,
          range: lvl.range,
          classes: 0,
          students: 0,
        },
      ]),
    );
    const otherLevel = {
      key: "other",
      label: "Інші",
      range: "поза паралеллю",
      classes: 0,
      students: 0,
    };

    for (const cls of distribution) {
      const grade = parseGrade(cls.name);
      const matched =
        grade !== null
          ? LEVELS_META.find((lvl) => grade >= lvl.min && grade <= lvl.max)
          : null;
      const target = matched ? levelsMap.get(matched.key) : otherLevel;
      target.classes += 1;
      target.students += cls.count;
    }

    const levels = [...levelsMap.values()];
    if (otherLevel.classes > 0) {
      levels.push(otherLevel);
    }

    const subjects = [...subjectsRaw].sort(
      (a, b) => b.count - a.count || a.name.localeCompare(b.name, "uk"),
    );

    const yearlyMap = new Map();
    const ensureYear = (academicYear) => {
      if (!yearlyMap.has(academicYear)) {
        yearlyMap.set(academicYear, {
          academicYear,
          classesCount: 0,
          studentsCount: 0,
          isActive: false,
        });
      }
      return yearlyMap.get(academicYear);
    };

    for (const cls of archivedClassesList) {
      if (!cls.academicYear) continue;
      ensureYear(cls.academicYear).classesCount += 1;
    }

    for (const row of archivedYearlyStudentsRaw) {
      if (!row._id) continue;
      ensureYear(row._id).studentsCount += row.studentsCount;
    }

    for (const cls of distribution) {
      if (!cls.academicYear) continue;
      const entry = ensureYear(cls.academicYear);
      entry.classesCount += 1;
      entry.studentsCount += cls.count;
      entry.isActive = true;
    }

    const yearlyDynamics = [...yearlyMap.values()]
      .sort((a, b) => a.academicYear.localeCompare(b.academicYear))
      .map((entry) => ({
        ...entry,
        avgClassSize:
          entry.classesCount > 0
            ? Number((entry.studentsCount / entry.classesCount).toFixed(1))
            : 0,
      }));

    const forecast = forecastEnrollment(yearlyDynamics, 5);
    const anomalies = detectClassAnomalies(distribution);

    return res.status(200).json({
      totals: {
        activeClasses,
        archivedClasses,
        currentYears,
        activeStudents: studentStatuses.active,
        graduatedStudents: studentStatuses.graduated,
        leftStudents: studentStatuses.left,
        totalStudents,
        activeTeachers,
        inactiveTeachers: teacherStatuses.inactive,
        teachersWithClass,
        freeTeachers,
        avgClassSize,
        minClassSize,
        maxClassSize,
      },
      levels,
      distribution,
      subjects,
      studentStatuses: {
        ...studentStatuses,
        total: totalStudents,
      },
      yearlyDynamics,
      forecast,
      anomalies,
      attention: {
        classesWithoutTeacher,
        studentsWithoutClass,
        emptyClasses,
        teachersIncompleteProfile,
      },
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
