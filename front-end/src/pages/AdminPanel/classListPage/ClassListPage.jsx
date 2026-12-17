import { useState, useEffect } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./ClassListPage.module.scss";
import api from "../../../api/axios";

// ---BUTTONS---
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
// -- INPUTS---
import { Input_1 } from "../../../components/ui/inputs/input_1/Input_1";
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";

export const ClassListPage = () => {
  const token = localStorage.getItem("token");
  //Дані
  const [classes, setClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);

  //Для форми створення класу
  const [name, setName] = useState("");
  const [academicYear, setAcademicYear] = useState("");

  //Для привязання класного керівника
  const [selectedTeacherId, setSelectedTeacherId] = useState("");

  //Для UI
  const [isActive, setIsActive] = useState(false);
  const [item, setItem] = useState("");

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [classesData, teachersData] = await Promise.all([
        api.get("/class/classes", { headers }),
        api.get("/user/teachers", { headers }),
      ]);

      setClasses(classesData.data);

      setTeachers(
        Array.isArray(teachersData.data)
          ? teachersData.data.filter((t) => t.status === "active")
          : [],
      );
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
        "/class/class",
        {
          name,
          academicYear,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      alert(res.data.message);
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      alert(message);
    }

    fetchData();
  };

  const handleAssignTeacher = async (classId, teacherId) => {
    try {
      const res = await api.post(
        "/class/teacher_to_class",
        { teacherId, classId },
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

  const isActiveClick = () => {
    setIsActive(!isActive);
  };

  const isActiveItemClick = (c) => {
    if (item === c._id) {
      setItem("");
      return;
    }

    const currentTeacherId =
      c.teacher_id && typeof c.teacher_id === "object"
        ? c.teacher_id._id
        : (c.teacher_id ?? "");

    setSelectedTeacherId(currentTeacherId);
    setItem(c._id);
  };

  return (
    <div className={styles.container}>
      <HeaderBlock title="Списк класів" />
      <section className={styles.block}>
        <div className={styles.signOut}>
          <h2>Створити новий клас</h2>
          <Button_2 text="Створити" onClick={isActiveClick} />
        </div>
        {isActive && (
          <div className={styles.signOut__form}>
            <Input_1
              type="text"
              placeholder="Номер класу"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input_1
              type="text"
              placeholder="Навчальний рік (2026/2027)"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              required
            />
            <Button_2 text="Зареєструватися" onClick={handleSubmit} />
          </div>
        )}
      </section>
      <section className={styles.block}>
        <div>
          <h2>Список класів</h2>
        </div>
        <div className={styles.table}>
          <div className={styles.table__row_button}>
            <div className={styles.table__cell_button}></div>
            <div className={styles.table__row_header}>
              <div className={styles.table__cell_title}>
                <h2>Номер класу</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Навчальний рік</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Класний керівник</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Учнів</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Статус</h2>
              </div>
            </div>
          </div>
          {Array.isArray(classes) &&
            classes.length > 0 &&
            classes.map((c) => {
              const isOpen = item === c._id;

              return (
                <div key={c._id}>
                  <div className={styles.table__row_button}>
                    <div className={styles.table__cell_button}>
                      <button
                        className={`${styles.button} ${
                          isOpen ? styles.button_open : ""
                        }`}
                        onClick={() => isActiveItemClick(c)}
                        aria-label={
                          isOpen
                            ? "Сховати форму"
                            : "Змінити класного керівника"
                        }
                        aria-expanded={isOpen}
                      >
                        <FaChevronDown size={14} />
                      </button>
                    </div>
                    <div className={styles.table__row}>
                      <div className={styles.table__cell}>{c.name}</div>
                      <div className={styles.table__cell}>{c.academicYear}</div>
                      <div
                        className={
                          c.teacher_id
                            ? styles.table__cell
                            : styles.table__cell_red
                        }
                      >
                        {c.teacher_id && typeof c.teacher_id === "object"
                          ? `${c.teacher_id.surname} ${c.teacher_id.firstname} ${c.teacher_id.patronymic}`
                          : "Не вказано"}
                      </div>
                      <div className={styles.table__cell}>
                        {c.studentsCount ?? 0}
                      </div>
                      <div className={styles.table__cell}>{c.status}</div>
                    </div>
                  </div>
                  {isOpen && (
                    <div className={styles.form}>
                      <div className={styles.form__field}>
                        <label
                          className={styles.form__label}
                          htmlFor={`teacher-${c._id}`}
                        >
                          Класний керівник для {c.name}
                        </label>
                        <select
                          id={`teacher-${c._id}`}
                          className={styles.form__select}
                          value={selectedTeacherId}
                          onChange={(e) => setSelectedTeacherId(e.target.value)}
                        >
                          <option value="">Без класного керівника</option>
                          {teachers.map((t) => (
                            <option key={t._id} value={t._id}>
                              {t.surname} {t.firstname} {t.patronymic}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className={styles.form__actions}>
                        <Button_2
                          text="Зберегти"
                          onClick={() =>
                            handleAssignTeacher(c._id, selectedTeacherId)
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
      </section>
    </div>
  );
};
