import "dotenv/config";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Class from "./models/Class.js";
import Student from "./models/Student.js";
import Teacher from "./models/Teacher.js";

const ACADEMIC_YEAR = "2026/2027";
const PASSWORD = "Tt123456";
const GRADES = Array.from({ length: 11 }, (_, i) => i + 1);
const LETTERS = ["А", "Б"];
const MIN_STUDENTS = 11;
const MAX_STUDENTS = 19;

const CLASSES_WITHOUT_TEACHER = new Set(["4-Б", "9-Б"]);
const FREE_ACTIVE_TEACHERS = 3;
const INACTIVE_TEACHERS = 2;
const UNASSIGNED_STUDENTS = 3;
const LEFT_STUDENTS_FROM = ["8-А", "10-Б"];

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

const SUBJECT_SETS = [
  ["Математика", "Алгебра"],
  ["Українська мова", "Українська література"],
  ["Англійська мова"],
  ["Фізика", "Інформатика"],
  ["Історія України", "Всесвітня історія"],
  ["Біологія", "Географія"],
  ["Хімія"],
  ["Фізична культура"],
  ["Геометрія", "Математика"],
  ["Мистецтво"],
  ["Зарубіжна література"],
];

const randomInt = (min, max) =>
  Math.floor(Math.random() * (max - min + 1)) + min;

const pick = (arr) => arr[randomInt(0, arr.length - 1)];

const generatePerson = () => {
  const isMale = Math.random() < 0.5;
  return {
    surname: pick(SURNAMES),
    firstname: pick(isMale ? MALE_NAMES : FEMALE_NAMES),
    patronymic: pick(isMale ? MALE_PATRONYMICS : FEMALE_PATRONYMICS),
  };
};

const randomBirthDate = (grade) => {
  const baseYear = 2020 - (grade - 1);
  const year = baseYear - randomInt(0, 1);
  const month = randomInt(0, 11);
  const day = randomInt(1, 28);
  return new Date(year, month, day);
};

const formatPhone = (index) =>
  `+38067${String(1000000 + index * 137).slice(0, 7)}`;

async function seed() {
  if (process.env.NODE_ENV === "production") {
    console.error("Seed скасовано: NODE_ENV=production");
    process.exit(1);
  }

  const mongoUri = process.env.MONGO_URL || process.env.MONGODB_URL;
  if (!mongoUri) {
    console.error("Не знайдено MONGO_URI (або MONGODB_URI) у змінних оточення");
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
    const classSpecs = [];
    for (const grade of GRADES) {
      for (const letter of LETTERS) {
        classSpecs.push({ grade, name: `${grade}-${letter}` });
      }
    }

    const assignedTeachersCount = classSpecs.filter(
      (c) => !CLASSES_WITHOUT_TEACHER.has(c.name),
    ).length;
    const totalTeachersCount =
      assignedTeachersCount + FREE_ACTIVE_TEACHERS + INACTIVE_TEACHERS;

    const teacherDocs = [
      {
        ...generatePerson(),
        email: "admin@school.ua",
        password: hashedPassword,
        phone: formatPhone(0),
        subjects: [],
        role: "admin",
        status: "active",
      },
    ];

    for (let i = 1; i <= totalTeachersCount; i += 1) {
      const isInactive = i > assignedTeachersCount + FREE_ACTIVE_TEACHERS;

      teacherDocs.push({
        ...generatePerson(),
        email: `teacher${i}@school.ua`,
        password: hashedPassword,
        phone: formatPhone(i),
        subjects: SUBJECT_SETS[(i - 1) % SUBJECT_SETS.length],
        role: "teacher",
        status: isInactive ? "inactive" : "active",
      });
    }

    const insertedTeachers = await Teacher.insertMany(teacherDocs);
    const activeTeachersForClasses = insertedTeachers.filter(
      (t) => t.role === "teacher" && t.status === "active",
    );

    let teacherIndex = 0;
    const classDocs = classSpecs.map((spec) => {
      const shouldLeaveEmpty = CLASSES_WITHOUT_TEACHER.has(spec.name);
      const teacherId = shouldLeaveEmpty
        ? null
        : activeTeachersForClasses[teacherIndex++]._id;

      return {
        name: spec.name,
        academicYear: ACADEMIC_YEAR,
        teacher_id: teacherId,
        status: "active",
        archivedAt: null,
      };
    });

    const insertedClasses = await Class.insertMany(classDocs);
    const classByName = new Map(insertedClasses.map((c) => [c.name, c]));
    const studentDocs = [];
    let studentCounter = 1;
    const transferPairs = [
      { from: "5-Б", to: "5-А", count: 2 },
      { from: "7-Б", to: "7-А", count: 1 },
    ];
    const transferLeftAt = new Date("2026-10-15T10:00:00.000Z");

    for (const spec of classSpecs) {
      const cls = classByName.get(spec.name);
      const count = randomInt(MIN_STUDENTS, MAX_STUDENTS);
      const transferSpec = transferPairs.find((p) => p.to === spec.name);

      for (let i = 0; i < count; i += 1) {
        const classHistory = [];

        if (transferSpec && i < transferSpec.count) {
          const fromClass = classByName.get(transferSpec.from);
          classHistory.push({
            classId: fromClass._id,
            name: fromClass.name,
            academicYear: ACADEMIC_YEAR,
            leftAt: transferLeftAt,
            reason: "transferred",
          });
        }

        studentDocs.push({
          ...generatePerson(),
          email: `student${studentCounter++}@school.ua`,
          password: hashedPassword,
          birthDate: randomBirthDate(spec.grade),
          classId: cls._id,
          classHistory,
          role: "student",
          status: "active",
        });
      }
    }

    for (let i = 0; i < UNASSIGNED_STUDENTS; i += 1) {
      studentDocs.push({
        ...generatePerson(),
        email: `student${studentCounter++}@school.ua`,
        password: hashedPassword,
        birthDate: randomBirthDate(randomInt(2, 9)),
        classId: null,
        classHistory: [],
        role: "student",
        status: "active",
      });
    }

    const leftAt = new Date("2026-11-05T12:00:00.000Z");
    for (const className of LEFT_STUDENTS_FROM) {
      const fromClass = classByName.get(className);
      const grade = Number.parseInt(className, 10);

      studentDocs.push({
        ...generatePerson(),
        email: `student${studentCounter++}@school.ua`,
        password: hashedPassword,
        birthDate: randomBirthDate(grade),
        classId: null,
        classHistory: [
          {
            classId: fromClass._id,
            name: fromClass.name,
            academicYear: ACADEMIC_YEAR,
            leftAt,
            reason: "left",
          },
        ],
        role: "student",
        status: "left",
      });
    }

    await Student.insertMany(studentDocs);

    const activeStudentsCount = studentDocs.filter(
      (s) => s.status === "active",
    ).length;

    console.log("\n=== Базу успішно заповнено ===");
    console.log(`Навчальний рік: ${ACADEMIC_YEAR}`);
    console.log(
      `Класів: ${insertedClasses.length} (без керівника: ${[...CLASSES_WITHOUT_TEACHER].join(", ")})`,
    );
    console.log(
      `Учителів: ${totalTeachersCount} (зайняті: ${assignedTeachersCount}, вільні: ${FREE_ACTIVE_TEACHERS}, неактивні: ${INACTIVE_TEACHERS})`,
    );
    console.log(
      `Учнів: ${studentDocs.length} (активних: ${activeStudentsCount}, без класу: ${UNASSIGNED_STUDENTS}, вибулих: ${LEFT_STUDENTS_FROM.length})`,
    );
    console.log("\nТестові акаунти (пароль для всіх: " + PASSWORD + "):");
    console.log("  Адмін:  admin@school.ua");
    console.log(
      `  Вчитель: teacher1@school.ua .. teacher${totalTeachersCount}@school.ua`,
    );
    console.log(
      `  Учень:   student1@school.ua .. student${studentCounter - 1}@school.ua`,
    );
  } finally {
    await mongoose.disconnect();
  }
}

seed().catch((error) => {
  console.error("Помилка seed:", error);
  process.exit(1);
});
