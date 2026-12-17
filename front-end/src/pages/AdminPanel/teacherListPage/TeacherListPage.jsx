import { useState, useEffect } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./TeacherListPage.module.scss";
import api from "../../../api/axios";

// ---BUTTONS---
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
// -- INPUTS---
import { Input_1 } from "../../../components/ui/inputs/input_1/Input_1";
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";

export const TeacherListPage = () => {
  const token = localStorage.getItem("token");

  //Дані
  const [teachers, setTeachers] = useState([]);

  //Для реєстрації вчителя
  const [firstname, setFirstName] = useState("");
  const [surname, setSurName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  //Для зміни статусу вчителя
  const [selectedStatus, setSelectedStatus] = useState("active");

  //UI
  const [isActive, setIsActive] = useState(false);
  const [item, setItem] = useState("");

  const fetchTeachers = async () => {
    try {
      const { data } = await api.get("/user/teachers", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      setTeachers(data);
    } catch (err) {
      if (err.response) {
        console.error("Помилка валідації токена:", err.response.status);
      } else {
        console.error("Помилка з'єднання з сервером:", err.message);
      }
    }
  };

  useEffect(() => {
    fetchTeachers();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!token) {
      return;
    }

    try {
      const res = await api.post(
        "/auth/teacher_registration",
        {
          firstname,
          surname,
          patronymic,
          email,
          password,
        },
        {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        },
      );
      alert(res.data?.message || "Вчителя зареєстровано");

      setFirstName("");
      setSurName("");
      setPatronymic("");
      setEmail("");
      setPassword("");
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      alert(message);
    }

    fetchTeachers();
  };

  const isActiveClick = () => {
    setIsActive(!isActive);
  };

  const isActiveItemClick = (t) => {
    if (item === t._id) {
      setItem("");
      return;
    }

    setSelectedStatus(t.status);
    setItem(t._id);
  };

  return (
    <div className={styles.container}>
      <HeaderBlock title="Список вчителів" />
      <div className={styles.block}>
        <div className={styles.signOut}>
          <h2>Зареєструйте нового вчителя</h2>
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
              placeholder="Пошта"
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
            <Button_2 text="Зареєструватися" onClick={handleSubmit} />
          </div>
        )}
      </div>
      <div className={styles.block}>
        <div>
          <h2>Список вчителів</h2>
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
                <h2>Предмети</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Номер телефону</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Роль</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Статус</h2>
              </div>
            </div>
          </div>
          {Array.isArray(teachers) &&
            teachers.length > 0 &&
            teachers.map((t) => {
              const isOpen = item === t._id;
              const subjectsText =
                Array.isArray(t.subjects) && t.subjects.length > 0
                  ? t.subjects.join(", ")
                  : "";

              return (
                <div key={t._id}>
                  <div className={styles.table__row_button}>
                    <div className={styles.table__cell_button}>
                      <button
                        className={`${styles.button} ${
                          isOpen ? styles.button_open : ""
                        }`}
                        onClick={() => isActiveItemClick(t)}
                        aria-label={
                          isOpen ? "Сховати форму" : "Змінити статус вчителя"
                        }
                        aria-expanded={isOpen}
                      >
                        <FaChevronDown size={14} />
                      </button>
                    </div>
                    <div className={styles.table__row}>
                      <div className={styles.table__cell}>{t.firstname}</div>
                      <div className={styles.table__cell}>{t.surname}</div>
                      <div className={styles.table__cell}>{t.patronymic}</div>
                      <div
                        className={
                          subjectsText
                            ? styles.table__cell
                            : styles.table__cell_red
                        }
                      >
                        {subjectsText || "Не вказано"}
                      </div>
                      <div
                        className={
                          t.phone ? styles.table__cell : styles.table__cell_red
                        }
                      >
                        {t.phone || "Не вказано"}
                      </div>
                      <div className={styles.table__cell}>
                        {t.role === "admin" ? "Адмін" : "Вчитель"}
                      </div>
                      <div className={styles.table__cell}>
                        {t.status === "active" ? "Активний" : "Не активний"}
                      </div>
                    </div>
                  </div>
                  {isOpen && (
                    <div className={styles.form}>
                      <div className={styles.form__field}>
                        <label
                          className={styles.form__label}
                          htmlFor={`status-${t._id}`}
                        >
                          Статус для {t.surname} {t.firstname}
                        </label>
                        <select
                          id={`status-${t._id}`}
                          className={styles.form__select}
                          value={selectedStatus}
                          onChange={(e) => setSelectedStatus(e.target.value)}
                        >
                          <option value="active">Активний</option>
                          <option value="inactive">Не активний</option>
                        </select>
                      </div>
                      <div className={styles.form__actions}>
                        <Button_2 text="Зберегти" />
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
