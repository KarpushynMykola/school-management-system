import mongoose from "mongoose";
import Class from "../models/Class.js";
import Teacher from "../models/Teacher.js";
import Student from "../models/Student.js";

const COMPLETED_REASONS = ["promoted", "graduated"];

export const create_class = async (req, res) => {
  try {
    const { academicYear } = req.body;
    const name = String(req.body.name ?? "")
      .trim()
      .toUpperCase();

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
  } catch (error) {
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

const ALLOWED_TEACHER_FILTERS = ["assigned", "none"];
const ALLOWED_FILL_FILTERS = ["filled", "empty"];

const CLASS_SORT_OPTIONS = {
  name_asc: { academicYear: -1, name: 1, _id: 1 },
  name_desc: { academicYear: -1, name: -1, _id: 1 },
  students_desc: { studentsCount: -1, academicYear: -1, name: 1, _id: 1 },
  students_asc: { studentsCount: 1, academicYear: -1, name: 1, _id: 1 },
  newest: { createdAt: -1, _id: -1 },
};

const LATIN_TO_CYRILLIC = {
  a: "а",
  A: "А",
  c: "с",
  C: "С",
  e: "е",
  E: "Е",
  h: "н",
  H: "Н",
  i: "і",
  I: "І",
  k: "к",
  K: "К",
  m: "м",
  M: "М",
  o: "о",
  O: "О",
  p: "р",
  P: "Р",
  t: "т",
  T: "Т",
  x: "х",
  X: "Х",
};

const normalizeLookalikes = (value) =>
  value.replace(/[aAcCeEhHiIkKmMoOpPtTxX]/g, (ch) => LATIN_TO_CYRILLIC[ch]);

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const classes_data = async (req, res) => {
  try {
    const hasPagination =
      req.query.page !== undefined ||
      req.query.limit !== undefined ||
      req.query.search !== undefined ||
      req.query.teacher !== undefined ||
      req.query.fill !== undefined ||
      req.query.academicYear !== undefined ||
      req.query.sort !== undefined;

    if (!hasPagination) {
      const classes = await Class.find({ status: "active" })
        .populate("teacher_id", "firstname surname patronymic")
        .populate("studentsCount")
        .collation({ locale: "uk", numericOrdering: true })
        .sort({ academicYear: -1, name: 1 });

      return res.status(200).json(classes);
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 15),
    );
    const teacherFilter = ALLOWED_TEACHER_FILTERS.includes(req.query.teacher)
      ? req.query.teacher
      : "all";
    const fillFilter = ALLOWED_FILL_FILTERS.includes(req.query.fill)
      ? req.query.fill
      : "all";
    const rawAcademicYear =
      typeof req.query.academicYear === "string"
        ? req.query.academicYear.trim()
        : "";
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";
    const sortKey =
      typeof req.query.sort === "string" &&
      Object.hasOwn(CLASS_SORT_OPTIONS, req.query.sort)
        ? req.query.sort
        : "name_asc";

    const baseMatch = { status: "active" };

    if (rawAcademicYear && rawAcademicYear !== "all") {
      if (!/^\d{4}\/\d{4}$/.test(rawAcademicYear)) {
        return res
          .status(400)
          .json({ message: "Некоректний формат навчального року" });
      }
      baseMatch.academicYear = rawAcademicYear;
    }

    const pipeline = [
      { $match: baseMatch },
      {
        $lookup: {
          from: Teacher.collection.name,
          localField: "teacher_id",
          foreignField: "_id",
          pipeline: [{ $project: { firstname: 1, surname: 1, patronymic: 1 } }],
          as: "teacherDoc",
        },
      },
      {
        $addFields: {
          teacher_id: {
            $ifNull: [{ $arrayElemAt: ["$teacherDoc", 0] }, null],
          },
        },
      },
      { $project: { teacherDoc: 0 } },
    ];

    if (teacherFilter === "none") {
      pipeline.push({ $match: { teacher_id: null } });
    } else if (teacherFilter === "assigned") {
      pipeline.push({ $match: { teacher_id: { $ne: null } } });
    }

    if (search) {
      const tokens = normalizeLookalikes(search)
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6);

      pipeline.push({
        $match: {
          $and: tokens.map((token) => {
            const regex = { $regex: escapeRegex(token), $options: "i" };
            return {
              $or: [
                { name: regex },
                { "teacher_id.surname": regex },
                { "teacher_id.firstname": regex },
                { "teacher_id.patronymic": regex },
              ],
            };
          }),
        },
      });
    }

    pipeline.push(
      {
        $lookup: {
          from: Student.collection.name,
          localField: "_id",
          foreignField: "classId",
          pipeline: [{ $match: { status: "active" } }, { $count: "count" }],
          as: "studentsMeta",
        },
      },
      {
        $addFields: {
          studentsCount: {
            $ifNull: [{ $arrayElemAt: ["$studentsMeta.count", 0] }, 0],
          },
        },
      },
      { $project: { studentsMeta: 0 } },
    );

    if (fillFilter === "filled") {
      pipeline.push({ $match: { studentsCount: { $gt: 0 } } });
    } else if (fillFilter === "empty") {
      pipeline.push({ $match: { studentsCount: 0 } });
    }

    const countResult = await Class.aggregate([
      ...pipeline,
      { $count: "total" },
    ]);
    const total = countResult[0]?.total ?? 0;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;

    const classes =
      total === 0
        ? []
        : await Class.aggregate([
            ...pipeline,
            { $sort: CLASS_SORT_OPTIONS[sortKey] },
            { $skip: skip },
            { $limit: limit },
          ]).collation({ locale: "uk", numericOrdering: true });

    return res.status(200).json({
      classes,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка сервера",
      error: error.message,
    });
  }
};

const byName = (a, b) =>
  `${a.surname} ${a.firstname}`.localeCompare(
    `${b.surname} ${b.firstname}`,
    "uk",
  );

export const class_details = async (req, res) => {
  try {
    const { classId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({ message: "Некоректний ID класу" });
    }

    const classDoc = await Class.findById(classId).populate(
      "teacher_id",
      "firstname surname patronymic email phone subjects",
    );

    if (!classDoc) {
      return res.status(404).json({ message: "Клас не знайдено" });
    }

    const students = await Student.find({
      classId: classDoc._id,
      status: "active",
    }).select("firstname surname patronymic birthDate classHistory");

    students.sort(byName);
    const originMap = new Map();
    let unknownOrigin = 0;

    for (const student of students) {
      const history = Array.isArray(student.classHistory)
        ? student.classHistory
        : [];

      const last = history.reduce(
        (latest, entry) =>
          !latest || new Date(entry.leftAt) > new Date(latest.leftAt)
            ? entry
            : latest,
        null,
      );

      if (
        last &&
        (last.reason === "promoted" || last.reason === "transferred")
      ) {
        const key = `${last.classId}-${last.reason}`;
        const existing = originMap.get(key);

        if (existing) {
          existing.count += 1;
        } else {
          originMap.set(key, {
            classId: last.classId,
            name: last.name,
            academicYear: last.academicYear,
            reason: last.reason,
            count: 1,
          });
        }
      } else {
        unknownOrigin += 1;
      }
    }

    const origins = [...originMap.values()].sort((a, b) => b.count - a.count);
    const teacher = classDoc.teacher_id;

    return res.status(200).json({
      class: {
        _id: classDoc._id,
        name: classDoc.name,
        academicYear: classDoc.academicYear,
        status: classDoc.status,
        createdAt: classDoc.createdAt,
      },
      teacher: teacher
        ? {
            firstname: teacher.firstname,
            surname: teacher.surname,
            patronymic: teacher.patronymic,
            email: teacher.email,
            phone: teacher.phone,
            subjects: teacher.subjects,
          }
        : null,
      students: students.map((s) => ({
        _id: s._id,
        firstname: s.firstname,
        surname: s.surname,
        patronymic: s.patronymic,
        birthDate: s.birthDate,
      })),
      origins,
      unknownOrigin,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при отриманні даних класу",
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

export const my_class = async (req, res) => {
  try {
    const { _id, role } = req.account;

    let classDoc = null;

    if (role === "teacher") {
      classDoc = await Class.findOne({ teacher_id: _id, status: "active" })
        .sort({ academicYear: -1 })
        .populate("teacher_id", "firstname surname patronymic subjects");
    } else {
      const student = await Student.findById(_id).select("classId");

      if (student?.classId) {
        classDoc = await Class.findById(student.classId).populate(
          "teacher_id",
          "firstname surname patronymic subjects",
        );
      }
    }

    if (!classDoc) {
      return res.status(200).json({ class: null, teacher: null, students: [] });
    }

    const studentFields =
      role === "teacher"
        ? "firstname surname patronymic email birthDate"
        : "firstname surname patronymic";

    const students = await Student.find({
      classId: classDoc._id,
      status: "active",
    }).select(studentFields);

    students.sort(byName);

    const teacher = classDoc.teacher_id;

    return res.status(200).json({
      class: {
        _id: classDoc._id,
        name: classDoc.name,
        academicYear: classDoc.academicYear,
        status: classDoc.status,
      },
      teacher: teacher
        ? {
            firstname: teacher.firstname,
            surname: teacher.surname,
            patronymic: teacher.patronymic,
            subjects: teacher.subjects,
          }
        : null,
      students,
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при отриманні класу",
      error: error.message,
    });
  }
};

const ARCHIVE_DB_SORTS = {
  name_asc: { academicYear: -1, name: 1, _id: 1 },
  name_desc: { academicYear: -1, name: -1, _id: 1 },
  year_asc: { academicYear: 1, name: 1, _id: 1 },
};

const ALLOWED_ARCHIVE_SORTS = [
  ...Object.keys(ARCHIVE_DB_SORTS),
  "students_desc",
  "students_asc",
];

const getArchivedStudentCounts = async (classIds) => {
  if (!classIds.length) return new Map();

  const counts = await Student.aggregate([
    {
      $match: {
        classHistory: {
          $elemMatch: {
            classId: { $in: classIds },
            reason: { $in: COMPLETED_REASONS },
          },
        },
      },
    },
    { $unwind: "$classHistory" },
    {
      $match: {
        "classHistory.classId": { $in: classIds },
        "classHistory.reason": { $in: COMPLETED_REASONS },
      },
    },
    {
      $group: {
        _id: {
          classId: "$classHistory.classId",
          studentId: "$_id",
        },
      },
    },
    {
      $group: {
        _id: "$_id.classId",
        count: { $sum: 1 },
      },
    },
  ]);

  return new Map(counts.map((c) => [String(c._id), c.count]));
};

const formatArchivedClass = (c, countMap) => ({
  _id: c._id,
  name: c.name,
  academicYear: c.academicYear,
  status: c.status,
  archivedAt: c.archivedAt,
  teacher_id: c.teacher_id ?? null,
  studentsCount: countMap.get(String(c._id)) ?? 0,
});

export const archived_classes = async (req, res) => {
  try {
    const canViewStudents =
      req.account.role === "admin" || req.account.role === "teacher";

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 15),
    );
    const rawAcademicYear =
      typeof req.query.academicYear === "string"
        ? req.query.academicYear.trim()
        : "";
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";
    const sortKey =
      typeof req.query.sort === "string" &&
      ALLOWED_ARCHIVE_SORTS.includes(req.query.sort)
        ? req.query.sort
        : "name_asc";

    const baseMatch = { status: "archived" };

    if (rawAcademicYear && rawAcademicYear !== "all") {
      if (!/^\d{4}\/\d{4}$/.test(rawAcademicYear)) {
        return res
          .status(400)
          .json({ message: "Некоректний формат навчального року" });
      }
      baseMatch.academicYear = rawAcademicYear;
    }

    const pipeline = [
      { $match: baseMatch },
      {
        $lookup: {
          from: Teacher.collection.name,
          localField: "teacher_id",
          foreignField: "_id",
          pipeline: [{ $project: { firstname: 1, surname: 1, patronymic: 1 } }],
          as: "teacherDoc",
        },
      },
      {
        $addFields: {
          teacher_id: {
            $ifNull: [{ $arrayElemAt: ["$teacherDoc", 0] }, null],
          },
        },
      },
      { $project: { teacherDoc: 0 } },
    ];

    if (search) {
      const tokens = normalizeLookalikes(search)
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 6);

      pipeline.push({
        $match: {
          $and: tokens.map((token) => {
            const regex = { $regex: escapeRegex(token), $options: "i" };
            return {
              $or: [
                { name: regex },
                { "teacher_id.surname": regex },
                { "teacher_id.firstname": regex },
                { "teacher_id.patronymic": regex },
              ],
            };
          }),
        },
      });
    }

    const yearsPromise = Class.distinct("academicYear", { status: "archived" });

    let total = 0;
    let totalPages = 1;
    let safePage = 1;
    let result = [];

    if (sortKey === "students_desc" || sortKey === "students_asc") {
      const matched = await Class.aggregate(pipeline);
      total = matched.length;
      totalPages = Math.max(1, Math.ceil(total / limit));
      safePage = Math.min(page, totalPages);
      const skip = (safePage - 1) * limit;

      if (total > 0) {
        const countMap = await getArchivedStudentCounts(
          matched.map((c) => c._id),
        );
        const direction = sortKey === "students_desc" ? -1 : 1;

        result = matched
          .map((c) => formatArchivedClass(c, countMap))
          .sort(
            (a, b) =>
              direction * (a.studentsCount - b.studentsCount) ||
              b.academicYear.localeCompare(a.academicYear) ||
              a.name.localeCompare(b.name, "uk", { numeric: true }) ||
              String(a._id).localeCompare(String(b._id)),
          )
          .slice(skip, skip + limit);
      }
    } else {
      const countResult = await Class.aggregate([
        ...pipeline,
        { $count: "total" },
      ]);
      total = countResult[0]?.total ?? 0;
      totalPages = Math.max(1, Math.ceil(total / limit));
      safePage = Math.min(page, totalPages);
      const skip = (safePage - 1) * limit;

      if (total > 0) {
        const pageClasses = await Class.aggregate([
          ...pipeline,
          { $sort: ARCHIVE_DB_SORTS[sortKey] },
          { $skip: skip },
          { $limit: limit },
        ]).collation({ locale: "uk", numericOrdering: true });

        const countMap = await getArchivedStudentCounts(
          pageClasses.map((c) => c._id),
        );
        result = pageClasses.map((c) => formatArchivedClass(c, countMap));
      }
    }

    const academicYears = (await yearsPromise)
      .filter(Boolean)
      .sort((a, b) => b.localeCompare(a));

    return res.status(200).json({
      canViewStudents,
      classes: result,
      academicYears,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при отриманні архіву класів",
      error: error.message,
    });
  }
};

export const archived_class_details = async (req, res) => {
  try {
    const { classId } = req.query;

    if (!mongoose.Types.ObjectId.isValid(classId)) {
      return res.status(400).json({ message: "Некоректний ID класу" });
    }

    const classDoc = await Class.findOne({
      _id: classId,
      status: "archived",
    }).select("name academicYear status archivedAt");

    if (!classDoc) {
      return res.status(404).json({ message: "Архівний клас не знайдено" });
    }

    const students = await Student.find({
      classHistory: {
        $elemMatch: {
          classId: classDoc._id,
          reason: { $in: COMPLETED_REASONS },
        },
      },
    })
      .select("firstname surname patronymic")
      .lean();

    students.sort(byName);

    return res.status(200).json({
      class: {
        _id: classDoc._id,
        name: classDoc.name,
        academicYear: classDoc.academicYear,
        status: classDoc.status,
        archivedAt: classDoc.archivedAt,
      },
      students: students.map((s) => ({
        _id: s._id,
        firstname: s.firstname,
        surname: s.surname,
        patronymic: s.patronymic,
      })),
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при отриманні складу архівного класу",
      error: error.message,
    });
  }
};

const toTimestamp = (value) => {
  const time = new Date(value).getTime();
  return Number.isNaN(time) ? 0 : time;
};

export const my_teaching_history = async (req, res) => {
  try {
    const { _id, role } = req.account;

    if (role !== "teacher") {
      return res.status(403).json({
        message: "Історія класного керівництва доступна лише вчителям",
      });
    }

    const teacherClasses = await Class.find({ teacher_id: _id })
      .select("name academicYear status archivedAt")
      .lean();

    if (teacherClasses.length === 0) {
      return res.status(200).json({ classes: [] });
    }

    const activeClassIds = [];
    const archivedClassIds = [];

    for (const c of teacherClasses) {
      if (c.status === "active") {
        activeClassIds.push(c._id);
      } else {
        archivedClassIds.push(c._id);
      }
    }

    const [activeStudents, archivedStudents] = await Promise.all([
      activeClassIds.length
        ? Student.find({
            classId: { $in: activeClassIds },
            status: "active",
          })
            .select("classId firstname surname patronymic")
            .lean()
        : [],
      archivedClassIds.length
        ? Student.find({
            "classHistory.classId": { $in: archivedClassIds },
          })
            .select("firstname surname patronymic classHistory")
            .lean()
        : [],
    ]);

    const studentsByClass = new Map();
    for (const s of activeStudents) {
      const key = String(s.classId);
      if (!studentsByClass.has(key)) {
        studentsByClass.set(key, []);
      }
      studentsByClass.get(key).push({
        _id: s._id,
        firstname: s.firstname,
        surname: s.surname,
        patronymic: s.patronymic,
        outcome: null,
      });
    }

    const archivedIdSet = new Set(archivedClassIds.map(String));
    const archivedByClass = new Map();

    for (const s of archivedStudents) {
      const history = Array.isArray(s.classHistory) ? s.classHistory : [];

      for (const entry of history) {
        const classKey = entry?.classId ? String(entry.classId) : "";
        if (!classKey || !archivedIdSet.has(classKey)) continue;

        if (!archivedByClass.has(classKey)) {
          archivedByClass.set(classKey, new Map());
        }

        const classStudentsMap = archivedByClass.get(classKey);
        const studentKey = String(s._id);
        const entryTime = toTimestamp(entry.leftAt);
        const existing = classStudentsMap.get(studentKey);

        if (!existing || entryTime >= existing.time) {
          classStudentsMap.set(studentKey, {
            time: entryTime,
            student: {
              _id: s._id,
              firstname: s.firstname,
              surname: s.surname,
              patronymic: s.patronymic,
              outcome: entry.reason ?? null,
            },
          });
        }
      }
    }

    for (const [classKey, classStudentsMap] of archivedByClass.entries()) {
      studentsByClass.set(
        classKey,
        [...classStudentsMap.values()].map((item) => item.student),
      );
    }
    teacherClasses.sort((a, b) => {
      const aActive = a.status === "active" ? 0 : 1;
      const bActive = b.status === "active" ? 0 : 1;
      if (aActive !== bActive) return aActive - bActive;

      const yearCompare = String(b.academicYear ?? "").localeCompare(
        String(a.academicYear ?? ""),
      );
      if (yearCompare !== 0) return yearCompare;

      return String(a.name ?? "").localeCompare(String(b.name ?? ""), "uk", {
        numeric: true,
      });
    });

    const classes = teacherClasses.map((c) => {
      const students = [...(studentsByClass.get(String(c._id)) ?? [])].sort(
        byName,
      );

      return {
        _id: c._id,
        name: c.name,
        academicYear: c.academicYear,
        status: c.status,
        archivedAt: c.archivedAt ?? null,
        students,
      };
    });

    return res.status(200).json({ classes });
  } catch (error) {
    console.error("my_teaching_history error:", error);
    return res.status(500).json({
      message: "Помилка при отриманні історії класного керівництва",
      error: error.message,
    });
  }
};

export default {
  create_class,
  classes_data,
  class_details,
  assign_teacher_to_class,
  my_class,
  archived_classes,
  archived_class_details,
  my_teaching_history,
};
