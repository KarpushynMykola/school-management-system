const YEAR_REGEX = /^(\d{4})\/(\d{4})$/;
const NAME_REGEX = /^(\d{1,2})(.*)$/;
export const LAST_GRADE = 11;

export const parseYear = (year) => {
  const match = YEAR_REGEX.exec(String(year ?? "").trim());
  if (!match) return null;

  const start = Number(match[1]);
  const end = Number(match[2]);

  if (end !== start + 1) return null;

  return { start, end };
};

export const getSourceYear = ({ start, end }) => `${start - 1}/${end - 1}`;

export const byClassName = (a, b) =>
  a.name.localeCompare(b.name, "uk", { numeric: true });

export const classifyClassForTransition = (cls, studentsCount = 0) => {
  const match = NAME_REGEX.exec(String(cls?.name ?? "").trim());
  const grade = match ? Number(match[1]) : null;

  const base = {
    classId: cls._id,
    name: cls.name,
    studentsCount,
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
    return {
      ...base,
      action: "graduate",
      targetName: null,
    };
  }

  return {
    ...base,
    action: "promote",
    targetName: `${grade + 1}${match[2]}`,
  };
};
