import { useState, useEffect } from "react";
import styles from "./ClassHistorySection.module.scss";
import api from "../../../api/axios.js";
import { HISTORY_REASON_LABELS, formatDate } from "../../../utils/labels";

export const ClassHistorySection = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await api.get("/student/my_history", {
          headers: { Authorization: `Bearer ${token}` },
        });
        setData(res.data);
      } catch (err) {
        setError(
          err.response?.data?.message ||
            "Не вдалося завантажити історію навчання",
        );
      } finally {
        setLoading(false);
      }
    };

    fetchHistory();
  }, []);

  const currentClass = data?.currentClass ?? null;
  const history = data?.history ?? [];
  const isEmpty = !currentClass && history.length === 0;

  return (
    <div className={styles.block}>
      <h2>Історія навчання</h2>
      <p className={styles.subtitle}>
        Класи, в яких ви навчались, і причини переведення
      </p>

      {loading && <div className={styles.status}>Завантаження…</div>}
      {error && <div className={styles.error}>{error}</div>}

      {!loading && !error && isEmpty && (
        <p className={styles.empty}>Вас ще не зараховано до жодного класу.</p>
      )}

      {!loading && !error && !isEmpty && (
        <>
          <ol className={styles.timeline}>
            {currentClass && (
              <li
                className={`${styles.timeline__item} ${styles.timeline__item_current}`}
              >
                <div className={styles.timeline__title}>
                  {currentClass.name} · {currentClass.academicYear}
                  <span className={`${styles.tag} ${styles.tag_current}`}>
                    Поточний
                  </span>
                </div>
                <div className={styles.timeline__note}>Навчаєтесь зараз</div>
              </li>
            )}

            {history.map((entry) => (
              <li
                className={styles.timeline__item}
                key={`${entry.name}-${entry.academicYear}-${entry.leftAt}-${entry.reason}`}
              >
                <div className={styles.timeline__title}>
                  {entry.name} · {entry.academicYear}
                </div>
                <div className={styles.timeline__note}>
                  {HISTORY_REASON_LABELS[entry.reason] ?? entry.reason}
                  {formatDate(entry.leftAt) && ` · ${formatDate(entry.leftAt)}`}
                </div>
              </li>
            ))}
          </ol>

          {history.length === 0 && (
            <p className={styles.empty}>
              Раніше ви не навчались в інших класах.
            </p>
          )}
        </>
      )}
    </div>
  );
};
