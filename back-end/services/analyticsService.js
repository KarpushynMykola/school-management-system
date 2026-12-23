const YEAR_REGEX = /^(\d{4})\/(\d{4})$/;

export const ANOMALY_DEFAULTS = {
  overloadHardNorm: 28,
  overloadSoftFloor: 24,
  underfillHardNorm: 10,
  underfillSoftCeiling: 14,
  zThreshold: 1.5,
  highSeverityZ: 2.0,
  highOverloadNorm: 30,
  highUnderfillNorm: 8,
};

const parseAcademicYear = (value) => {
  const match = YEAR_REGEX.exec(String(value ?? "").trim());
  if (!match) return null;

  const start = Number(match[1]);
  const end = Number(match[2]);
  if (end !== start + 1) return null;

  return { start, end };
};

const parseGrade = (className) => {
  const match = String(className ?? "").match(/^(\d{1,2})/);
  return match ? Number(match[1]) : null;
};

const roundTo = (value, decimals = 1) => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export const forecastEnrollment = (yearlyDynamics = [], horizon = 5) => {
  const validSeries = (Array.isArray(yearlyDynamics) ? yearlyDynamics : [])
    .map((row) => {
      const parsed = parseAcademicYear(row?.academicYear);
      if (!parsed || typeof row?.studentsCount !== "number") return null;

      return {
        academicYear: row.academicYear,
        startYear: parsed.start,
        studentsCount: row.studentsCount,
      };
    })
    .filter(Boolean)
    .sort((a, b) => a.startYear - b.startYear);

  if (validSeries.length < 2) {
    return {
      available: false,
      reason:
        "Для побудови прогнозу потрібно щонайменше 2 навчальні роки історичних даних",
      horizon,
      basedOnYears: validSeries.length,
      points: [],
    };
  }

  const firstStartYear = validSeries[0].startYear;
  const pointsXY = validSeries.map((item) => ({
    x: item.startYear - firstStartYear,
    y: item.studentsCount,
  }));

  const n = pointsXY.length;
  const meanX = pointsXY.reduce((sum, p) => sum + p.x, 0) / n;
  const meanY = pointsXY.reduce((sum, p) => sum + p.y, 0) / n;

  let numerator = 0;
  let denominator = 0;
  for (const p of pointsXY) {
    const dx = p.x - meanX;
    numerator += dx * (p.y - meanY);
    denominator += dx * dx;
  }

  if (denominator === 0) {
    return {
      available: false,
      reason: "Недостатньо різних навчальних років для розрахунку тренду",
      horizon,
      basedOnYears: n,
      points: [],
    };
  }

  const slope = numerator / denominator;
  const intercept = meanY - slope * meanX;

  let ssTot = 0;
  let ssRes = 0;
  for (const p of pointsXY) {
    const predicted = intercept + slope * p.x;
    ssTot += (p.y - meanY) ** 2;
    ssRes += (p.y - predicted) ** 2;
  }

  const rSquared = ssTot === 0 ? 1 : Math.max(0, 1 - ssRes / ssTot);
  const rSquaredPercent = Math.round(rSquared * 100);

  let confidence = "low";
  if (rSquared >= 0.8 && n >= 4) {
    confidence = "high";
  } else if (rSquared >= 0.5) {
    confidence = "medium";
  }

  let trend = "stable";
  if (slope > 1) trend = "growing";
  else if (slope < -1) trend = "declining";

  const last = validSeries[validSeries.length - 1];
  const points = [];
  let prevCount = last.studentsCount;

  for (let step = 1; step <= horizon; step += 1) {
    const targetStart = last.startYear + step;
    const x = targetStart - firstStartYear;
    const rawPrediction = intercept + slope * x;
    const predictedStudents = Math.max(0, Math.round(rawPrediction));

    points.push({
      academicYear: `${targetStart}/${targetStart + 1}`,
      predictedStudents,
      deltaFromPrev: predictedStudents - prevCount,
      reachedZeroFloor: rawPrediction < 0,
    });

    prevCount = predictedStudents;
  }

  const finalPoint = points[points.length - 1];
  const totalChange = finalPoint.predictedStudents - last.studentsCount;
  const totalChangePercent =
    last.studentsCount > 0
      ? roundTo((totalChange / last.studentsCount) * 100, 1)
      : 0;

  return {
    available: true,
    horizon,
    basedOnYears: n,
    trend,
    slopePerYear: roundTo(slope, 1),
    rSquared: roundTo(rSquared, 3),
    rSquaredPercent,
    confidence,
    baselineYear: last.academicYear,
    baselineStudents: last.studentsCount,
    finalYear: finalPoint.academicYear,
    finalPredictedStudents: finalPoint.predictedStudents,
    totalChange,
    totalChangePercent,
    points,
  };
};

const buildOverloadRecommendation = (cls, parallels, mean) => {
  const lighterParallels = parallels
    .filter((p) => p.count < cls.count - 3 && p.count <= mean + 1)
    .sort((a, b) => a.count - b.count);

  if (lighterParallels.length > 0) {
    const target = lighterParallels[0];
    const suggestedMove = Math.max(
      1,
      Math.floor((cls.count - target.count) / 2),
    );
    return `Розгляньте переведення ~${suggestedMove} уч. у паралельний клас ${target.name} (зараз ${target.count} уч.)`;
  }

  const grade = parseGrade(cls.name);
  return grade
    ? `Паралель ${grade}-х класів щільно заповнена — варто розглянути відкриття додаткового класу`
    : "Варто розглянути розподіл учнів між паралельними класами";
};

const buildUnderfillRecommendation = (cls, parallels, overloadHardNorm) => {
  const mergeCandidates = parallels
    .filter((p) => cls.count + p.count <= overloadHardNorm)
    .sort((a, b) => a.count - b.count);

  if (mergeCandidates.length > 0) {
    const target = mergeCandidates[0];
    return `Можливе об’єднання з класом ${target.name} (разом вийде ${cls.count + target.count} уч.)`;
  }

  return "Варто проаналізувати добір учнів у паралель або перерозподіл навантаження";
};

export const detectClassAnomalies = (distribution = [], customConfig = {}) => {
  const config = { ...ANOMALY_DEFAULTS, ...customConfig };
  const populated = (Array.isArray(distribution) ? distribution : []).filter(
    (c) => typeof c?.count === "number" && c.count > 0,
  );

  if (populated.length < 2) {
    return {
      available: false,
      reason:
        "Для статистичного аналізу наповненості потрібно щонайменше 2 активні класи з учнями",
      stats: null,
      overloaded: [],
      underfilled: [],
      totalCount: 0,
    };
  }

  const mean =
    populated.reduce((sum, c) => sum + c.count, 0) / populated.length;
  const variance =
    populated.reduce((sum, c) => sum + (c.count - mean) ** 2, 0) /
    populated.length;
  const stdDev = Math.sqrt(variance);

  const overloaded = [];
  const underfilled = [];

  for (const cls of populated) {
    const zScore = stdDev > 0 ? (cls.count - mean) / stdDev : 0;
    const deviationFromMean = cls.count - mean;
    const deviationPercent =
      mean > 0 ? Math.round((deviationFromMean / mean) * 100) : 0;

    const grade = parseGrade(cls.name);
    const parallels =
      grade !== null
        ? populated.filter(
            (other) =>
              String(other.classId) !== String(cls.classId) &&
              other.academicYear === cls.academicYear &&
              parseGrade(other.name) === grade,
          )
        : [];

    const exceedsHardNorm = cls.count >= config.overloadHardNorm;
    const exceedsStatThreshold =
      zScore >= config.zThreshold && cls.count >= config.overloadSoftFloor;

    if (exceedsHardNorm || exceedsStatThreshold) {
      const reasons = [];
      if (exceedsHardNorm) {
        reasons.push(`Понад норму (${config.overloadHardNorm} уч.)`);
      }
      if (exceedsStatThreshold) {
        reasons.push(
          `Високе відхилення (z = +${zScore.toFixed(2).replace(".", ",")})`,
        );
      }

      const severity =
        cls.count >= config.highOverloadNorm || zScore >= config.highSeverityZ
          ? "high"
          : "medium";

      overloaded.push({
        classId: cls.classId,
        name: cls.name,
        academicYear: cls.academicYear,
        count: cls.count,
        type: "overloaded",
        severity,
        zScore: roundTo(zScore, 2),
        deviationFromMean: roundTo(deviationFromMean, 1),
        deviationPercent,
        reasons,
        recommendation: buildOverloadRecommendation(cls, parallels, mean),
      });
      continue;
    }

    const belowHardNorm = cls.count <= config.underfillHardNorm;
    const belowStatThreshold =
      zScore <= -config.zThreshold && cls.count <= config.underfillSoftCeiling;

    if (belowHardNorm || belowStatThreshold) {
      const reasons = [];
      if (belowHardNorm) {
        reasons.push(`Нижче норми (${config.underfillHardNorm} уч.)`);
      }
      if (belowStatThreshold) {
        reasons.push(
          `Суттєвий недобір (z = ${zScore.toFixed(2).replace(".", ",")})`,
        );
      }

      const severity =
        cls.count <= config.highUnderfillNorm || zScore <= -config.highSeverityZ
          ? "high"
          : "medium";

      underfilled.push({
        classId: cls.classId,
        name: cls.name,
        academicYear: cls.academicYear,
        count: cls.count,
        type: "underfilled",
        severity,
        zScore: roundTo(zScore, 2),
        deviationFromMean: roundTo(deviationFromMean, 1),
        deviationPercent,
        reasons,
        recommendation: buildUnderfillRecommendation(
          cls,
          parallels,
          config.overloadHardNorm,
        ),
      });
    }
  }

  overloaded.sort((a, b) => b.count - a.count || b.zScore - a.zScore);
  underfilled.sort((a, b) => a.count - b.count || a.zScore - b.zScore);

  return {
    available: true,
    stats: {
      mean: roundTo(mean, 1),
      stdDev: roundTo(stdDev, 1),
      analyzedClasses: populated.length,
      thresholds: {
        overloadNorm: config.overloadHardNorm,
        underfillNorm: config.underfillHardNorm,
        zThreshold: config.zThreshold,
      },
    },
    overloaded,
    underfilled,
    totalCount: overloaded.length + underfilled.length,
  };
};
