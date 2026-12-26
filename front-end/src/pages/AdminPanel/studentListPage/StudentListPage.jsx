import { useState, useEffect, useRef } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./StudentListPage.module.scss";
import detailStyles from "../shared/EntityDetails.module.scss";
import api from "../../../api/axios";
import { useToast } from "../../../context/ToastContext";
import {
  STUDENT_STATUS_LABELS,
  HISTORY_REASON_LABELS,
  formatDate,
  calculateAge,
  pluralYears,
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
  { value: "active", label: STUDENT_STATUS_LABELS.active },
  { value: "graduated", label: STUDENT_STATUS_LABELS.graduated },
  { value: "left", label: STUDENT_STATUS_LABELS.left },
];

const SORT_OPTIONS = [
  { value: "name_asc", label: "ПІБ: А–Я" },
  { value: "name_desc", label: "ПІБ: Я–А" },
  { value: "newest", label: "Найновіші" },
  { value: "youngest", label: "Вік: спочатку молодші" },
  { value: "oldest", label: "Вік: спочатку старші" },
];

export const StudentListPage = () => {
  const token = localStorage.getItem("token");
  const toast = useToast();
  const confirm = useConfirm();

  // Дані
  const [students, setStudents] = useState([]);
  const [classes, setClasses] = useState([]);

  // Для реєстрації учня
  const [firstname, setFirstName] = useState("");
  const [surname, setSurName] = useState("");
  const [patronymic, setPatronymic] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [birthDate, setBirthDate] = useState("");

  // Для розгорнутого рядка
  const [selectedClassId, setSelectedClassId] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("active");

  // Фільтри, пошук, сортування
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [classFilter, setClassFilter] = useState("all");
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
    graduated: 0,
    left: 0,
  });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const listRequestRef = useRef(0);
  const tableRef = useRef(null);

  const fetchClasses = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const { data } = await api.get("/class/classes", { headers });
      setClasses(Array.isArray(data) ? data : []);
    } catch (err) {
      if (err.response) {
        console.error("Помилка валідації токена:", err.response.status);
      } else {
        console.error("Помилка з'єднання з сервером:", err.message);
      }
    }
  };

  const fetchStudents = async (
    targetPage = page,
    targetStatus = statusFilter,
    targetClassId = classFilter,
    targetSort = sortBy,
    targetSearch = debouncedSearch,
  ) => {
    listRequestRef.current += 1;
    const requestId = listRequestRef.current;
    setLoading(true);
    setListError("");

    try {
      const headers = { Authorization: `Bearer ${token}` };
      const params = {
        page: targetPage,
        limit: PAGE_LIMIT,
        status: targetStatus,
        sort: targetSort,
      };

      if (targetClassId !== "all") {
        params.classId = targetClassId;
      }

      if (targetSearch) {
        params.search = targetSearch;
      }

      const { data } = await api.get("/student/students", { headers, params });

      if (listRequestRef.current !== requestId) return;

      setStudents(Array.isArray(data.students) ? data.students : []);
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
          err.response.data?.message || "Не вдалося завантажити список учнів",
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
    fetchClasses();
  }, []);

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
    fetchStudents(page, statusFilter, classFilter, sortBy, debouncedSearch);
  }, [page, statusFilter, classFilter, sortBy, debouncedSearch]);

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
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      toast.success(res.data?.message || "Учня зареєстровано");

      setFirstName("");
      setSurName("");
      setPatronymic("");
      setEmail("");
      setPassword("");
      setBirthDate("");

      await fetchStudents(
        page,
        statusFilter,
        classFilter,
        sortBy,
        debouncedSearch,
      );
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      toast.error(message);
    }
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
      toast.success(res.data.message);

      await fetchStudents(
        page,
        statusFilter,
        classFilter,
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

  const handleChangeStatus = async (student) => {
    if (selectedStatus === student.status) {
      setItem("");
      return;
    }

    if (selectedStatus === "left") {
      const confirmed = await confirm({
        title: "Позначити учня як вибулого?",
        message: "Учня буде позначено як такого, що вибув, і знято з класу.",
        confirmText: "Підтвердити",
        cancelText: "Скасувати",
        variant: "danger",
      });
      if (!confirmed) return;
    }

    try {
      const res = await api.post(
        "/student/student_status",
        { studentId: student._id, status: selectedStatus },
        {
          headers: { Authorization: `Bearer ${token}` },
        },
      );
      toast.success(res.data.message);

      await fetchStudents(
        page,
        statusFilter,
        classFilter,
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
    if (nextStatus === "left" || nextStatus === "graduated") {
      setClassFilter("all");
    }
    setPage(1);
    setItem("");
  };

  const handleClassFilterChange = (e) => {
    setClassFilter(e.target.value);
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
    setClassFilter("all");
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
    setSelectedStatus(s.status);
    setItem(s._id);
  };

  const activeClasses = classes.filter((c) => c.status === "active");
  const isClassFilterDisabled =
    statusFilter === "left" || statusFilter === "graduated";
  const hasActiveFilters =
    searchInput.trim() !== "" ||
    debouncedSearch !== "" ||
    statusFilter !== "all" ||
    classFilter !== "all" ||
    sortBy !== "name_asc";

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
              placeholder="Електронна пошта"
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
              placeholder="Дата народження"
              value={birthDate}
              onChange={(e) => setBirthDate(e.target.value)}
              required
            />
            <Button_2 text="Зареєструватися" onClick={handleSubmit} />
          </div>
        )}
      </div>

      <div className={styles.block} ref={tableRef}>
        <div className={detailStyles.listHead}>
          <h2>Список учнів</h2>

          <div className={detailStyles.toolbar}>
            <input
              type="search"
              className={detailStyles.search}
              placeholder="Пошук за ПІБ або email"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Пошук учнів за ПІБ або email"
            />

            <select
              className={detailStyles.filter}
              value={classFilter}
              onChange={handleClassFilterChange}
              disabled={isClassFilterDisabled}
              aria-label="Фільтр за класом"
              title={
                isClassFilterDisabled
                  ? "Фільтр за активним класом доступний для статусів «Усі» та «Активний»"
                  : undefined
              }
            >
              <option value="all">Усі класи</option>
              <option value="none">Без класу</option>
              {activeClasses.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} ({c.academicYear})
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
              aria-label="Сортування учнів"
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

          {listError && (
            <div
              className={detailStyles.error}
              role="alert"
              style={{ marginTop: 12 }}
            >
              {listError}
            </div>
          )}

          {loading && students.length === 0 && (
            <div className={detailStyles.loading} style={{ padding: 16 }}>
              Завантаження…
            </div>
          )}

          {!loading && !listError && students.length === 0 && (
            <div className={detailStyles.emptyText} style={{ padding: 16 }}>
              {hasActiveFilters
                ? "Учнів за цими фільтрами немає"
                : "Учнів поки немає"}
            </div>
          )}

          <div
            style={{
              opacity: loading && students.length > 0 ? 0.5 : 1,
              pointerEvents: loading ? "none" : "auto",
              transition: "opacity 0.15s ease",
            }}
          >
            {students.map((s) => {
              const isOpen = item === s._id;
              const age = calculateAge(s.birthDate);
              const hasClass = s.classId && typeof s.classId === "object";
              const classLabel = hasClass
                ? `${s.classId.name} (${s.classId.academicYear})`
                : "Не призначено";
              const history =
                isOpen && Array.isArray(s.classHistory)
                  ? [...s.classHistory].sort(
                      (a, b) => new Date(b.leftAt) - new Date(a.leftAt),
                    )
                  : [];

              return (
                <div key={s._id}>
                  <div className={styles.table__row_button}>
                    <div className={styles.table__cell_button}>
                      <button
                        className={`${styles.button} ${
                          isOpen ? styles.button_open : ""
                        }`}
                        onClick={() => isActiveItemClick(s)}
                        aria-label={
                          isOpen ? "Сховати деталі" : "Показати деталі учня"
                        }
                        aria-expanded={isOpen}
                      >
                        <FaChevronDown size={14} />
                      </button>
                    </div>
                    <div className={styles.table__row}>
                      <div className={styles.table__cell}>{s.surname}</div>
                      <div className={styles.table__cell}>{s.firstname}</div>
                      <div className={styles.table__cell}>{s.patronymic}</div>
                      <div className={styles.table__cell}>{age ?? "—"}</div>
                      <div
                        className={
                          s.status === "active" && !hasClass
                            ? styles.table__cell_red
                            : styles.table__cell
                        }
                      >
                        {hasClass ? (
                          s.classId.name
                        ) : s.status === "active" ? (
                          "Не призначено"
                        ) : (
                          <span className={detailStyles.muted}>—</span>
                        )}
                      </div>
                      <div className={styles.table__cell}>
                        <span
                          className={`${detailStyles.pill} ${
                            detailStyles[`pill_${s.status}`] ?? ""
                          }`}
                        >
                          {STUDENT_STATUS_LABELS[s.status] ?? s.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOpen && (
                    <div className={detailStyles.details}>
                      <div className={detailStyles.grid}>
                        <section className={detailStyles.panel}>
                          <h3 className={detailStyles.panel__title}>
                            Дані учня
                          </h3>
                          <dl className={detailStyles.facts}>
                            <div className={detailStyles.fact}>
                              <dt>Електронна пошта</dt>
                              <dd>{s.email}</dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>Дата народження</dt>
                              <dd>
                                {formatDate(s.birthDate) || "Не вказано"}
                                {age !== null &&
                                  ` · ${age} ${pluralYears(age)}`}
                              </dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>Поточний клас</dt>
                              <dd>
                                {s.status === "active" ? classLabel : "—"}
                              </dd>
                            </div>
                            <div className={detailStyles.fact}>
                              <dt>У системі з</dt>
                              <dd>{formatDate(s.createdAt) || "Не вказано"}</dd>
                            </div>
                          </dl>
                        </section>

                        <section className={detailStyles.panel}>
                          <h3 className={detailStyles.panel__title}>
                            Історія класів
                          </h3>
                          {s.status !== "active" && history.length === 0 ? (
                            <p className={detailStyles.emptyText}>
                              Історії класів немає
                            </p>
                          ) : s.status === "active" &&
                            !hasClass &&
                            history.length === 0 ? (
                            <p className={detailStyles.emptyText}>
                              Ще не навчався в жодному класі
                            </p>
                          ) : (
                            <ol className={detailStyles.timeline}>
                              {s.status === "active" && hasClass && (
                                <li
                                  className={`${detailStyles.timeline__item} ${detailStyles.timeline__item_current}`}
                                >
                                  <div className={detailStyles.timeline__title}>
                                    {s.classId.name} · {s.classId.academicYear}
                                    <span
                                      className={`${detailStyles.tag} ${detailStyles.tag_current}`}
                                    >
                                      Поточний
                                    </span>
                                  </div>
                                  <div className={detailStyles.timeline__note}>
                                    Навчається зараз
                                  </div>
                                </li>
                              )}
                              {history.map((h) => (
                                <li
                                  className={detailStyles.timeline__item}
                                  key={`${h.classId}-${h.leftAt}-${h.reason}`}
                                >
                                  <div className={detailStyles.timeline__title}>
                                    {h.name} · {h.academicYear}
                                  </div>
                                  <div className={detailStyles.timeline__note}>
                                    {HISTORY_REASON_LABELS[h.reason] ??
                                      h.reason}
                                    {formatDate(h.leftAt) &&
                                      ` · ${formatDate(h.leftAt)}`}
                                  </div>
                                </li>
                              ))}
                            </ol>
                          )}
                        </section>
                      </div>

                      <div className={detailStyles.manage}>
                        <div className={detailStyles.manage__row}>
                          {s.status === "active" ? (
                            <>
                              <div className={detailStyles.field}>
                                <label
                                  className={detailStyles.label}
                                  htmlFor={`class-${s._id}`}
                                >
                                  Клас для {s.surname} {s.firstname}
                                </label>
                                <select
                                  id={`class-${s._id}`}
                                  className={detailStyles.select}
                                  value={selectedClassId}
                                  onChange={(e) =>
                                    setSelectedClassId(e.target.value)
                                  }
                                >
                                  <option value="">Без класу</option>
                                  {activeClasses.map((c) => (
                                    <option key={c._id} value={c._id}>
                                      {c.name} ({c.academicYear})
                                    </option>
                                  ))}
                                </select>
                              </div>
                              <div className={detailStyles.actions}>
                                <Button_2
                                  text="Зберегти клас"
                                  onClick={() =>
                                    handleAssignStudent(s._id, selectedClassId)
                                  }
                                />
                              </div>
                            </>
                          ) : (
                            <p className={detailStyles.hint}>
                              Клас можна змінити лише активному учню.
                            </p>
                          )}
                        </div>

                        <div className={detailStyles.manage__row}>
                          <div className={detailStyles.field}>
                            <label
                              className={detailStyles.label}
                              htmlFor={`status-${s._id}`}
                            >
                              Статус учня
                            </label>
                            <select
                              id={`status-${s._id}`}
                              className={detailStyles.select}
                              value={selectedStatus}
                              onChange={(e) =>
                                setSelectedStatus(e.target.value)
                              }
                              disabled={s.status === "graduated"}
                            >
                              <option value="active">
                                {STUDENT_STATUS_LABELS.active}
                              </option>
                              <option value="left">
                                {STUDENT_STATUS_LABELS.left}
                              </option>
                              {s.status === "graduated" && (
                                <option value="graduated">
                                  {STUDENT_STATUS_LABELS.graduated}
                                </option>
                              )}
                            </select>
                          </div>
                          <div className={detailStyles.actions}>
                            {s.status !== "graduated" && (
                              <Button_2
                                text="Змінити статус"
                                onClick={() => handleChangeStatus(s)}
                              />
                            )}
                          </div>
                          <p className={detailStyles.hint}>
                            {s.status === "graduated"
                              ? "Статус випускника змінюється лише переходом на новий навчальний рік."
                              : s.status === "left"
                                ? "Після повернення до активних клас потрібно призначити окремо."
                                : "Статус «Вибув» знімає учня з класу й забороняє вхід у систему."}
                          </p>
                        </div>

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
        />
      </div>
    </div>
  );
};
