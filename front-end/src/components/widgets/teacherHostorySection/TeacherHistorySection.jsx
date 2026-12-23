import { useState, useEffect } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./TeacherHistorySection.module.scss";
import api from "../../../api/axios.js";
import {
  CLASS_STATUS_LABELS,
  HISTORY_REASON_SHORT_LABELS,
  pluralStudents,
} from "../../../utils/labels";

export const TeachingHistorySection = () => {
  const [classes, setClasses] = useState([]);
  const [openIds, setOpenIds] = useState(new Set());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/class/my_teaching_history", {
          headers: { Authorization: `Bearer ${token}` },
        });

        const list = res.data.classes ?? [];
        setClasses(list);
        setOpenIds(
          new Set(list.filter((c) => c.status === "active").map((c) => c._id)),
        );
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Не вдалося завантажити історію класного керівництва",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const toggle = (id) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  return (
    <div className={styles.block}>
      <h2>Класне керівництво</h2>
      <p className={styles.subtitle}>
        Класи, якими ви керували, і учні в кожному з них
      </p>

      {loading && <div className={styles.status}>Завантаження…</div>}
      {error && <div className={styles.error}>{error}</div>}

      {!loading && !error && classes.length === 0 && (
        <p className={styles.empty}>
          Ви ще не були класним керівником жодного класу.
        </p>
      )}

      {!loading && !error && classes.length > 0 && (
        <ol className={styles.timeline}>
          {classes.map((c) => {
            const isOpen = openIds.has(c._id);
            const isCurrent = c.status === "active";

            return (
              <li
                key={c._id}
                className={`${styles.timeline__item} ${
                  isCurrent ? styles.timeline__item_current : ""
                }`}
              >
                <button
                  className={styles.head}
                  onClick={() => toggle(c._id)}
                  aria-expanded={isOpen}
                >
                  <span className={styles.timeline__title}>
                    {c.name} · {c.academicYear}
                    <span
                      className={`${styles.tag} ${
                        isCurrent ? styles.tag_current : styles.tag_muted
                      }`}
                    >
                      {isCurrent
                        ? "Поточний"
                        : (CLASS_STATUS_LABELS[c.status] ?? c.status)}
                    </span>
                  </span>
                  <span className={styles.head__meta}>
                    {c.students.length} {pluralStudents(c.students.length)}
                  </span>
                  <FaChevronDown
                    size={14}
                    className={`${styles.head__icon} ${
                      isOpen ? styles.head__icon_open : ""
                    }`}
                  />
                </button>

                {isOpen &&
                  (c.students.length === 0 ? (
                    <p className={styles.emptyInner}>У класі немає учнів.</p>
                  ) : (
                    <ol className={styles.students}>
                      {c.students.map((s, index) => (
                        <li className={styles.student} key={s._id}>
                          <span className={styles.student__number}>
                            {index + 1}
                          </span>
                          <span>
                            {s.surname} {s.firstname} {s.patronymic}
                          </span>
                          {s.outcome && (
                            <span className={styles.student__outcome}>
                              {HISTORY_REASON_SHORT_LABELS[s.outcome] ??
                                s.outcome}
                            </span>
                          )}
                        </li>
                      ))}
                    </ol>
                  ))}
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};
