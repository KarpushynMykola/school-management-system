export const STUDENT_STATUS_LABELS = {
  active: "Активний",
  graduated: "Випущений",
  left: "Вибув",
};

export const TEACHER_STATUS_LABELS = {
  active: "Активний",
  inactive: "Не активний",
};

export const TEACHER_ROLE_LABELS = {
  admin: "Директор",
  teacher: "Вчитель",
};

export const CLASS_STATUS_LABELS = {
  active: "Активний",
  archived: "В архіві",
};

export const HISTORY_REASON_LABELS = {
  promoted: "Переведено до наступного класу",
  graduated: "Випущено зі школи",
  transferred: "Переведено в інший клас",
  removed: "Відкріплено від класу",
  left: "Вибув зі школи",
};

export const formatDate = (value) => {
  if (!value) return "";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString("uk-UA");
};

export const calculateAge = (birthDate, referenceDate = new Date()) => {
  if (!birthDate) return null;

  const dob = new Date(birthDate);
  if (Number.isNaN(dob.getTime())) return null;

  const now = new Date(referenceDate);
  if (dob > now) return null;

  let age = now.getFullYear() - dob.getFullYear();
  const monthDiff = now.getMonth() - dob.getMonth();

  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1;
  }

  return age >= 0 ? age : null;
};

export const pluralYears = (n) => {
  const mod10 = n % 10;
  const mod100 = n % 100;

  if (mod10 === 1 && mod100 !== 11) return "рік";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "роки";
  return "років";
};

export const pluralStudents = (n) => {
  const mod10 = n % 10;
  const mod100 = n % 100;

  if (mod10 === 1 && mod100 !== 11) return "учень";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "учні";
  return "учнів";
};

export const pluralTeachers = (n) => {
  const mod10 = n % 10;
  const mod100 = n % 100;

  if (mod10 === 1 && mod100 !== 11) return "вчитель";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14))
    return "вчителі";
  return "вчителів";
};

export const pluralClasses = (n) => {
  const mod10 = n % 10;
  const mod100 = n % 100;

  if (mod10 === 1 && mod100 !== 11) return "клас";
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return "класи";
  return "класів";
};

export const HISTORY_REASON_SHORT_LABELS = {
  promoted: "Переведено",
  graduated: "Випущено",
  transferred: "В інший клас",
  removed: "Відкріплено",
  left: "Вибув",
};
