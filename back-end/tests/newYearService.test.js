import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  parseYear,
  getSourceYear,
  byClassName,
  classifyClassForTransition,
} from "../services/newYearService.js";

describe("newYearService — правила переходу на новий навчальний рік", () => {
  it("6. Коректно парсить валідний навчальний рік і визначає переведення або випуск класів", () => {
    const parsed = parseYear("2026/2027");
    assert.deepEqual(parsed, { start: 2026, end: 2027 });
    assert.equal(getSourceYear(parsed), "2025/2026");

    const promoted = classifyClassForTransition(
      { _id: "cls-5a", name: "5-А" },
      20,
    );
    assert.deepEqual(promoted, {
      classId: "cls-5a",
      name: "5-А",
      studentsCount: 20,
      action: "promote",
      targetName: "6-А",
    });

    const graduated = classifyClassForTransition(
      { _id: "cls-11b", name: "11-Б" },
      18,
    );
    assert.deepEqual(graduated, {
      classId: "cls-11b",
      name: "11-Б",
      studentsCount: 18,
      action: "graduate",
      targetName: null,
    });
  });

  it("7. [Негативний] Відхиляє невалідні роки та відправляє нестандартні класи на ручну обробку", () => {
    assert.equal(parseYear("2026/2028"), null);
    assert.equal(parseYear("2026/2026"), null);
    assert.equal(parseYear("abc"), null);
    assert.equal(parseYear(""), null);

    const unrecognized = classifyClassForTransition(
      { _id: "cls-prep", name: "Підготовчий" },
      12,
    );
    assert.equal(unrecognized.action, "manual");
    assert.equal(unrecognized.targetName, null);
    assert.ok(unrecognized.reason.length > 0);

    const outOfRange = classifyClassForTransition(
      { _id: "cls-12a", name: "12-А" },
      15,
    );
    assert.equal(outOfRange.action, "manual");
    assert.equal(outOfRange.targetName, null);
  });

  it("12. Сортує класи натурально за українською локаллю (2-А перед 10-А, А перед Б)", () => {
    const classes = [
      { name: "10-А" },
      { name: "2-Б" },
      { name: "5-Б" },
      { name: "11-А" },
      { name: "5-А" },
      { name: "2-А" },
    ];

    const sortedNames = [...classes].sort(byClassName).map((c) => c.name);

    assert.deepEqual(sortedNames, ["2-А", "2-Б", "5-А", "5-Б", "10-А", "11-А"]);
  });

  it("13. [Негативний] Обробляє зайві пробіли та відхиляє зворотний рік, 0-й клас і null/undefined", () => {
    assert.deepEqual(parseYear(" 2026/2027 "), { start: 2026, end: 2027 });
    assert.equal(parseYear("2027/2026"), null);
    assert.equal(parseYear(null), null);
    assert.equal(parseYear(undefined), null);

    const trimmed = classifyClassForTransition(
      { _id: "cls-1a", name: " 1-А " },
      15,
    );
    assert.equal(trimmed.action, "promote");
    assert.equal(trimmed.targetName, "2-А");

    const zeroGrade = classifyClassForTransition(
      { _id: "cls-0a", name: "0-А" },
      10,
    );
    assert.equal(zeroGrade.action, "manual");
    assert.equal(zeroGrade.targetName, null);

    const emptyName = classifyClassForTransition({ _id: "cls-empty" }, 0);
    assert.equal(emptyName.action, "manual");
    assert.equal(emptyName.targetName, null);
  });
});
