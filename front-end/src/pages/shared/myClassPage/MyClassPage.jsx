import { useState, useEffect } from "react";
import {
  FaSchool,
  FaCalendarAlt,
  FaChalkboardTeacher,
  FaUsers,
  FaInfoCircle,
} from "react-icons/fa";
import styles from "./MyClassPage.module.scss";
import { useAuth } from "../../../context/AuthContext";
import api from "../../../api/axios";

// ---COMPONENTS---
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";

const CLASS_STATUS_LABELS = {
  active: "Активний",
  graduated: "Випущений",
  archived: "В архіві",
};

const getFullName = (person) =>
  [person?.surname, person?.firstname, person?.patronymic]
    .filter(Boolean)
    .join(" ");

const formatDate = (value) => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toLocaleDateString("uk-UA");
};

export const MyClassPage = () => {
  const { user } = useAuth();
  const isTeacher = user?.role === "teacher";

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchMyClass = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/class/my_class", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(res.data);
      } catch (err) {
        setError(
          err.response?.data?.message || "Не вдалося завантажити дані класу",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchMyClass();
  }, []);

  const classInfo = data?.class;
  const students = data?.students ?? [];
  const teacherSubjects =
    Array.isArray(data?.teacher?.subjects) && data.teacher.subjects.length > 0
      ? data.teacher.subjects.join(", ")
      : "";

  const infoCards = classInfo
    ? [
        {
          id: "class",
          label: "Клас",
          value: classInfo.name,
          icon: FaSchool,
          color: "#2978b9",
        },
        {
          id: "year",
          label: "Навчальний рік",
          value: classInfo.academicYear,
          icon: FaCalendarAlt,
          color: "#29b68b",
        },
        isTeacher
          ? {
              id: "status",
              label: "Статус класу",
              value: CLASS_STATUS_LABELS[classInfo.status] ?? classInfo.status,
              icon: FaInfoCircle,
              color: "#7c5cbf",
            }
          : {
              id: "teacher",
              label: "Класний керівник",
              value: data.teacher ? getFullName(data.teacher) : "Не призначено",
              hint: teacherSubjects,
              icon: FaChalkboardTeacher,
              color: "#7c5cbf",
            },
        {
          id: "count",
          label: "Учнів у класі",
          value: students.length,
          icon: FaUsers,
          color: "#e0903a",
        },
      ]
    : [];

  const columns = isTeacher ? "50px 1.2fr 1fr 1.2fr 1.6fr 1fr" : "50px 1fr";

  return (
    <div className={styles.container}>
      <HeaderBlock title="Мій клас" />

      {loading && <div className={styles.status}>Завантаження…</div>}
      {error && <div className={styles.error}>{error}</div>}

      {!loading && !error && !classInfo && (
        <div className={styles.block}>
          <div className={styles.empty}>
            <FaInfoCircle size={22} />
            <span>
              {isTeacher
                ? "Вам ще не призначено клас. Зверніться до адміністратора."
                : "Вас ще не зараховано до класу. Зверніться до адміністратора."}
            </span>
          </div>
        </div>
      )}

      {classInfo && (
        <>
          <div className={styles.info}>
            {infoCards.map((card) => {
              const Icon = card.icon;

              return (
                <div
                  className={styles.card}
                  key={card.id}
                  style={{ "--accent": card.color }}
                >
                  <div className={styles.card__icon}>
                    <Icon size={22} />
                  </div>
                  <div>
                    <div className={styles.card__value}>{card.value}</div>
                    <div className={styles.card__label}>{card.label}</div>
                    {card.hint && (
                      <div className={styles.card__hint}>{card.hint}</div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className={styles.block}>
            <h2>{isTeacher ? "Учні класу" : "Однокласники"}</h2>

            {students.length === 0 ? (
              <div className={styles.status}>У класі ще немає учнів</div>
            ) : (
              <div className={styles.table} style={{ "--cols": columns }}>
                <div className={`${styles.row} ${styles.row_header}`}>
                  <div>№</div>
                  {isTeacher ? (
                    <>
                      <div>Прізвище</div>
                      <div>Ім'я</div>
                      <div>По-батькові</div>
                      <div>Пошта</div>
                      <div>Дата народження</div>
                    </>
                  ) : (
                    <div>Учень</div>
                  )}
                </div>

                {students.map((s, index) => (
                  <div className={styles.row} key={s._id}>
                    <div className={styles.row__number}>{index + 1}</div>
                    {isTeacher ? (
                      <>
                        <div>{s.surname}</div>
                        <div>{s.firstname}</div>
                        <div>{s.patronymic}</div>
                        <div className={styles.row__email}>{s.email}</div>
                        <div>{formatDate(s.birthDate) || "Не вказано"}</div>
                      </>
                    ) : (
                      <div>
                        {getFullName(s)}
                        {s._id === user?._id && (
                          <span className={styles.you}>це ви</span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};
