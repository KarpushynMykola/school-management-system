import { useState, useEffect, useRef } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./TeacherListPage.module.scss";
import detailStyles from "../shared/EntityDetails.module.scss";
import api from "../../../api/axios";
import { useToast } from "../../../context/ToastContext";
import {
  TEACHER_STATUS_LABELS,
  TEACHER_ROLE_LABELS,
  CLASS_STATUS_LABELS,
  formatDate,
  pluralTeachers,
} from "../../../utils/labels.js";
import { useConfirm } from "../../../context/ConfirmContext.jsx";

// ---BUTTONS---
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
// -- INPUTS---
import { Input_1 } from "../../../components/ui/inputs/input_1/Input_1";
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";
import { Pagination } from "../../../components/ui/pagination/Pagination";

const PAGE_LIMIT = 15;
const SEARCH_DEBOUNCE_MS = 350;

const FILTER_OPTIONS = [
  { value: "all", label: "Усі" },
  { value: "active", label: TEACHER_STATUS_LABELS.active },
  { value: "inactive", label: TEACHER_STATUS_LABELS.inactive },
];

const LEADERSHIP_OPTIONS = [
  { value: "all", label: "Керівництво: усі" },
  { value: "assigned", label: "Керують класом" },
  { value: "free", label: "Без активного класу" },
];

const SORT_OPTIONS = [
  { value: "name_asc", label: "ПІБ: А–Я" },
  { value: "name_desc", label: "ПІБ: Я–А" },
  { value: "newest", label: "Найновіші" },
];

export const TeacherListPage = () => {
  const token = localStorage.getItem("token");
  const toast = useToast();
  const confirm = useConfirm();

  // Дані
  const [teachers, setTeachers] = useState([]);

  // Для реєстрації вчителя
  const [firstname, setFirstName] = useState("");
  const [surname, setSurName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  // Для зміни статусу вчителя
  const [selectedStatus, setSelectedStatus] = useState("active");

  // Фільтри, пошук, сортування
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [leadershipFilter, setLeadershipFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name_asc");

  // UI та пагінація
  const [isActive, setIsActive] = useState(false);
  const [item, setItem] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [statusCounts, setStatusCounts] = useState({
    all: 0,
    active: 0,
    inactive: 0,
  });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const listRequestRef = useRef(0);
  const tableRef = useRef(null);

  const fetchTeachers = async (
    targetPage = page,
    targetStatus = statusFilter,
    targetLeadership = leadershipFilter,
    targetSort = sortBy,
    targetSearch = debouncedSearch,
  ) => {
    listRequestRef.current += 1;
    const requestId = listRequestRef.current;
    setLoading(true);
    setListError("");

    try {
      const params = {
        page: targetPage,
        limit: PAGE_LIMIT,
        status: targetStatus,
        sort: targetSort,
      };

      if (targetLeadership !== "all") {
        params.leadership = targetLeadership;
      }

      if (targetSearch) {
        params.search = targetSearch;
      }

      const { data } = await api.get("/user/teachers", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
        params,
      });

      if (listRequestRef.current !== requestId) return;

      setTeachers(Array.isArray(data.teachers) ? data.teachers : []);
      setPagination(data.pagination);
      setStatusCounts(data.counts);

      if (data.pagination.page !== targetPage) {
        setPage(data.pagination.page);
      }
    } catch (err) {
      if (listRequestRef.current !== requestId) return;

      if (err.response) {
        console.error("Помилка валідації токена:", err.response.status);
        setListError(
          err.response.data?.message ||
            "Не вдалося завантажити список вчителів",
        );
      } else {
        console.error("Помилка з'єднання з сервером:", err.message);
        setListError("Помилка з'єднання із сервером");
      }
    } finally {
      if (listRequestRef.current === requestId) {
        setLoading(false);
      }
    }
  };

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;

    const timer = setTimeout(() => {
      setDebouncedSearch(trimmed);
      setPage(1);
      setItem("");
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    fetchTeachers(
      page,
      statusFilter,
      leadershipFilter,
      sortBy,
      debouncedSearch,
    );
  }, [page, statusFilter, leadershipFilter, sortBy, debouncedSearch]);

  const handleSubmit = async (e) => {
    e?.preventDefault();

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
      toast.success(res.data?.message || "Вчителя зареєстровано");

      setFirstName("");
      setSurName("");
      setPatronymic("");
      setEmail("");
      setPassword("");

      await fetchTeachers(
        page,
        statusFilter,
        leadershipFilter,
        sortBy,
        debouncedSearch,
      );
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      toast.error(message);
    }
  };

  const handleChangeStatus = async (teacher) => {
    if (selectedStatus === teacher.status) {
      setItem("");
      return;
    }

    if (selectedStatus === "inactive") {
      const confirmed = await confirm({
        title: "Деактивувати вчителя?",
        message:
          "Вчителя буде деактивовано: він не зможе входити в систему, а керівництво активним класом з нього знімуть.",
        confirmText: "Деактивувати",
        cancelText: "Скасувати",
        variant: "danger",
      });
      if (!confirmed) return;
    }

    try {
      const res = await api.post(
        "/user/teacher_status",
        { teacherId: teacher._id, status: selectedStatus },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      toast.success(res.data.message);

      await fetchTeachers(
        page,
        statusFilter,
        leadershipFilter,
        sortBy,
        debouncedSearch,
      );
      setItem("");
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      toast.error(message);
    }
  };

  const handleStatusChange = (e) => {
    const nextStatus = e.target.value;
    setStatusFilter(nextStatus);
    if (nextStatus === "inactive") {
      setLeadershipFilter("all");
    }
    setPage(1);
    setItem("");
  };

  const handleLeadershipChange = (e) => {
    setLeadershipFilter(e.target.value);
    setPage(1);
    setItem("");
  };

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
    setPage(1);
    setItem("");
  };

  const handleResetFilters = () => {
    setSearchInput("");
    setDebouncedSearch("");
    setStatusFilter("all");
    setLeadershipFilter("all");
    setSortBy("name_asc");
    setPage(1);
    setItem("");
  };

  const handlePageChange = (nextPage) => {
    if (nextPage === page) return;
    setItem("");
    setPage(nextPage);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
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

  const isLeadershipDisabled = statusFilter === "inactive";
  const hasActiveFilters =
    searchInput.trim() !== "" ||
    debouncedSearch !== "" ||
    statusFilter !== "all" ||
    leadershipFilter !== "all" ||
    sortBy !== "name_asc";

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

      <div className={styles.block} ref={tableRef}>
        <div className={detailStyles.listHead}>
          <h2>Список вчителів</h2>

          <div className={detailStyles.toolbar}>
            <input
              type="search"
              className={detailStyles.search}
              placeholder="Пошук за ПІБ, email, предметом"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Пошук вчителів за ПІБ, email, телефоном або предметом"
            />

            <select
              className={detailStyles.filter}
              value={leadershipFilter}
              onChange={handleLeadershipChange}
              disabled={isLeadershipDisabled}
              aria-label="Фільтр за класним керівництвом"
              title={
                isLeadershipDisabled
                  ? "Неактивні вчителі не керують активними класами"
                  : undefined
              }
            >
              {LEADERSHIP_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              className={detailStyles.filter}
              value={statusFilter}
              onChange={handleStatusChange}
              aria-label="Фільтр за статусом"
            >
              {FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label} ({statusCounts[option.value] ?? 0})
                </option>
              ))}
            </select>

            <select
              className={detailStyles.filter}
              value={sortBy}
              onChange={handleSortChange}
              aria-label="Сортування вчителів"
            >
              {SORT_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {hasActiveFilters && (
              <button
                type="button"
                className={detailStyles.resetButton}
                onClick={handleResetFilters}
              >
                Скинути
              </button>
            )}
          </div>
        </div>

        <div className={styles.table}>
          <div className={styles.table__row_button}>
            <div className={styles.table__cell_button}></div>
            <div className={styles.table__row_header}>
              <div className={styles.table__cell_title}>
                <h2>Прізвище</h2>
              </div>
              <div className={styles.table__cell_title}>
                <h2>Ім'я</h2>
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

          {listError && (
            <div
              className={detailStyles.error}
              role="alert"
              style={{ marginTop: 12 }}
            >
              {listError}
            </div>
          )}

          {loading && teachers.length === 0 && (
            <div className={detailStyles.loading} style={{ padding: 16 }}>
              Завантаження…
            </div>
          )}

          {!loading && !listError && teachers.length === 0 && (
            <div className={detailStyles.emptyText} style={{ padding: 16 }}>
              {hasActiveFilters
                ? "Вчителів за цими фільтрами немає"
                : "Вчителів поки немає"}
            </div>
          )}

          <div
            style={{
              opacity: loading && teachers.length > 0 ? 0.5 : 1,
              pointerEvents: loading ? "none" : "auto",
              transition: "opacity 0.15s ease",
            }}
          >
            {teachers.map((t) => {
              const isOpen = item === t._id;
              const isDirector = t.role === "admin";
              const subjectsText =
                Array.isArray(t.subjects) && t.subjects.length > 0
                  ? t.subjects.join(", ")
                  : "";

              const ledClasses =
                isOpen && Array.isArray(t.classes)
                  ? [...t.classes].sort((a, b) => {
                      if (a.status !== b.status) {
                        return a.status === "active" ? -1 : 1;
                      }
                      return (
                        b.academicYear.localeCompare(a.academicYear) ||
                        a.name.localeCompare(b.name, "uk", { numeric: true })
                      );
                    })
                  : [];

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
                          isOpen ? "Сховати деталі" : "Показати деталі вчителя"
                        }
                        aria-expanded={isOpen}
                      >
                        <FaChevronDown size={14} />
                      </button>
                    </div>
                    <div className={styles.table__row}>
                      <div className={styles.table__cell}>{t.surname}</div>
                      <div className={styles.table__cell}>{t.firstname}</div>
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
                        {TEACHER_ROLE_LABELS[t.role] ?? t.role}
                      </div>
                      <div className={styles.table__cell}>
                        <span
                          className={`${detailStyles.pill} ${
                            detailStyles[`pill_${t.status}`] ?? ""
                          }`}
                        >
                          {TEACHER_STATUS_LABELS[t.status] ?? t.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOpen && (
                    <div className={detailStyles.details}>
                      <div className={detailStyles.grid}>
                        <section className={detailStyles.panel}>
                          <h3 className={detailStyles.panel__title}>
                            Дані вчителя
                          </h3>
                          <dl className={detailStyles.facts}>
                            <div className={detailStyles.fact}>
                              <dt>Електронна пошта</dt>
                              <dd>{t.email}</dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>Номер телефону</dt>
                              <dd>{t.phone || "Не вказано"}</dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>Предмети</dt>
                              <dd>{subjectsText || "Не вказано"}</dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>Роль</dt>
                              <dd>{TEACHER_ROLE_LABELS[t.role] ?? t.role}</dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>У системі з</dt>
                              <dd>{formatDate(t.createdAt) || "Не вказано"}</dd>
                            </div>
                          </dl>
                        </section>

                        <section className={detailStyles.panel}>
                          <h3 className={detailStyles.panel__title}>
                            Класне керівництво
                          </h3>
                          {ledClasses.length === 0 ? (
                            <p className={detailStyles.emptyText}>
                              Класним керівником не був і не є
                            </p>
                          ) : (
                            <ol className={detailStyles.timeline}>
                              {ledClasses.map((c) => (
                                <li
                                  key={c._id}
                                  className={`${detailStyles.timeline__item} ${
                                    c.status === "active"
                                      ? detailStyles.timeline__item_current
                                      : ""
                                  }`}
                                >
                                  <div className={detailStyles.timeline__title}>
                                    {c.name} · {c.academicYear}
                                    <span
                                      className={`${detailStyles.tag} ${
                                        c.status === "active"
                                          ? detailStyles.tag_current
                                          : detailStyles.tag_muted
                                      }`}
                                    >
                                      {c.status === "active"
                                        ? "Поточний"
                                        : (CLASS_STATUS_LABELS[c.status] ??
                                          c.status)}
                                    </span>
                                  </div>
                                </li>
                              ))}
                            </ol>
                          )}
                        </section>
                      </div>

                      <div className={detailStyles.manage}>
                        {isDirector ? (
                          <div className={detailStyles.note}>
                            Директор школи: його статус змінювати не можна.
                          </div>
                        ) : (
                          <div className={detailStyles.manage__row}>
                            <div className={detailStyles.field}>
                              <label
                                className={detailStyles.label}
                                htmlFor={`status-${t._id}`}
                              >
                                Статус для {t.surname} {t.firstname}
                              </label>
                              <select
                                id={`status-${t._id}`}
                                className={detailStyles.select}
                                value={selectedStatus}
                                onChange={(e) =>
                                  setSelectedStatus(e.target.value)
                                }
                              >
                                <option value="active">
                                  {TEACHER_STATUS_LABELS.active}
                                </option>
                                <option value="inactive">
                                  {TEACHER_STATUS_LABELS.inactive}
                                </option>
                              </select>
                            </div>
                            <div className={detailStyles.actions}>
                              <Button_2
                                text="Зберегти"
                                onClick={() => handleChangeStatus(t)}
                              />
                            </div>
                            <p className={detailStyles.hint}>
                              Деактивований вчитель не може входити в систему.
                              Якщо він керує активним класом, його знімуть із
                              керівництва.
                            </p>
                          </div>
                        )}

                        <div className={detailStyles.actions}>
                          <button
                            className={detailStyles.cancel}
                            onClick={() => setItem("")}
                          >
                            Закрити
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Pagination
          page={pagination.page}
          totalPages={pagination.totalPages}
          total={pagination.total}
          limit={pagination.limit}
          onPageChange={handlePageChange}
          pluralize={pluralTeachers}
        />
      </div>
    </div>
  );
};
