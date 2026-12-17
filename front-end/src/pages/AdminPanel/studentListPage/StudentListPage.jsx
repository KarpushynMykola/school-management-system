import { useState, useEffect } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./StudentListPage.module.scss";
import api from "../../../api/axios";

// ---BUTTONS---
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
//-- INPUTS---
import { Input_1 } from "../../../components/ui/inputs/input_1/Input_1";
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";

export const StudentListPage = () => {
  const token = localStorage.getItem("token");

  //Дані
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);

  //Для реєстрації учня
  const [firstname, setFirstName] = useState("");
  const [surname, setSurName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");

  //Для привязки учня до класу
  const [selectedClassId, setSelectedClassId] = useState("");

  //UI
  const [isActive, setIsActive] = useState(false);
  const [item, setItem] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [classesData, studentsData] = await Promise.all([
        api.get("/class/classes", { headers }),
        api.get("/student/students", { headers }),
      ]);

      setStudents(studentsData.data);
      setClasses(classesData.data);
    } catch (err) {
      if (err.response) {
        console.error("Помилка валідації токена:", err.response.status);
      } else {
        console.error("Помилка з'єднання з сервером:", err.message);
      }
    }
  };

  const handleSubmit = async () => {
    try {
      const res = await api.post(
        "/auth/student_registration",
        {
          firstname,
          surname,
          patronymic,
          email,
          password,
          birthDate,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      console.log(message);
    }

    fetchData();
  };

  const handleAssignStudent = async (studentId, classId) => {
    try {
      const res = await api.post(
        "/student/student_to_class",
        { studentId, classId },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      alert(res.data.message);
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      alert(message);
    }

    await fetchData();
    setItem("");
  };

  const calculateAge = (birthDate, referenceDate = new Date()) => {
    if (!birthDate) return null;

    const dob = birthDate instanceof Date ? birthDate : new Date(birthDate);
    if (Number.isNaN(dob.getTime())) return null;

    const now =
      referenceDate instanceof Date ? referenceDate : new Date(referenceDate);
    if (dob > now) return null;

    let age = now.getFullYear() - dob.getFullYear();
    const monthDiff = now.getMonth() - dob.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
      age--;
    }

    return age >= 0 ? age : null;
  };

  const isActiveClick = () => {
    setIsActive(!isActive);
  };

  const isActiveItemClick = (s) => {
    if (item === s._id) {
      setItem("");
      return;
    }

    const currentClassId =
      s.classId && typeof s.classId === "object"
        ? s.classId._id
        : (s.classId ?? "");

    setSelectedClassId(currentClassId);
    setItem(s._id);
  };

  return (
    <div className={styles.container}>
      <HeaderBlock title="Список учнів" />
      <div className={styles.block}>
        <div className={styles.signOut}>
          <h2>Зареєструйте нового учня</h2>
          <Button_2 text="Форма реєстрації" onClick={isActiveClick} />
        </div>
        {isActive && (
          <div className={styles.signOut__form}>
            <Input_1
              placeholder="Ім'я"
              value={firstname}
              onChange={(e) => setFirstName(e.target.value)}
              required
            />
            <Input_1
              placeholder="Прізвище"
              value={surname}
              onChange={(e) => setSurName(e.target.value)}
              required
            />
            <Input_1
              placeholder="По-батькові"
              value={patronymic}
              onChange={(e) => setPatronymic(e.target.value)}
              required
            />
            <Input_1
              type="email"
              placeholder="Електрона пошта"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input_1
              type="password"
              placeholder="Пароль"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <Input_1
              type="date"
              placeholder="Вік"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
            />
            <Button_2 text="Зареєструватися" onClick={handleSubmit} />
          </div>
        )}
      </div>
      <div className={styles.block}>
        <div>
          <h2>Список учнів</h2>
        </div>
        <div className={styles.table}>
          <div className={styles.table__row_button}>
            <div className={styles.table__cell_button}></div>
            <div className={styles.table__row_header}>
              <div className={styles.table__cell_title}>
                <h2>Ім'я</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Прізвище</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>По-батькові</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Вік</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Клас</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Статус</h2>
              </div>
            </div>
          </div>
          {Array.isArray(students) &&
            students.length > 0 &&
            students.map((s) => {
              const isOpen = item === s._id;

              return (
                <div key={s._id}>
                  <div className={styles.table__row_button}>
                    <div className={styles.table__cell_button}>
                      <button
                        className={`${styles.button} ${
                          isOpen ? styles.button_open : ""
                        }`}
                        onClick={() => isActiveItemClick(s)}
                        aria-label={isOpen ? "Сховати форму" : "Змінити клас"}
                        aria-expanded={isOpen}
                      >
                        <FaChevronDown size={14} />
                      </button>
                    </div>
                    <div className={styles.table__row}>
                      <div className={styles.table__cell}>{s.firstname}</div>
                      <div className={styles.table__cell}>{s.surname}</div>
                      <div className={styles.table__cell}>{s.patronymic}</div>
                      <div className={styles.table__cell}>
                        {calculateAge(s.birthDate)}
                      </div>
                      <div
                        className={
                          s.classId
                            ? styles.table__cell
                            : styles.table__cell_red
                        }
                      >
                        {s.classId && typeof s.classId === "object"
                          ? `${s.classId.name}`
                          : "Не призначено"}
                      </div>
                      <div className={styles.table__cell}>
                        {s.status === "active" ? "Активний" : "Не активний"}
                      </div>
                    </div>
                  </div>
                  {isOpen && (
                    <div className={styles.form}>
                      <div className={styles.form__field}>
                        <label
                          className={styles.form__label}
                          htmlFor={`class-${s._id}`}
                        >
                          Клас для {s.surname} {s.firstname}
                        </label>
                        <select
                          id={`class-${s._id}`}
                          className={styles.form__select}
                          value={selectedClassId}
                          onChange={(e) => setSelectedClassId(e.target.value)}
                        >
                          <option value="">Без класу</option>
                          {classes
                            .filter((c) => c.status === "active")
                            .map((c) => (
                              <option key={c._id} value={c._id}>
                                {c.name} ({c.academicYear})
                              </option>
                            ))}
                        </select>
                      </div>
                      <div className={styles.form__actions}>
                        <Button_2
                          text="Зберегти"
                          onClick={() =>
                            handleAssignStudent(s._id, selectedClassId)
                          }
                        />
                        <button
                          className={styles.form__cancel}
                          onClick={() => setItem("")}
                        >
                          Скасувати
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
        </div>
      </div>
    </div>
  );
};
