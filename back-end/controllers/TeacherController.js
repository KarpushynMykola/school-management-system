import mongoose from "mongoose";
import Teacher from "../models/Teacher.js";
import Class from "../models/Class.js";

const ALLOWED_STATUSES = ["active", "inactive"];
const ALLOWED_LEADERSHIP = ["assigned", "free"];

const SORT_OPTIONS = {
  name_asc: { surname: 1, firstname: 1, patronymic: 1, _id: 1 },
  name_desc: { surname: -1, firstname: -1, patronymic: -1, _id: -1 },
  newest: { createdAt: -1, _id: -1 },
};

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const teacher_data = async (req, res) => {
  try {
    const hasPagination =
      req.query.page !== undefined ||
      req.query.limit !== undefined ||
      req.query.status !== undefined ||
      req.query.search !== undefined ||
      req.query.leadership !== undefined ||
      req.query.sort !== undefined;

    // Для сумісності з ClassListPage (там очікується масив усіх вчителів)
    if (!hasPagination) {
      const teachers = await Teacher.find({})
        .select("-password")
        .populate({
          path: "classes",
          select: "name academicYear status",
          options: { sort: { academicYear: -1, name: 1 } },
        })
        .collation({ locale: "uk" })
        .sort({ surname: 1, firstname: 1, patronymic: 1 })
        .lean();

      return res.status(200).json(teachers);
    }

    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 15),
    );
    const status = ALLOWED_STATUSES.includes(req.query.status)
      ? req.query.status
      : "all";
    const leadership = ALLOWED_LEADERSHIP.includes(req.query.leadership)
      ? req.query.leadership
      : "all";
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

    if (leadership !== "all") {
      const busyTeacherIds = await Class.distinct("teacher_id", {
        status: "active",
        teacher_id: { $ne: null },
      });

      baseFilter._id =
        leadership === "assigned"
          ? { $in: busyTeacherIds }
          : { $nin: busyTeacherIds };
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
            { phone: regex },
            { subjects: regex },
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

    const rawCounts = await Teacher.aggregate(countPipeline);

    const counts = { all: 0, active: 0, inactive: 0 };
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

    const teachers = await Teacher.find(filter)
      .select("-password")
      .populate({
        path: "classes",
        select: "name academicYear status",
        options: { sort: { academicYear: -1, name: 1 } },
      })
      .collation({ locale: "uk" })
      .sort(SORT_OPTIONS[sortKey])
      .skip(skip)
      .limit(limit)
      .lean();

    return res.status(200).json({
      teachers,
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

export const update_teacher_status = async (req, res) => {
  try {
    const { teacherId, status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(teacherId)) {
      return res.status(400).json({ message: "Некоректний ID вчителя" });
    }

    if (!["active", "inactive"].includes(status)) {
      return res.status(400).json({ message: "Некоректний статус" });
    }

    const teacher = await Teacher.findById(teacherId).select("role status");
    if (!teacher) {
      return res.status(404).json({ message: "Вчителя не знайдено" });
    }

    if (teacher.role === "admin") {
      return res
        .status(403)
        .json({ message: "Статус директора змінювати не можна" });
    }

    if (teacher.status === status) {
      return res.status(200).json({ message: "Статус не змінено" });
    }

    await Teacher.updateOne({ _id: teacher._id }, { status });

    if (status === "active") {
      return res.status(200).json({ message: "Вчителя активовано" });
    }

    const unassigned = await Class.updateMany(
      { teacher_id: teacher._id, status: "active" },
      { teacher_id: null },
    );

    return res.status(200).json({
      message:
        unassigned.modifiedCount > 0
          ? `Вчителя деактивовано. Знято з керівництва класами: ${unassigned.modifiedCount}`
          : "Вчителя деактивовано",
    });
  } catch (error) {
    return res.status(500).json({
      message: "Помилка при зміні статусу вчителя",
      error: error.message,
    });
  }
};

export default {
  teacher_data,
  update_teacher_status,
};
