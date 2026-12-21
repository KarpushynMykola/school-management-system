import Class from "../models/Class.js";
import Student from "../models/Student.js";

const YEAR_REGEX = /^(\d{4})\/(\d{4})$/;
const NAME_REGEX = /^(\d{1,2})(.*)$/;
const LAST_GRADE = 11;

const httpError = (status, message) => {
  const error = new Error(message);
  error.status = status;
  return error;
};

const parseYear = (year) => {
  const match = YEAR_REGEX.exec(year ?? "");
  if (!match) return null;

  const start = Number(match[1]);
  const end = Number(match[2]);

  if (end !== start + 1) return null;

  return { start, end };
};

const byClassName = (a, b) =>
  a.name.localeCompare(b.name, "uk", { numeric: true });

const buildPlan = async (targetYear) => {
  const parsed = parseYear(targetYear);

  if (!parsed) {
    throw httpError(
      400,
      "Некоректний навчальний рік. Очікується формат 2027/2028 (послідовні роки)",
    );
  }

  const sourceYear = `${parsed.start - 1}/${parsed.end - 1}`;

  const [sourceClasses, staleClasses] = await Promise.all([
    Class.find({ status: "active", academicYear: sourceYear }),
    Class.find({
      status: "active",
      academicYear: { $nin: [sourceYear, targetYear] },
    }).select("name academicYear"),
  ]);

  const blockers = [];

  if (sourceClasses.length === 0) {
    blockers.push(`Немає активних класів за ${sourceYear}, переводити нічого`);
  }

  if (staleClasses.length > 0) {
    const list = staleClasses
      .slice(0, 10)
      .map((c) => `${c.name} (${c.academicYear})`)
      .join(", ");

    blockers.push(
      `Є активні класи за інші навчальні роки: ${list}. Закрийте їх або обробіть окремо, бо пропускати роки не можна`,
    );
  }

  const counts = await Student.aggregate([
    {
      $match: {
        classId: { $in: sourceClasses.map((c) => c._id) },
        status: "active",
      },
    },
    { $group: { _id: "$classId", count: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [String(c._id), c.count]));

  const items = sourceClasses.map((cls) => {
    const match = NAME_REGEX.exec(cls.name);
    const grade = match ? Number(match[1]) : null;

    const base = {
      classId: cls._id,
      name: cls.name,
      studentsCount: countMap.get(String(cls._id)) ?? 0,
    };

    if (grade === null || grade < 1 || grade > LAST_GRADE) {
      return {
        ...base,
        action: "manual",
        targetName: null,
        reason:
          "Назву класу не вдалося розпізнати (очікується число від 1 до 11 і літера)",
      };
    }

    if (grade === LAST_GRADE) {
      return { ...base, action: "graduate", targetName: null };
    }

    return {
      ...base,
      action: "promote",
      targetName: `${grade + 1}${match[2]}`,
    };
  });

  items.sort(byClassName);

  const targetNames = items
    .filter((i) => i.targetName)
    .map((i) => i.targetName);
  const existingTargets = await Class.find({
    academicYear: targetYear,
    name: { $in: targetNames },
  }).select("name");
  const existingNames = new Set(existingTargets.map((c) => c.name));

  items.forEach((item) => {
    if (item.targetName) {
      item.targetExists = existingNames.has(item.targetName);
    }
  });

  const totals = {
    promote: items.filter((i) => i.action === "promote").length,
    graduate: items.filter((i) => i.action === "graduate").length,
    manual: items.filter((i) => i.action === "manual").length,
    students: items
      .filter((i) => i.action !== "manual")
      .reduce((sum, i) => sum + i.studentsCount, 0),
  };

  return { sourceYear, targetYear, items, totals, blockers };
};

// Знаходить клас або створює; безпечно при повторному запуску й гонці запитів
const findOrCreateClass = async (name, academicYear) => {
  const existing = await Class.findOne({ name, academicYear });
  if (existing) return { target: existing, created: false };

  try {
    const target = await Class.create({ name, academicYear });
    return { target, created: true };
  } catch (error) {
    if (error.code === 11000) {
      const target = await Class.findOne({ name, academicYear });
      return { target, created: false };
    }
    throw error;
  }
};

export const new_year_preview = async (req, res) => {
  try {
    const plan = await buildPlan(req.query.academicYear);
    return res.status(200).json(plan);
  } catch (error) {
    return res.status(error.status ?? 500).json({
      message: error.status
        ? error.message
        : "Помилка при формуванні плану переходу",
      error: error.status ? undefined : error.message,
    });
  }
};

export const new_year_apply = async (req, res) => {
  try {
    const plan = await buildPlan(req.body?.academicYear);

    if (plan.blockers.length > 0) {
      return res
        .status(409)
        .json({ message: plan.blockers[0], blockers: plan.blockers });
    }

    const now = new Date();
    const result = {
      promotedClasses: 0,
      graduatedClasses: 0,
      studentsMoved: 0,
      studentsGraduated: 0,
      classesCreated: 0,
      skippedClasses: plan.totals.manual,
    };

    // Кожен клас обробляється трьома кроками, і кожен крок безпечно повторюється:
    // якщо процес обірветься, повторний запуск доробить решту без дублікатів
    for (const item of plan.items) {
      if (item.action === "manual") continue;

      const historyEntry = (reason) => ({
        classId: item.classId,
        name: item.name,
        academicYear: plan.sourceYear,
        leftAt: now,
        reason,
      });

      if (item.action === "promote") {
        const { target, created } = await findOrCreateClass(
          item.targetName,
          plan.targetYear,
        );
        if (created) result.classesCreated += 1;

        const moved = await Student.updateMany(
          { classId: item.classId, status: "active" },
          {
            $set: { classId: target._id },
            $push: { classHistory: historyEntry("promoted") },
          },
        );

        result.studentsMoved += moved.modifiedCount;
        result.promotedClasses += 1;
      } else {
        // Випуск: classId лишається на закритому класі, щоб було видно, де навчався
        const graduated = await Student.updateMany(
          { classId: item.classId, status: "active" },
          {
            $set: { status: "graduated" },
            $push: { classHistory: historyEntry("graduated") },
          },
        );

        result.studentsGraduated += graduated.modifiedCount;
        result.graduatedClasses += 1;
      }

      await Class.updateOne(
        { _id: item.classId },
        { status: "archived", archivedAt: now },
      );
    }

    const parts = [
      `Переведено класів: ${result.promotedClasses} (учнів: ${result.studentsMoved})`,
      `випущено класів: ${result.graduatedClasses} (учнів: ${result.studentsGraduated})`,
      `створено нових класів: ${result.classesCreated}`,
    ];
    if (result.skippedClasses > 0) {
      parts.push(`пропущено для ручної обробки: ${result.skippedClasses}`);
    }

    return res.status(200).json({
      message: `Перехід на ${plan.targetYear} виконано. ${parts.join(", ")}.`,
      result,
    });
  } catch (error) {
    return res.status(error.status ?? 500).json({
      message: error.status
        ? error.message
        : "Помилка при виконанні переходу на новий навчальний рік",
      error: error.status ? undefined : error.message,
    });
  }
};

export default {
  new_year_preview,
  new_year_apply,
};
