import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  forecastEnrollment,
  detectClassAnomalies,
} from "../services/analyticsService.js";

describe("analyticsService — прогнозування та виявлення аномалій", () => {
  it("1. Прогнозує кількість учнів на 5 років за спадним трендом і обмежує значення нулем", () => {
    const yearlyDynamics = [
      { academicYear: "2022/2023", studentsCount: 400 },
      { academicYear: "2023/2024", studentsCount: 350 },
      { academicYear: "2024/2025", studentsCount: 300 },
      { academicYear: "2025/2026", studentsCount: 250 },
      { academicYear: "2026/2027", studentsCount: 200 },
    ];

    const result = forecastEnrollment(yearlyDynamics, 5);

    assert.equal(result.available, true);
    assert.equal(result.basedOnYears, 5);
    assert.equal(result.trend, "declining");
    assert.equal(result.slopePerYear, -50);
    assert.equal(result.rSquaredPercent, 100);
    assert.equal(result.confidence, "high");
    assert.equal(result.points.length, 5);

    assert.equal(result.points[0].academicYear, "2027/2028");
    assert.equal(result.points[0].predictedStudents, 150);
    assert.equal(result.points[0].deltaFromPrev, -50);

    assert.equal(result.points[4].academicYear, "2031/2032");
    assert.equal(result.points[4].predictedStudents, 0);
    assert.equal(result.points[4].reachedZeroFloor, true);
  });

  it("2. [Негативний] Повертає available: false при браку валідних років або битих даних", () => {
    const invalidSeries = [
      { academicYear: "2026/2027", studentsCount: 200 },
      { academicYear: "2022/2025", studentsCount: 300 },
      { academicYear: "2025/2026", studentsCount: null },
    ];

    const result = forecastEnrollment(invalidSeries, 5);

    assert.equal(result.available, false);
    assert.equal(result.basedOnYears, 1);
    assert.deepEqual(result.points, []);
    assert.ok(typeof result.reason === "string" && result.reason.length > 0);
  });

  it("3. Виявляє перевантажений клас із високою критичністю та радить перерозподіл у паралель", () => {
    const distribution = [
      { classId: "1", name: "7-А", academicYear: "2026/2027", count: 31 },
      { classId: "2", name: "7-Б", academicYear: "2026/2027", count: 17 },
      { classId: "3", name: "8-А", academicYear: "2026/2027", count: 18 },
      { classId: "4", name: "8-Б", academicYear: "2026/2027", count: 18 },
      { classId: "5", name: "9-А", academicYear: "2026/2027", count: 16 },
      { classId: "6", name: "9-Б", academicYear: "2026/2027", count: 18 },
    ];

    const result = detectClassAnomalies(distribution);

    assert.equal(result.available, true);
    assert.equal(result.overloaded.length, 1);
    assert.equal(result.underfilled.length, 0);

    const anomaly = result.overloaded[0];
    assert.equal(anomaly.name, "7-А");
    assert.equal(anomaly.severity, "high");
    assert.ok(anomaly.zScore > 1.5);
    assert.match(anomaly.recommendation, /7-Б/);
  });

  it("4. Виявляє малокомплектний клас із порадою об'єднання та не дає хибних спрацювань на норму", () => {
    const distribution = [
      { classId: "1", name: "1-А", academicYear: "2026/2027", count: 8 },
      { classId: "2", name: "1-Б", academicYear: "2026/2027", count: 16 },
      { classId: "3", name: "2-А", academicYear: "2026/2027", count: 18 },
      { classId: "4", name: "2-Б", academicYear: "2026/2027", count: 19 },
      { classId: "5", name: "3-А", academicYear: "2026/2027", count: 17 },
      { classId: "6", name: "3-Б", academicYear: "2026/2027", count: 18 },
    ];

    const result = detectClassAnomalies(distribution);

    assert.equal(result.available, true);
    assert.equal(result.overloaded.length, 0);
    assert.equal(result.underfilled.length, 1);
    assert.equal(result.totalCount, 1);

    const anomaly = result.underfilled[0];
    assert.equal(anomaly.name, "1-А");
    assert.equal(anomaly.severity, "high");
    assert.ok(anomaly.zScore < -1.5);
    assert.match(anomaly.recommendation, /1-Б/);
    assert.match(anomaly.recommendation, /24/);
  });

  it("5. [Негативний] Ігнорує порожні класи та повертає available: false при < 2 заповнених класах", () => {
    const distribution = [
      { classId: "1", name: "1-А", academicYear: "2026/2027", count: 15 },
      { classId: "2", name: "1-Б", academicYear: "2026/2027", count: 0 },
    ];

    const result = detectClassAnomalies(distribution);

    assert.equal(result.available, false);
    assert.equal(result.stats, null);
    assert.equal(result.totalCount, 0);
    assert.deepEqual(result.overloaded, []);
    assert.deepEqual(result.underfilled, []);
  });

  it("8. Коректно розпізнає зростаючий і стабільний тренди контингенту", () => {
    const growing = forecastEnrollment(
      [
        { academicYear: "2022/2023", studentsCount: 200 },
        { academicYear: "2023/2024", studentsCount: 220 },
        { academicYear: "2024/2025", studentsCount: 240 },
        { academicYear: "2025/2026", studentsCount: 260 },
      ],
      5,
    );

    assert.equal(growing.available, true);
    assert.equal(growing.trend, "growing");
    assert.equal(growing.slopePerYear, 20);
    assert.equal(growing.totalChange, 100);
    assert.ok(growing.totalChangePercent > 0);

    const stable = forecastEnrollment(
      [
        { academicYear: "2022/2023", studentsCount: 300 },
        { academicYear: "2023/2024", studentsCount: 301 },
        { academicYear: "2024/2025", studentsCount: 300 },
        { academicYear: "2025/2026", studentsCount: 301 },
      ],
      5,
    );

    assert.equal(stable.available, true);
    assert.equal(stable.trend, "stable");
    assert.ok(Math.abs(stable.slopePerYear) <= 1);
  });

  it("9. Сортує перемішані роки, знижує достовірність на зашумлених даних і підтримує довільний горизонт", () => {
    const unsortedNoisy = [
      { academicYear: "2025/2026", studentsCount: 240 },
      { academicYear: "2022/2023", studentsCount: 200 },
      { academicYear: "2024/2025", studentsCount: 190 },
      { academicYear: "2023/2024", studentsCount: 250 },
    ];

    const result = forecastEnrollment(unsortedNoisy, 3);

    assert.equal(result.available, true);
    assert.equal(result.horizon, 3);
    assert.equal(result.baselineYear, "2025/2026");
    assert.equal(result.points.length, 3);
    assert.equal(result.points[0].academicYear, "2026/2027");
    assert.equal(result.points[2].academicYear, "2028/2029");
    assert.equal(result.confidence, "low");
    assert.ok(result.rSquaredPercent < 50);
  });

  it("10. Коректно обробляє однакову наповненість усіх класів (σ = 0) без ділення на нуль", () => {
    const uniform = [
      { classId: "1", name: "4-А", academicYear: "2026/2027", count: 18 },
      { classId: "2", name: "4-Б", academicYear: "2026/2027", count: 18 },
      { classId: "3", name: "5-А", academicYear: "2026/2027", count: 18 },
      { classId: "4", name: "5-Б", academicYear: "2026/2027", count: 18 },
    ];

    const result = detectClassAnomalies(uniform);

    assert.equal(result.available, true);
    assert.equal(result.stats.mean, 18);
    assert.equal(result.stats.stdDev, 0);
    assert.equal(result.totalCount, 0);
    assert.deepEqual(result.overloaded, []);
    assert.deepEqual(result.underfilled, []);
  });

  it("11. Формує альтернативні рекомендації для щільної паралелі, неможливості об'єднання та приймає customConfig", () => {
    const distribution = [
      { classId: "1", name: "10-А", academicYear: "2026/2027", count: 29 },
      { classId: "2", name: "10-Б", academicYear: "2026/2027", count: 28 },
      { classId: "3", name: "5-А", academicYear: "2026/2027", count: 9 },
      { classId: "4", name: "5-Б", academicYear: "2026/2027", count: 22 },
      { classId: "5", name: "6-А", academicYear: "2026/2027", count: 18 },
      { classId: "6", name: "6-Б", academicYear: "2026/2027", count: 18 },
    ];

    const result = detectClassAnomalies(distribution);

    const overloaded10A = result.overloaded.find((c) => c.name === "10-А");
    assert.ok(overloaded10A);
    assert.match(overloaded10A.recommendation, /відкриття додаткового класу/);

    const underfilled5A = result.underfilled.find((c) => c.name === "5-А");
    assert.ok(underfilled5A);
    assert.match(underfilled5A.recommendation, /добір учнів/);

    const custom = detectClassAnomalies(
      [
        { classId: "1", name: "3-А", academicYear: "2026/2027", count: 23 },
        { classId: "2", name: "3-Б", academicYear: "2026/2027", count: 18 },
        { classId: "3", name: "4-А", academicYear: "2026/2027", count: 17 },
        { classId: "4", name: "4-Б", academicYear: "2026/2027", count: 12 },
      ],
      { overloadHardNorm: 22, underfillHardNorm: 12 },
    );

    assert.equal(custom.stats.thresholds.overloadNorm, 22);
    assert.equal(custom.stats.thresholds.underfillNorm, 12);
    assert.equal(custom.overloaded[0]?.name, "3-А");
    assert.equal(custom.underfilled[0]?.name, "4-Б");
  });
});
