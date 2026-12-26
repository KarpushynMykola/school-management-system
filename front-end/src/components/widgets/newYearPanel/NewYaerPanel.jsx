import { useState } from "react";
import { FaArrowRight, FaExclamationTriangle } from "react-icons/fa";
import styles from "./NewYearPanel.module.scss";
import api from "../../../api/axios.js";
import { useConfirm } from "../../../context/ConfirmContext.jsx";

// ---COMPONENTS---
import { Button_2 } from "../../ui/buttons/button_2/Button_2.jsx";
import { Input_1 } from "../../ui/inputs/input_1/Input_1.jsx";

const YEAR_REGEX = /^(\d{4})\/(\d{4})$/;

const ACTION_LABELS = {
  promote: "Перехід",
  merge: "Об'єднання з існуючим",
  graduate: "Випуск",
  manual: "Вручну",
};

const getSuggestedYear = (classes) => {
  const years = (Array.isArray(classes) ? classes : [])
    .filter((c) => c.status === "active")
    .map((c) => Number(c.academicYear?.slice(0, 4)))
    .filter(Boolean);

  if (years.length === 0) return "";

  const next = Math.max(...years) + 1;
  return `${next}/${next + 1}`;
};

export const NewYearPanel = ({ classes = [], onDone }) => {
  const confirm = useConfirm();
  const token = localStorage.getItem("token");
  const headers = { Authorization: `Bearer ${token}` };

  const [isOpen, setIsOpen] = useState(false);
  const [year, setYear] = useState("");
  const [plan, setPlan] = useState(null);
  const [loading, setLoading] = useState(false);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const openPanel = () => {
    setYear(getSuggestedYear(classes));
    setPlan(null);
    setError("");
    setSuccess("");
    setIsOpen(true);
  };

  const closePanel = () => {
    setPlan(null);
    setError("");
    setIsOpen(false);
  };

  const handleYearChange = (e) => {
    setYear(e.target.value);
    setPlan(null);
    setError("");
  };

  const loadPlan = async () => {
    if (loading) return;

    setError("");
    setSuccess("");
    setPlan(null);

    const match = YEAR_REGEX.exec(year.trim());
    if (!match || Number(match[2]) !== Number(match[1]) + 1) {
      setError("Вкажіть рік у форматі 2027/2028 (послідовні роки)");
      return;
    }

    setLoading(true);

    try {
      const { data } = await api.get("/class/new_year_preview", {
        headers,
        params: { academicYear: year.trim() },
      });
      setPlan(data);
    } catch (err) {
      setError(err.response?.data?.message || "Помилка з’єднання із сервером");
    } finally {
      setLoading(false);
    }
  };

  const applyPlan = async () => {
    if (applying || !plan) return;

    const confirmed = await confirm({
      title: `Перехід на ${plan.targetYear} навчальний рік`,
      message:
        `Класи ${plan.sourceYear} буде закрито, учнів переведено або випущено.\n` +
        `Цю дію не можна скасувати.`,
      confirmText: "Виконати перехід",
      cancelText: "Скасувати",
      variant: "danger",
    });
    if (!confirmed) return;

    setApplying(true);
    setError("");

    try {
      const { data } = await api.post(
        "/class/new_year",
        { academicYear: plan.targetYear },
        { headers },
      );

      setSuccess(data.message);
      setPlan(null);
      setIsOpen(false);
      onDone?.();
    } catch (err) {
      setError(err.response?.data?.message || "Помилка з’єднання із сервером");
    } finally {
      setApplying(false);
    }
  };

  const getActionKey = (item) =>
    item.action === "promote" && item.targetExists ? "merge" : item.action;

  const canApply =
    plan &&
    plan.blockers.length === 0 &&
    plan.totals.promote + plan.totals.graduate > 0;

  return (
    <section className={styles.block}>
      <div className={styles.head}>
        <div>
          <h2>Новий навчальний рік</h2>
          <p className={styles.head__text}>
            Закриває класи минулого року та переводить учнів у наступні класи
          </p>
        </div>
        {!isOpen && <Button_2 text="Підготувати перехід" onClick={openPanel} />}
      </div>

      {success && <div className={styles.success}>{success}</div>}

      {isOpen && (
        <div className={styles.body}>
          <div className={styles.controls}>
            <div className={styles.field}>
              <Input_1
                type="text"
                placeholder="Новий навчальний рік (2027/2028)"
                value={year}
                onChange={handleYearChange}
              />
            </div>
            <Button_2
              text={loading ? "Формування…" : "Переглянути план"}
              onClick={loadPlan}
            />
            <button className={styles.cancel} onClick={closePanel}>
              Закрити
            </button>
          </div>

          {error && (
            <div className={styles.error} role="alert">
              {error}
            </div>
          )}

          {plan && (
            <>
              {plan.blockers.map((blocker) => (
                <div className={styles.blocker} key={blocker}>
                  <FaExclamationTriangle size={18} />
                  <span>{blocker}</span>
                </div>
              ))}

              <div className={styles.summary}>
                <span className={styles.chip}>
                  Перехід: <b>{plan.totals.promote}</b>
                </span>
                <span className={styles.chip}>
                  Випуск: <b>{plan.totals.graduate}</b>
                </span>
                {plan.totals.manual > 0 && (
                  <span className={`${styles.chip} ${styles.chip_warn}`}>
                    Вручну: <b>{plan.totals.manual}</b>
                  </span>
                )}
                <span className={styles.chip}>
                  Учнів задіяно: <b>{plan.totals.students}</b>
                </span>
              </div>

              {plan.items.length > 0 && (
                <div className={styles.table}>
                  <div className={`${styles.row} ${styles.row_header}`}>
                    <div>Клас {plan.sourceYear}</div>
                    <div>Новий клас {plan.targetYear}</div>
                    <div>Учнів</div>
                    <div>Дія</div>
                  </div>

                  {plan.items.map((item) => {
                    const actionKey = getActionKey(item);

                    return (
                      <div className={styles.row} key={item.classId}>
                        <div className={styles.row__name}>{item.name}</div>
                        <div className={styles.row__target}>
                          {item.action === "promote" && (
                            <>
                              <FaArrowRight size={12} />
                              {item.targetName}
                            </>
                          )}
                          {item.action === "graduate" && (
                            <span className={styles.muted}>
                              Випуск зі школи
                            </span>
                          )}
                          {item.action === "manual" && (
                            <span className={styles.muted}>{item.reason}</span>
                          )}
                        </div>
                        <div>{item.studentsCount}</div>
                        <div>
                          <span
                            className={`${styles.badge} ${styles[`badge_${actionKey}`]}`}
                          >
                            {ACTION_LABELS[actionKey]}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <p className={styles.note}>
                Класних керівників у нових класах потрібно призначити заново.
                Перші класи створюйте вручну, бо вступників реєструє
                адміністратор.
              </p>

              <div className={styles.actions}>
                {canApply && (
                  <Button_2
                    text={applying ? "Виконання…" : "Підтвердити перехід"}
                    onClick={applyPlan}
                  />
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
};
