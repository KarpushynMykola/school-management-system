import { describe, it } from "node:test";
import assert from "node:assert/strict";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import Class from "../models/Class.js";
import Student from "../models/Student.js";
import Teacher from "../models/Teacher.js";

const validStudentBase = () => ({
  firstname: "Софія",
  surname: "Коваленко",
  patronymic: "Олександрівна",
  email: "student.test@school.ua",
  password: "hashed_password_value",
  birthDate: new Date("2012-05-15T00:00:00.000Z"),
});

const validTeacherBase = () => ({
  firstname: "Ірина",
  surname: "Мельник",
  patronymic: "Сергіївна",
  email: "teacher.test@school.ua",
  password: "hashed_password_value",
});

const getValidationError = async (doc) => {
  try {
    await doc.validate();
    return null;
  } catch (error) {
    return error;
  }
};

describe("Mongoose-моделі — валідація схем, нормалізація та паролі", () => {
  it("14. Нормалізує назву класу Class (trim + uppercase) і відхиляє невалідний рік/статус", async () => {
    const validClass = new Class({
      name: "  5-а  ",
      academicYear: "2026/2027",
    });

    assert.equal(await getValidationError(validClass), null);
    assert.equal(validClass.name, "5-А");
    assert.equal(validClass.status, "active");
    assert.equal(validClass.teacher_id, null);

    const invalidClass = new Class({
      name: "5-А",
      academicYear: "2025-2026",
      status: "closed",
    });

    const err = await getValidationError(invalidClass);
    assert.ok(err);
    assert.ok(err.errors.academicYear);
    assert.ok(err.errors.status);
  });

  it("15. [Негативний] Перевіряє межі birthDate у Student (не раніше 2008-01-01 і не в майбутньому)", async () => {
    const validStudent = new Student(validStudentBase());
    assert.equal(await getValidationError(validStudent), null);

    const tooEarly = new Student({
      ...validStudentBase(),
      birthDate: new Date("2005-09-01T00:00:00.000Z"),
    });
    const earlyErr = await getValidationError(tooEarly);
    assert.ok(earlyErr?.errors?.birthDate);
    assert.equal(earlyErr.errors.birthDate.kind, "min");

    const inFuture = new Student({
      ...validStudentBase(),
      birthDate: new Date("2099-01-01T00:00:00.000Z"),
    });
    const futureErr = await getValidationError(inFuture);
    assert.ok(futureErr?.errors?.birthDate);
    assert.equal(futureErr.errors.birthDate.kind, "max");
  });

  it("16. [Негативний] Нормалізує email у Student та відхиляє короткий пароль, невірний status і reason у classHistory", async () => {
    const normalized = new Student({
      ...validStudentBase(),
      email: "  Student.Upper@School.UA  ",
    });
    assert.equal(await getValidationError(normalized), null);
    assert.equal(normalized.email, "student.upper@school.ua");

    const invalidStudent = new Student({
      ...validStudentBase(),
      password: "123", // < 6 символів
      status: "expelled",
      classHistory: [
        {
          classId: new mongoose.Types.ObjectId(),
          name: "5-А",
          academicYear: "2025/2026",
          reason: "unknown",
        },
      ],
    });

    const err = await getValidationError(invalidStudent);
    assert.ok(err);
    assert.ok(err.errors.password);
    assert.ok(err.errors.status);
    assert.ok(err.errors["classHistory.0.reason"]);
  });

  it("17. Перевіряє значення за замовчуванням, ролі та статуси моделі Teacher", async () => {
    const teacher = new Teacher(validTeacherBase());
    assert.equal(await getValidationError(teacher), null);
    assert.equal(teacher.phone, "");
    assert.equal(teacher.role, "teacher");
    assert.equal(teacher.status, "active");

    const admin = new Teacher({ ...validTeacherBase(), role: "admin" });
    assert.equal(await getValidationError(admin), null);

    const invalidTeacher = new Teacher({
      ...validTeacherBase(),
      role: "director",
      status: "fired",
    });

    const err = await getValidationError(invalidTeacher);
    assert.ok(err);
    assert.ok(err.errors.role);
    assert.ok(err.errors.status);
  });

  it("18. Коректно звіряє паролі через comparePassword (bcrypt) і безпечно повертає false без пароля", async () => {
    const hash = await bcrypt.hash("Tt123456", 10);

    const student = new Student({ ...validStudentBase(), password: hash });
    const teacher = new Teacher({ ...validTeacherBase(), password: hash });

    assert.equal(await student.comparePassword("Tt123456"), true);
    assert.equal(await student.comparePassword("WrongPass"), false);
    assert.equal(await teacher.comparePassword("Tt123456"), true);
    assert.equal(await teacher.comparePassword("WrongPass"), false);

    const { password: _ignored, ...withoutPassword } = validStudentBase();
    const studentNoPass = new Student(withoutPassword);
    assert.equal(await studentNoPass.comparePassword("Tt123456"), false);
  });
});
