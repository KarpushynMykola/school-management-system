import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Class from "./models/Class.js";
import Student from "./models/Student.js";
import Teacher from "./models/Teacher.js";

const START_YEARS = [2022, 2023, 2024, 2025, 2026];
const PASSWORD = "Tt123456";
const GRADES = Array.from({ length: 11 }, (_, i) => i + 1);
const LETTERS = ["А", "Б"];

const MIN_BIRTH_YEAR = 2008;

const CLASSES_WITHOUT_TEACHER_LAST_YEAR = new Set(["4-Б", "9-Б"]);
const UNASSIGNED_STUDENTS = 3;

const FIRST_GRADE_INTAKE_BY_YEAR = {
  2023: [16, 19],
  2024: [15, 17],
  2025: [11, 20],
  2026: [13, 15],
};

const SURNAMES = [
  "Коваленко",
  "Бондаренко",
  "Ткаченко",
  "Кравченко",
  "Олійник",
  "Шевчук",
  "Поліщук",
  "Мельник",
  "Лисенко",
  "Савченко",
  "Руденко",
  "Мороз",
  "Петренко",
  "Клименко",
  "Гончаренко",
  "Павленко",
  "Левченко",
  "Сидоренко",
  "Мазур",
  "Іваненко",
  "Василенко",
  "Романенко",
  "Кузьменко",
  "Тарасенко",
  "Гриценко",
  "Демченко",
  "Марченко",
  "Федорченко",
  "Ковальчук",
  "Яременко",
];

const MALE_NAMES = [
  "Олександр",
  "Максим",
  "Артем",
  "Дмитро",
  "Денис",
  "Богдан",
  "Назар",
  "Владислав",
  "Тарас",
  "Іван",
  "Андрій",
  "Ярослав",
  "Матвій",
  "Данило",
  "Кирило",
  "Тимофій",
  "Роман",
  "Єгор",
  "Ілля",
  "Остап",
  "Марко",
  "Сергій",
  "Юрій",
  "Віктор",
  "Павло",
  "Олексій",
  "Микола",
  "Вадим",
  "Станіслав",
  "Михайло",
];

const MALE_PATRONYMICS = [
  "Олександрович",
  "Іванович",
  "Сергійович",
  "Андрійович",
  "Дмитрович",
  "Вікторович",
  "Володимирович",
  "Олегович",
  "Михайлович",
  "Миколайович",
  "Петрович",
  "Романович",
  "Тарасович",
  "Васильович",
  "Юрійович",
  "Богданович",
  "Павлович",
  "Ярославович",
  "Олексійович",
  "Анатолійович",
];

const FEMALE_NAMES = [
  "Софія",
  "Анна",
  "Марія",
  "Вікторія",
  "Дар'я",
  "Анастасія",
  "Поліна",
  "Єлизавета",
  "Вероніка",
  "Катерина",
  "Олександра",
  "Аліна",
  "Злата",
  "Мілана",
  "Валерія",
  "Діана",
  "Юлія",
  "Ірина",
  "Оксана",
  "Наталія",
  "Тетяна",
  "Ольга",
  "Христина",
  "Світлана",
  "Лариса",
  "Галина",
  "Богдана",
  "Яна",
  "Людмила",
  "Марта",
];

const FEMALE_PATRONYMICS = [
  "Олександрівна",
  "Іванівна",
  "Сергіївна",
  "Андріївна",
  "Дмитрівна",
  "Вікторівна",
  "Володимирівна",
  "Олегівна",
  "Михайлівна",
  "Миколаївна",
  "Петрівна",
  "Романівна",
  "Тарасівна",
  "Василівна",
  "Юріївна",
  "Богданівна",
  "Павлівна",
  "Ярославівна",
  "Олексіївна",
  "Анатоліївна",
];

const PRIMARY_SUBJECT_SETS = [
  ["Початкові класи"],
  ["Початкові класи", "Мистецтво"],
  ["Початкові класи", "Українська мова"],
];

const SENIOR_SUBJECT_SETS = [
  ["Математика", "Алгебра"],
  ["Українська мова", "Українська література"],
  ["Англійська мова"],
  ["Фізика", "Інформатика"],
  ["Історія України", "Всесвітня історія"],
  ["Біологія", "Географія"],
  ["Хімія"],
  ["Фізична культура"],
  ["Геометрія", "Математика"],
  ["Зарубіжна література", "Українська література"],
  ["Англійська мова", "Німецька мова"],
  ["Інформатика", "Астрономія"],
  ["Історія України", "Правознавство"],
  ["Біологія", "Хімія"],
];

const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const pick = (arr) => arr[randomInt(0, arr.length - 1)];

const formatAcademicYear = (startYear) => `${startYear}/${startYear + 1}`;

const generatePerson = () => {
  const isMale = Math.random() < 0.5;
  return {
    surname: pick(SURNAMES),
    firstname: pick(isMale ? MALE_NAMES : FEMALE_NAMES),
    patronymic: pick(isMale ? MALE_PATRONYMICS : FEMALE_PATRONYMICS),
  };
};

const randomBirthDate = (grade, startYear) => {
  const naturalYear = startYear - 5 - grade - randomInt(0, 1);
  const year = Math.max(MIN_BIRTH_YEAR, naturalYear);
  const month = randomInt(0, 11);
  const day = randomInt(1, 28);
  return new Date(Date.UTC(year, month, day));
};

const formatPhone = (index) =>
  `+38067${String(1000000 + index * 137).slice(0, 7)}`;

const initialGradeSizeRange = (grade) => {
  if (grade >= 8) return [23, 26];
  if (grade >= 4) return [20, 23];
  return [17, 20];
};

const midYearEventDate = (startYear, isLastYear) => {
  if (isLastYear) {
    return new Date(startYear, randomInt(9, 11), randomInt(1, 20), 10, 0, 0);
  }
  const inNextCalendarYear = Math.random() < 0.5;
  return inNextCalendarYear
    ? new Date(startYear + 1, randomInt(0, 3), randomInt(5, 25), 10, 0, 0)
    : new Date(startYear, randomInt(9, 11), randomInt(5, 25), 10, 0, 0);
};

async function seed() {
  if (process.env.NODE_ENV === "production") {
    console.error("Seed скасовано: NODE_ENV=production");
    process.exit(1);
  }

  const mongoUri = process.env.MONGO_URL || process.env.MONGODB_URL;
  if (!mongoUri) {
    console.error("Не знайдено MONGO_URL (або MONGODB_URL) у змінних оточення");
    process.exit(1);
  }

  await mongoose.connect(mongoUri);
  console.log("Підключено до MongoDB");

  try {
    await Promise.all([
      Class.deleteMany({}),
      Student.deleteMany({}),
      Teacher.deleteMany({}),
    ]);

    const hashedPassword = await bcrypt.hash(PASSWORD, 10);
    const lastYearIndex = START_YEARS.length - 1;
    const cohorts = [];
    for (const letter of LETTERS) {
      for (let offset = 0; offset < 4; offset += 1) {
        const lastYearGrade = ((offset + lastYearIndex) % 4) + 1;
        const lastYearClassName = `${lastYearGrade}-${letter}`;
        cohorts.push({
          type: "primary",
          letter,
          offset,
          lastYearClassName,
          leavesBeforeLastYear:
            CLASSES_WITHOUT_TEACHER_LAST_YEAR.has(lastYearClassName),
        });
      }
    }
    for (const letter of LETTERS) {
      for (let offset = 0; offset < 7; offset += 1) {
        const lastYearGrade = ((offset + lastYearIndex) % 7) + 5;
        const lastYearClassName = `${lastYearGrade}-${letter}`;
        cohorts.push({
          type: "senior",
          letter,
          offset,
          lastYearClassName,
          leavesBeforeLastYear:
            CLASSES_WITHOUT_TEACHER_LAST_YEAR.has(lastYearClassName),
        });
      }
    }

    const activeCohorts = cohorts.filter((c) => !c.leavesBeforeLastYear); // 20
    const retiringCohorts = cohorts.filter((c) => c.leavesBeforeLastYear); // 2 (4-Б, 9-Б)

    const teacherDocs = [];
    const cohortTeacherId = new Map();

    // Директор
    const adminCreatedAt = new Date(2022, 7, 1, 9, 0, 0);
    teacherDocs.push({
      _id: new mongoose.Types.ObjectId(),
      ...generatePerson(),
      email: "admin@school.ua",
      password: hashedPassword,
      phone: formatPhone(0),
      subjects: [],
      role: "admin",
      status: "active",
      createdAt: adminCreatedAt,
      updatedAt: adminCreatedAt,
    });

    let teacherNumber = 1;
    let primarySubjectIdx = 0;
    let seniorSubjectIdx = 0;

    for (const cohort of activeCohorts) {
      const id = new mongoose.Types.ObjectId();
      const createdAt = new Date(2022, 7, randomInt(10, 25), 9, 0, 0);
      const subjects =
        cohort.type === "primary"
          ? PRIMARY_SUBJECT_SETS[
              primarySubjectIdx++ % PRIMARY_SUBJECT_SETS.length
            ]
          : SENIOR_SUBJECT_SETS[
              seniorSubjectIdx++ % SENIOR_SUBJECT_SETS.length
            ];

      teacherDocs.push({
        _id: id,
        ...generatePerson(),
        email: `teacher${teacherNumber}@school.ua`,
        password: hashedPassword,
        phone: formatPhone(teacherNumber),
        subjects,
        role: "teacher",
        status: "active",
        createdAt,
        updatedAt: createdAt,
      });

      cohortTeacherId.set(cohort, id);
      teacherNumber += 1;
    }

    const freeTeacherSpecs = [
      {
        phone: formatPhone(teacherNumber),
        subjects: ["Англійська мова", "Зарубіжна література"],
        createdAt: new Date(2025, 7, 25, 9, 0, 0),
      },
      {
        phone: "",
        subjects: ["Фізична культура"],
        createdAt: new Date(2026, 7, 20, 9, 0, 0),
      },
      {
        phone: formatPhone(teacherNumber + 2),
        subjects: [],
        createdAt: new Date(2026, 8, 2, 9, 0, 0),
      },
    ];

    for (const spec of freeTeacherSpecs) {
      teacherDocs.push({
        _id: new mongoose.Types.ObjectId(),
        ...generatePerson(),
        email: `teacher${teacherNumber}@school.ua`,
        password: hashedPassword,
        phone: spec.phone,
        subjects: spec.subjects,
        role: "teacher",
        status: "active",
        createdAt: spec.createdAt,
        updatedAt: spec.createdAt,
      });
      teacherNumber += 1;
    }

    for (const cohort of retiringCohorts) {
      const id = new mongoose.Types.ObjectId();
      const createdAt = new Date(2022, 7, randomInt(10, 25), 9, 0, 0);
      const updatedAt = new Date(2026, 6, 1, 12, 0, 0);
      const subjects =
        cohort.type === "primary"
          ? ["Початкові класи"]
          : ["Фізика", "Математика"];

      teacherDocs.push({
        _id: id,
        ...generatePerson(),
        email: `teacher${teacherNumber}@school.ua`,
        password: hashedPassword,
        phone: formatPhone(teacherNumber),
        subjects,
        role: "teacher",
        status: "inactive",
        createdAt,
        updatedAt,
      });

      cohortTeacherId.set(cohort, id);
      teacherNumber += 1;
    }

    const classDocs = [];
    const classMapsByYear = [];

    for (let y = 0; y < START_YEARS.length; y += 1) {
      const startYear = START_YEARS[y];
      const academicYear = formatAcademicYear(startYear);
      const isLastYear = y === lastYearIndex;
      const yearMap = new Map();

      const teacherForClassName = new Map();
      for (const cohort of cohorts) {
        const grade =
          cohort.type === "primary"
            ? ((cohort.offset + y) % 4) + 1
            : ((cohort.offset + y) % 7) + 5;
        const className = `${grade}-${cohort.letter}`;

        if (isLastYear && cohort.leavesBeforeLastYear) {
          teacherForClassName.set(className, null);
        } else {
          teacherForClassName.set(className, cohortTeacherId.get(cohort));
        }
      }

      for (const grade of GRADES) {
        for (const letter of LETTERS) {
          const name = `${grade}-${letter}`;
          const cls = {
            _id: new mongoose.Types.ObjectId(),
            name,
            academicYear,
            teacher_id: teacherForClassName.get(name) ?? null,
            status: isLastYear ? "active" : "archived",
            archivedAt: isLastYear
              ? null
              : new Date(startYear + 1, 5, 15, 12, 0, 0),
            createdAt: new Date(startYear, 7, 25, 9, 0, 0),
          };
          classDocs.push(cls);
          yearMap.set(name, cls);
        }
      }

      classMapsByYear.push(yearMap);
    }

    const allStudents = [];
    let currentEnrolled = [];

    const createStudentInClass = (grade, letter, cls, startYear, createdAt) => {
      const doc = {
        _id: new mongoose.Types.ObjectId(),
        ...generatePerson(),
        email: "",
        password: hashedPassword,
        birthDate: randomBirthDate(grade, startYear),
        classId: cls._id,
        classHistory: [],
        role: "student",
        status: "active",
        createdAt,
        updatedAt: createdAt,
      };
      allStudents.push(doc);
      return { doc, grade, letter };
    };

    const yearlySummary = [];

    for (let y = 0; y < START_YEARS.length; y += 1) {
      const startYear = START_YEARS[y];
      const academicYear = formatAcademicYear(startYear);
      const isLastYear = y === lastYearIndex;
      const yearMap = classMapsByYear[y];

      if (y === 0) {
        const baseCreatedAt = new Date(startYear, 7, 28, 9, 0, 0);
        for (const grade of GRADES) {
          const [minSize, maxSize] = initialGradeSizeRange(grade);
          for (const letter of LETTERS) {
            const cls = yearMap.get(`${grade}-${letter}`);
            const count = randomInt(minSize, maxSize);
            for (let i = 0; i < count; i += 1) {
              currentEnrolled.push(
                createStudentInClass(
                  grade,
                  letter,
                  cls,
                  startYear,
                  baseCreatedAt,
                ),
              );
            }
          }
        }
      } else {
        const [minIntake, maxIntake] = FIRST_GRADE_INTAKE_BY_YEAR[startYear];
        const intakeCreatedAt = new Date(startYear, 7, 28, 9, 0, 0);
        for (const letter of LETTERS) {
          const cls = yearMap.get(`1-${letter}`);
          const count = randomInt(minIntake, maxIntake);
          for (let i = 0; i < count; i += 1) {
            currentEnrolled.push(
              createStudentInClass(1, letter, cls, startYear, intakeCreatedAt),
            );
          }
        }

        // 2 новенькі учні в середні класи (для «Без попереднього класу» в деталях класу)
        for (let n = 0; n < 2; n += 1) {
          const grade = randomInt(3, 9);
          const letter = pick(LETTERS);
          const cls = yearMap.get(`${grade}-${letter}`);
          const joinedAt = new Date(startYear, 8, randomInt(2, 20), 10, 0, 0);
          currentEnrolled.push(
            createStudentInClass(grade, letter, cls, startYear, joinedAt),
          );
        }
      }

      const transferGrades = y % 2 === 0 ? [5, 7, 9] : [4, 6, 8];
      for (const grade of transferGrades) {
        const candidates = currentEnrolled.filter(
          (entry) => entry.grade === grade && entry.letter === "Б",
        );
        if (candidates.length <= 5) continue;

        const targetEntry = pick(candidates);
        const fromCls = yearMap.get(`${grade}-Б`);
        const toCls = yearMap.get(`${grade}-А`);
        const transferDate = midYearEventDate(startYear, isLastYear);

        targetEntry.doc.classHistory.push({
          classId: fromCls._id,
          name: fromCls.name,
          academicYear,
          leftAt: transferDate,
          reason: "transferred",
        });
        targetEntry.doc.classId = toCls._id;
        targetEntry.doc.updatedAt = transferDate;
        targetEntry.letter = "А";
      }

      const leaveGrades = isLastYear ? [6, 8, 10] : [3, 6, 8, 10];
      const leftSet = new Set();
      for (const grade of leaveGrades) {
        const letter = pick(LETTERS);
        const candidates = currentEnrolled.filter(
          (entry) =>
            !leftSet.has(entry) &&
            entry.grade === grade &&
            entry.letter === letter,
        );
        if (candidates.length <= 5) continue;

        const leaver = pick(candidates);
        const fromCls = yearMap.get(`${leaver.grade}-${leaver.letter}`);
        const leftDate = midYearEventDate(startYear, isLastYear);

        leaver.doc.classHistory.push({
          classId: fromCls._id,
          name: fromCls.name,
          academicYear,
          leftAt: leftDate,
          reason: "left",
        });
        leaver.doc.classId = null;
        leaver.doc.status = "left";
        leaver.doc.updatedAt = leftDate;
        leftSet.add(leaver);
      }

      if (leftSet.size > 0) {
        currentEnrolled = currentEnrolled.filter(
          (entry) => !leftSet.has(entry),
        );
      }

      yearlySummary.push({
        academicYear,
        studentsCount: currentEnrolled.length,
        isActive: isLastYear,
      });

      if (!isLastYear) {
        const endDate = new Date(startYear + 1, 5, 15, 12, 0, 0);
        const nextYearMap = classMapsByYear[y + 1];
        const nextEnrolled = [];

        for (const entry of currentEnrolled) {
          const currentCls = yearMap.get(`${entry.grade}-${entry.letter}`);

          if (entry.grade === 11) {
            entry.doc.status = "graduated";
            entry.doc.classHistory.push({
              classId: currentCls._id,
              name: currentCls.name,
              academicYear,
              leftAt: endDate,
              reason: "graduated",
            });
            entry.doc.updatedAt = endDate;
          } else {
            const nextGrade = entry.grade + 1;
            const nextCls = nextYearMap.get(`${nextGrade}-${entry.letter}`);

            entry.doc.classHistory.push({
              classId: currentCls._id,
              name: currentCls.name,
              academicYear,
              leftAt: endDate,
              reason: "promoted",
            });
            entry.doc.classId = nextCls._id;
            entry.doc.updatedAt = endDate;

            nextEnrolled.push({
              doc: entry.doc,
              grade: nextGrade,
              letter: entry.letter,
            });
          }
        }

        currentEnrolled = nextEnrolled;
      }
    }

    for (let i = 0; i < UNASSIGNED_STUDENTS; i += 1) {
      const createdAt = new Date(2026, 10, 10 + i * 5, 11, 0, 0);
      allStudents.push({
        _id: new mongoose.Types.ObjectId(),
        ...generatePerson(),
        email: "",
        password: hashedPassword,
        birthDate: randomBirthDate(randomInt(2, 9), 2026),
        classId: null,
        classHistory: [],
        role: "student",
        status: "active",
        createdAt,
        updatedAt: createdAt,
      });
    }

    const activeStudents = allStudents
      .filter((s) => s.status === "active")
      .sort((a, b) => b.classHistory.length - a.classHistory.length);
    const graduatedStudents = allStudents.filter(
      (s) => s.status === "graduated",
    );
    const leftStudents = allStudents.filter((s) => s.status === "left");

    const orderedStudents = [
      ...activeStudents,
      ...graduatedStudents,
      ...leftStudents,
    ];
    orderedStudents.forEach((student, index) => {
      student.email = `student${index + 1}@school.ua`;
    });

    await Teacher.insertMany(teacherDocs);
    await Class.insertMany(classDocs);
    await Student.insertMany(orderedStudents);

    const activeClassesCount = classDocs.filter(
      (c) => c.status === "active",
    ).length;
    const archivedClassesCount = classDocs.length - activeClassesCount;
    const totalTeachers = teacherDocs.length - 1; // без адміна

    console.log("\n=== Базу успішно заповнено (5 навчальних років) ===");
    console.log(
      `Класів: ${classDocs.length} (активних: ${activeClassesCount}, архівних: ${archivedClassesCount})`,
    );
    console.log(
      `Учителів: ${totalTeachers} (активних із класом: ${activeCohorts.length}, вільних активних: ${freeTeacherSpecs.length}, неактивних з архівом: ${retiringCohorts.length})`,
    );
    console.log(
      `Учнів: ${orderedStudents.length} (активних: ${activeStudents.length}, випускників: ${graduatedStudents.length}, вибулих: ${leftStudents.length})`,
    );

    console.log("\nДинаміка учнів по навчальних роках:");
    yearlySummary.forEach((row, idx) => {
      const prev = idx > 0 ? yearlySummary[idx - 1].studentsCount : null;
      const delta = prev !== null ? row.studentsCount - prev : null;
      const deltaText =
        delta === null ? "" : ` (${delta >= 0 ? `+${delta}` : delta})`;
      console.log(
        `  ${row.academicYear}${row.isActive ? " [активний]" : " [архів]  "}: ${row.studentsCount} учнів${deltaText}`,
      );
    });

    console.log(`\nТестові акаунти (пароль для всіх: ${PASSWORD}):`);
    console.log("  Адмін:                      admin@school.ua");
    console.log(
      `  Вчителі з 5-річною історією: teacher1@school.ua .. teacher${activeCohorts.length}@school.ua`,
    );
    console.log(
      `  Вільні активні вчителі:      teacher${activeCohorts.length + 1}@school.ua .. teacher${activeCohorts.length + freeTeacherSpecs.length}@school.ua`,
    );
    console.log(
      `  Неактивні вчителі (з арх.):  teacher${totalTeachers - retiringCohorts.length + 1}@school.ua .. teacher${totalTeachers}@school.ua`,
    );
    console.log(
      `  Активні учні (з історією):   student1@school.ua .. student${activeStudents.length}@school.ua`,
    );
    console.log(
      `  Випускники:                  student${activeStudents.length + 1}@school.ua .. student${activeStudents.length + graduatedStudents.length}@school.ua`,
    );
    console.log(
      `  Вибулі:                      student${activeStudents.length + graduatedStudents.length + 1}@school.ua .. student${orderedStudents.length}@school.ua`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error("Помилка seed:", error);
  process.exit(1);
});
