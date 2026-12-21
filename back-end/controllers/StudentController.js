import mongoose from "mongoose";
import Student from "../models/Student.js";
import Class from "../models/Class.js";

const ALLOWED_STATUSES = ["active", "graduated", "left"];

const SORT_OPTIONS = {
  name_asc: { surname: 1, firstname: 1, patronymic: 1, _id: 1 },
  name_desc: { surname: -1, firstname: -1, patronymic: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
  youngest: { birthDate: -1, surname: 1, firstname: 1, _id: 1 },
  oldest: { birthDate: 1, surname: 1, firstname: 1, _id: 1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const students_data = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 15),
    );
    const status = ALLOWED_STATUSES.includes(req.query.status)
      ? req.query.status
      : "all";
    const rawClassId =
      typeof req.query.classId === "string" ? req.query.classId.trim() : "";
    const search =
      typeof req.query.search === "string"
        ? req.query.search.trim().slice(0, 100)
        : "";
    const sortKey =
      typeof req.query.sort === "string" &&
      Object.hasOwn(SORT_OPTIONS, req.query.sort)
        ? req.query.sort
        : "name_asc";

    const baseFilter = {};

    if (rawClassId === "none") {
      baseFilter.classId = null;
    } else if (rawClassId && rawClassId !== "all") {
      if (!mongoose.Types.ObjectId.isValid(rawClassId)) {
        return res.status(400).json({ message: "Некоректний ID класу" });
      }
      baseFilter.classId = new mongoose.Types.ObjectId(rawClassId);
    }

    if (search) {
      const tokens = search.split(/\s+/).filter(Boolean).slice(0, 6);
      baseFilter.$and = tokens.map((token) => {
        const regex = { $regex: escapeRegex(token), $options: "i" };
        return {
          $or: [
            { surname: regex },
            { firstname: regex },
            { patronymic: regex },
            { email: regex },
          ],
        };
      });
    }

    const filter = status === "all" ? baseFilter : { ...baseFilter, status };

    const countPipeline = [];
    if (Object.keys(baseFilter).length > 0) {
      countPipeline.push({ $match: baseFilter });
    }
    countPipeline.push({ $group: { _id: "$status", count: { $sum: 1 } } });

    const rawCounts = await Student.aggregate(countPipeline);

    const counts = { all: 0, active: 0, graduated: 0, left: 0 };
    for (const item of rawCounts) {
      if (item._id in counts) {
        counts[item._id] = item.count;
      }
      counts.all += item.count;
    }

    const total = status === "all" ? counts.all : counts[status];
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const skip = (safePage - 1) * limit;

    const students = await Student.find(filter)
      .select("-password")
      .populate("classId", "name academicYear status")
      .collation({ locale: "uk" })
      .sort(SORT_OPTIONS[sortKey])
      .skip(skip)
      .limit(limit)
      .lean();

    return res.status(200).json({
      students,
      pagination: {
        page: safePage,
        limit,
        total,
        totalPages,
      },
      counts,
    });
  } catch (error) {
    return res.status(500).json({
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

    const student = await Student.findById(studentId).select("classId status");
    if (!student) {
      return res.status(404).json({ message: "Учня не знайдено" });
    }

    if (student.status !== "active") {
      return res.status(400).json({
        message: "Змінювати клас можна лише активному учню",
      });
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

      if (targetClass.status !== "active") {
        return res.status(400).json({
          message: "Не можна зарахувати учня до закритого класу",
        });
      }

      targetClassId = targetClass._id;
    }

    const update = { $set: { classId: targetClassId } };
    const previousId = student.classId ? String(student.classId) : null;
    const nextId = targetClassId ? String(targetClassId) : null;

    if (previousId && previousId !== nextId) {
      const previousClass =
        await Class.findById(previousId).select("name academicYear");

      if (previousClass) {
        update.$push = {
          classHistory: {
            classId: previousClass._id,
            name: previousClass.name,
            academicYear: previousClass.academicYear,
            leftAt: new Date(),
            reason: nextId ? "transferred" : "removed",
          },
        };
      }
    }

    const updatedStudent = await Student.findByIdAndUpdate(studentId, update, {
      new: true,
      runValidators: true,
    }).populate("classId", "name academicYear status");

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

export const update_student_status = async (req, res) => {
  try {
    const { studentId, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(studentId)) {
      return res.status(400).json({ message: "Некоректний ID учня" });
    }

    if (status === "graduated") {
      return res.status(400).json({
        message:
          "Статус «Випущений» встановлюється лише під час переходу на новий навчальний рік",
      });
    }

    if (!["active", "left"].includes(status)) {
      return res.status(400).json({ message: "Некоректний статус" });
    }

    const student = await Student.findById(studentId).select("classId status");
    if (!student) {
      return res.status(404).json({ message: "Учня не знайдено" });
    }

    if (student.status === "graduated") {
      return res
        .status(400)
        .json({ message: "Статус випускника змінювати не можна" });
    }

    if (student.status === status) {
      return res.status(200).json({ message: "Статус не змінено" });
    }

    if (status === "left") {
      const update = { $set: { status: "left", classId: null } };

      if (student.classId) {
        const previousClass = await Class.findById(student.classId).select(
          "name academicYear",
        );

        if (previousClass) {
          update.$push = {
            classHistory: {
              classId: previousClass._id,
              name: previousClass.name,
              academicYear: previousClass.academicYear,
              leftAt: new Date(),
              reason: "left",
            },
          };
        }
      }

      await Student.updateOne({ _id: student._id }, update);

      return res.status(200).json({
        message: "Учня позначено як такого, що вибув, і знято з класу",
      });
    }

    await Student.updateOne(
      { _id: student._id },
      { $set: { status: "active" } },
    );

    return res.status(200).json({
      message: "Учня повернуто до активних. Призначте йому клас",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при зміні статусу учня",
      error: error.message,
    });
  }
};

export const my_history = async (req, res) => {
  try {
    const student = await Student.findById(req.account._id)
      .select("classId classHistory")
      .populate("classId", "name academicYear status");

    if (!student) {
      return res.status(404).json({ message: "Учня не знайдено" });
    }

    const history = [...(student.classHistory ?? [])]
      .sort((a, b) => new Date(b.leftAt) - new Date(a.leftAt))
      .map((entry) => ({
        name: entry.name,
        academicYear: entry.academicYear,
        leftAt: entry.leftAt,
        reason: entry.reason,
      }));

    const currentClass =
      student.classId && typeof student.classId === "object"
        ? {
            name: student.classId.name,
            academicYear: student.classId.academicYear,
          }
        : null;

    return res.status(200).json({ currentClass, history });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при отриманні історії навчання",
      error: error.message,
    });
  }
};

export default {
  students_data,
  assign_student_to_class,
  update_student_status,
  my_history,
};
