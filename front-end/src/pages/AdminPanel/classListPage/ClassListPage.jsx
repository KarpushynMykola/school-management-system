import { useState, useEffect, useRef } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./ClassListPage.module.scss";
import detailStyles from "../shared/EntityDetails.module.scss";
import api from "../../../api/axios";
import { useToast } from "../../../context/ToastContext";
import {
  CLASS_STATUS_LABELS,
  formatDate,
  calculateAge,
  pluralYears,
  pluralStudents,
  pluralClasses,
} from "../../../utils/labels";

import { NewYearPanel } from "../../../components/widgets/newYearPanel/NewYaerPanel.jsx";
// ---BUTTONS---
import { Button_2 } from "../../../components/ui/buttons/button_2/Button_2";
// -- INPUTS---
import { Input_1 } from "../../../components/ui/inputs/input_1/Input_1";
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock";
import { Pagination } from "../../../components/ui/pagination/Pagination";

const PAGE_LIMIT = 15;
const SEARCH_DEBOUNCE_MS = 350;
const YEAR_MS = 365.25 * 24 * 60 * 60 * 1000;

const TEACHER_FILTER_OPTIONS = [
  { value: "all", label: "Керівник: усі" },
  { value: "assigned", label: "З керівником" },
  { value: "none", label: "Без керівника" },
];

const FILL_FILTER_OPTIONS = [
  { value: "all", label: "Наповненість: усі" },
  { value: "filled", label: "З учнями" },
  { value: "empty", label: "Порожні (без учнів)" },
];

const SORT_OPTIONS = [
  { value: "name_asc", label: "Назва: 1–11" },
  { value: "name_desc", label: "Назва: 11–1" },
  { value: "students_desc", label: "Учнів: спочатку більше" },
  { value: "students_asc", label: "Учнів: спочатку менше" },
  { value: "newest", label: "Найновіші" },
];

const buildStats = (students) => {
  const items = students
    .map((s) => {
      const dob = new Date(s.birthDate);
      return {
        fullName: `${s.surname} ${s.firstname}`,
        age: calculateAge(s.birthDate),
        years: Number.isNaN(dob.getTime())
          ? null
          : (Date.now() - dob.getTime()) / YEAR_MS,
      };
    })
    .filter((item) => item.age !== null && item.years !== null);

  if (items.length === 0) return null;

  const avg = items.reduce((sum, item) => sum + item.years, 0) / items.length;
  const youngest = items.reduce((min, item) =>
    item.years < min.years ? item : min,
  );
  const oldest = items.reduce((max, item) =>
    item.years > max.years ? item : max,
  );

  return { avg, youngest, oldest };
};

const getBusyTeachers = (allClasses, currentClass) => {
  const busy = new Map();

  for (const other of allClasses) {
    if (
      other._id !== currentClass._id &&
      other.academicYear === currentClass.academicYear &&
      other.teacher_id &&
      typeof other.teacher_id === "object"
    ) {
      busy.set(other.teacher_id._id, other.name);
    }
  }

  return busy;
};

export const ClassListPage = () => {
  const token = localStorage.getItem("token");
  const toast = useToast();

  // Дані
  const [classes, setClasses] = useState([]);
  const [allClasses, setAllClasses] = useState([]);
  const [teachers, setTeachers] = useState([]);

  // Для форми створення класу
  const [name, setName] = useState("");
  const [academicYear, setAcademicYear] = useState("");

  // Для прив'язування класного керівника
  const [selectedTeacherId, setSelectedTeacherId] = useState("");

  // Для деталей розгорнутого класу
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const requestRef = useRef(0);

  // Фільтри, пошук, сортування
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [teacherFilter, setTeacherFilter] = useState("all");
  const [fillFilter, setFillFilter] = useState("all");
  const [academicYearFilter, setAcademicYearFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name_asc");

  // Для UI та пагінації
  const [isActive, setIsActive] = useState(false);
  const [item, setItem] = useState("");
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState("");

  const listRequestRef = useRef(0);
  const tableRef = useRef(null);

  const fetchReferenceData = async () => {
    try {
      const headers = { Authorization: `Bearer ${token}` };
      const [allClassesRes, teachersRes] = await Promise.all([
        api.get("/class/classes", { headers }),
        api.get("/user/teachers", { headers }),
      ]);

      setAllClasses(
        Array.isArray(allClassesRes.data) ? allClassesRes.data : [],
      );
      setTeachers(
        Array.isArray(teachersRes.data)
          ? teachersRes.data.filter((t) => t.status === "active")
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

  const fetchClasses = async (
    targetPage = page,
    targetTeacher = teacherFilter,
    targetFill = fillFilter,
    targetAcademicYear = academicYearFilter,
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
        sort: targetSort,
      };

      if (targetTeacher !== "all") {
        params.teacher = targetTeacher;
      }

      if (targetFill !== "all") {
        params.fill = targetFill;
      }

      if (targetAcademicYear !== "all") {
        params.academicYear = targetAcademicYear;
      }

      if (targetSearch) {
        params.search = targetSearch;
      }

      const { data } = await api.get("/class/classes", { headers, params });

      if (listRequestRef.current !== requestId) return;

      setClasses(Array.isArray(data.classes) ? data.classes : []);
      setPagination(data.pagination);

      if (data.pagination.page !== targetPage) {
        setPage(data.pagination.page);
      }
    } catch (err) {
      if (listRequestRef.current !== requestId) return;

      if (err.response) {
        console.error("Помилка валідації токена:", err.response.status);
        setListError(
          err.response.data?.message || "Не вдалося завантажити список класів",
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

  const closeDetails = () => {
    requestRef.current += 1;
    setItem("");
  };

  useEffect(() => {
    fetchReferenceData();
  }, []);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (trimmed === debouncedSearch) return;

    const timer = setTimeout(() => {
      closeDetails();
      setDebouncedSearch(trimmed);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    fetchClasses(
      page,
      teacherFilter,
      fillFilter,
      academicYearFilter,
      sortBy,
      debouncedSearch,
    );
  }, [
    page,
    teacherFilter,
    fillFilter,
    academicYearFilter,
    sortBy,
    debouncedSearch,
  ]);

  const loadDetails = async (classId) => {
    requestRef.current += 1;
    const requestId = requestRef.current;

    setDetails(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const { data } = await api.get("/class/class_details", {
        headers: { Authorization: `Bearer ${token}` },
        params: { classId },
      });

      if (requestRef.current === requestId) setDetails(data);
    } catch (err) {
      if (requestRef.current === requestId) {
        setDetailsError(
          err.response?.data?.message || "Не вдалося завантажити дані класу",
        );
      }
    } finally {
      if (requestRef.current === requestId) setDetailsLoading(false);
    }
  };

  const handleSubmit = async () => {
    try {
      const res = await api.post(
        "/class/class",
        { name, academicYear },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      toast.success(res.data.message);
      setName("");
      setAcademicYear("");

      await Promise.all([
        fetchClasses(
          page,
          teacherFilter,
          fillFilter,
          academicYearFilter,
          sortBy,
          debouncedSearch,
        ),
        fetchReferenceData(),
      ]);
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      toast.error(message);
    }
  };

  const handleAssignTeacher = async (classId, teacherId) => {
    try {
      const res = await api.post(
        "/class/teacher_to_class",
        { teacherId, classId },
        { headers: { Authorization: `Bearer ${token}` } },
      );
      toast.success(res.data.message);

      await Promise.all([
        fetchClasses(
          page,
          teacherFilter,
          fillFilter,
          academicYearFilter,
          sortBy,
          debouncedSearch,
        ),
        fetchReferenceData(),
      ]);
      closeDetails();
    } catch (err) {
      const message =
        err.response?.data?.message || "Помилка з’єднання із сервером";
      toast.error(message);
    }
  };

  const handleNewYearDone = async () => {
    closeDetails();
    await fetchReferenceData();

    const isDefaultState =
      page === 1 &&
      searchInput === "" &&
      debouncedSearch === "" &&
      teacherFilter === "all" &&
      fillFilter === "all" &&
      academicYearFilter === "all" &&
      sortBy === "name_asc";

    if (isDefaultState) {
      await fetchClasses(1, "all", "all", "all", "name_asc", "");
    } else {
      setSearchInput("");
      setDebouncedSearch("");
      setTeacherFilter("all");
      setFillFilter("all");
      setAcademicYearFilter("all");
      setSortBy("name_asc");
      setPage(1);
    }
  };

  const handleTeacherFilterChange = (e) => {
    closeDetails();
    setTeacherFilter(e.target.value);
    setPage(1);
  };

  const handleFillFilterChange = (e) => {
    closeDetails();
    setFillFilter(e.target.value);
    setPage(1);
  };

  const handleAcademicYearChange = (e) => {
    closeDetails();
    setAcademicYearFilter(e.target.value);
    setPage(1);
  };

  const handleSortChange = (e) => {
    closeDetails();
    setSortBy(e.target.value);
    setPage(1);
  };

  const handleResetFilters = () => {
    closeDetails();
    setSearchInput("");
    setDebouncedSearch("");
    setTeacherFilter("all");
    setFillFilter("all");
    setAcademicYearFilter("all");
    setSortBy("name_asc");
    setPage(1);
  };

  const handlePageChange = (nextPage) => {
    if (nextPage === page) return;
    closeDetails();
    setPage(nextPage);
    tableRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const isActiveClick = () => {
    setIsActive(!isActive);
  };

  const isActiveItemClick = (c) => {
    if (item === c._id) {
      closeDetails();
      return;
    }

    const currentTeacherId =
      c.teacher_id && typeof c.teacher_id === "object"
        ? c.teacher_id._id
        : (c.teacher_id ?? "");

    setSelectedTeacherId(currentTeacherId);
    setItem(c._id);
    loadDetails(c._id);
  };

  const academicYears = [...new Set(allClasses.map((c) => c.academicYear))]
    .filter(Boolean)
    .sort((a, b) => b.localeCompare(a));

  const showYearFilter =
    academicYears.length > 1 || academicYearFilter !== "all";

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    debouncedSearch !== "" ||
    teacherFilter !== "all" ||
    fillFilter !== "all" ||
    academicYearFilter !== "all" ||
    sortBy !== "name_asc";

  return (
    <div className={styles.container}>
      <HeaderBlock title="Список класів" />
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

      <NewYearPanel classes={allClasses} onDone={handleNewYearDone} />

      <section className={styles.block} ref={tableRef}>
        <div className={detailStyles.listHead}>
          <h2>Список класів</h2>

          <div className={detailStyles.toolbar}>
            <input
              type="search"
              className={detailStyles.search}
              placeholder="Пошук за класом або керівником"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Пошук класів за назвою або ПІБ класного керівника"
            />

            {showYearFilter && (
              <select
                className={detailStyles.filter}
                value={academicYearFilter}
                onChange={handleAcademicYearChange}
                aria-label="Фільтр за навчальним роком"
              >
                <option value="all">Усі роки</option>
                {academicYears.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            )}

            <select
              className={detailStyles.filter}
              value={teacherFilter}
              onChange={handleTeacherFilterChange}
              aria-label="Фільтр за класним керівником"
            >
              {TEACHER_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              className={detailStyles.filter}
              value={fillFilter}
              onChange={handleFillFilterChange}
              aria-label="Фільтр за наповненістю класу"
            >
              {FILL_FILTER_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            <select
              className={detailStyles.filter}
              value={sortBy}
              onChange={handleSortChange}
              aria-label="Сортування класів"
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

          {listError && (
            <div
              className={detailStyles.error}
              role="alert"
              style={{ marginTop: 12 }}
            >
              {listError}
            </div>
          )}

          {loading && classes.length === 0 && (
            <div className={detailStyles.loading} style={{ padding: 16 }}>
              Завантаження…
            </div>
          )}

          {!loading && !listError && classes.length === 0 && (
            <div className={detailStyles.emptyText} style={{ padding: 16 }}>
              {hasActiveFilters
                ? "Класів за цими фільтрами немає"
                : "Активних класів немає"}
            </div>
          )}

          <div
            style={{
              opacity: loading && classes.length > 0 ? 0.5 : 1,
              pointerEvents: loading ? "none" : "auto",
              transition: "opacity 0.15s ease",
            }}
          >
            {classes.map((c) => {
              const isOpen = item === c._id;
              const busyTeachers = isOpen
                ? getBusyTeachers(allClasses, c)
                : new Map();
              const students = isOpen ? (details?.students ?? []) : [];
              const stats = isOpen ? buildStats(students) : null;
              const teacher = isOpen ? (details?.teacher ?? null) : null;
              const subjectsText =
                Array.isArray(teacher?.subjects) && teacher.subjects.length > 0
                  ? teacher.subjects.join(", ")
                  : "";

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
                          isOpen ? "Сховати деталі" : "Показати деталі"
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
                      <div className={styles.table__cell}>
                        <span
                          className={`${detailStyles.pill} ${
                            c.status === "active"
                              ? detailStyles.pill_active
                              : detailStyles.pill_left
                          }`}
                        >
                          {CLASS_STATUS_LABELS[c.status] ?? c.status}
                        </span>
                      </div>
                    </div>
                  </div>

                  {isOpen && (
                    <div className={detailStyles.details}>
                      {detailsLoading && (
                        <div className={detailStyles.loading}>
                          Завантаження…
                        </div>
                      )}
                      {detailsError && (
                        <div className={detailStyles.error} role="alert">
                          {detailsError}
                        </div>
                      )}

                      {details && (
                        <>
                          {(!teacher || students.length === 0) && (
                            <div className={detailStyles.warnings}>
                              {!teacher && (
                                <div className={detailStyles.note}>
                                  Класний керівник не призначений.
                                </div>
                              )}
                              {students.length === 0 && (
                                <div className={detailStyles.note}>
                                  У класі немає жодного учня.
                                </div>
                              )}
                            </div>
                          )}

                          <div className={detailStyles.grid}>
                            <section className={detailStyles.panel}>
                              <h3 className={detailStyles.panel__title}>
                                Дані класу
                              </h3>
                              <dl className={detailStyles.facts}>
                                <div className={detailStyles.fact}>
                                  <dt>Клас</dt>
                                  <dd>{details.class.name}</dd>
                                </div>
                                <div className={detailStyles.fact}>
                                  <dt>Навчальний рік</dt>
                                  <dd>{details.class.academicYear}</dd>
                                </div>
                                <div className={detailStyles.fact}>
                                  <dt>Учнів у класі</dt>
                                  <dd>{students.length}</dd>
                                </div>
                                <div className={detailStyles.fact}>
                                  <dt>Клас створено</dt>
                                  <dd>
                                    {formatDate(details.class.createdAt) ||
                                      "Не вказано"}
                                  </dd>
                                </div>
                              </dl>
                            </section>

                            <section className={detailStyles.panel}>
                              <h3 className={detailStyles.panel__title}>
                                Класний керівник
                              </h3>
                              {teacher ? (
                                <dl className={detailStyles.facts}>
                                  <div className={detailStyles.fact}>
                                    <dt>ПІБ</dt>
                                    <dd>
                                      {teacher.surname} {teacher.firstname}{" "}
                                      {teacher.patronymic}
                                    </dd>
                                  </div>
                                  <div className={detailStyles.fact}>
                                    <dt>Електронна пошта</dt>
                                    <dd>{teacher.email}</dd>
                                  </div>
                                  <div className={detailStyles.fact}>
                                    <dt>Номер телефону</dt>
                                    <dd>{teacher.phone || "Не вказано"}</dd>
                                  </div>
                                  <div className={detailStyles.fact}>
                                    <dt>Предмети</dt>
                                    <dd>{subjectsText || "Не вказано"}</dd>
                                  </div>
                                </dl>
                              ) : (
                                <p className={detailStyles.emptyText}>
                                  Не призначений
                                </p>
                              )}
                            </section>

                            <section className={detailStyles.panel}>
                              <h3 className={detailStyles.panel__title}>
                                Вік учнів
                              </h3>
                              {stats ? (
                                <div className={detailStyles.stats}>
                                  <div className={detailStyles.stat}>
                                    <div className={detailStyles.stat__value}>
                                      {stats.avg.toFixed(1).replace(".", ",")}{" "}
                                      р.
                                    </div>
                                    <div className={detailStyles.stat__label}>
                                      Середній вік
                                    </div>
                                  </div>
                                  <div className={detailStyles.stat}>
                                    <div className={detailStyles.stat__value}>
                                      {stats.youngest.age}{" "}
                                      {pluralYears(stats.youngest.age)}
                                    </div>
                                    <div className={detailStyles.stat__label}>
                                      Наймолодший
                                    </div>
                                    <div className={detailStyles.stat__note}>
                                      {stats.youngest.fullName}
                                    </div>
                                  </div>
                                  <div className={detailStyles.stat}>
                                    <div className={detailStyles.stat__value}>
                                      {stats.oldest.age}{" "}
                                      {pluralYears(stats.oldest.age)}
                                    </div>
                                    <div className={detailStyles.stat__label}>
                                      Найстарший
                                    </div>
                                    <div className={detailStyles.stat__note}>
                                      {stats.oldest.fullName}
                                    </div>
                                  </div>
                                </div>
                              ) : (
                                <p className={detailStyles.emptyText}>
                                  Недостатньо даних
                                </p>
                              )}
                            </section>

                            <section className={detailStyles.panel}>
                              <h3 className={detailStyles.panel__title}>
                                Звідки прийшли учні
                              </h3>
                              {students.length === 0 ? (
                                <p className={detailStyles.emptyText}>
                                  Немає даних
                                </p>
                              ) : (
                                <ul className={detailStyles.originList}>
                                  {details.origins.map((origin) => (
                                    <li
                                      className={detailStyles.originItem}
                                      key={`${origin.classId}-${origin.reason}`}
                                    >
                                      <span>
                                        {origin.reason === "promoted"
                                          ? "Перехід з"
                                          : "Переведені з"}{" "}
                                        {origin.name} ({origin.academicYear})
                                      </span>
                                      <span
                                        className={
                                          detailStyles.originItem__count
                                        }
                                      >
                                        {origin.count}{" "}
                                        {pluralStudents(origin.count)}
                                      </span>
                                    </li>
                                  ))}
                                  {details.unknownOrigin > 0 && (
                                    <li className={detailStyles.originItem}>
                                      <span>Без попереднього класу</span>
                                      <span
                                        className={
                                          detailStyles.originItem__count
                                        }
                                      >
                                        {details.unknownOrigin}{" "}
                                        {pluralStudents(details.unknownOrigin)}
                                      </span>
                                    </li>
                                  )}
                                </ul>
                              )}
                            </section>

                            <section
                              className={`${detailStyles.panel} ${detailStyles.panel_wide}`}
                            >
                              <h3 className={detailStyles.panel__title}>
                                Склад класу
                              </h3>
                              {students.length === 0 ? (
                                <p className={detailStyles.emptyText}>
                                  Учнів немає
                                </p>
                              ) : (
                                <ol className={detailStyles.studentList}>
                                  {students.map((s, index) => {
                                    const age = calculateAge(s.birthDate);

                                    return (
                                      <li
                                        className={detailStyles.studentItem}
                                        key={s._id}
                                      >
                                        <span
                                          className={
                                            detailStyles.studentItem__number
                                          }
                                        >
                                          {index + 1}
                                        </span>
                                        <span>
                                          {s.surname} {s.firstname}{" "}
                                          {s.patronymic}
                                        </span>
                                        {age !== null && (
                                          <span
                                            className={
                                              detailStyles.studentItem__age
                                            }
                                          >
                                            {age} {pluralYears(age)}
                                          </span>
                                        )}
                                      </li>
                                    );
                                  })}
                                </ol>
                              )}
                            </section>
                          </div>
                        </>
                      )}

                      <div className={detailStyles.manage}>
                        <div className={detailStyles.manage__row}>
                          <div className={detailStyles.field}>
                            <label
                              className={detailStyles.label}
                              htmlFor={`teacher-${c._id}`}
                            >
                              Класний керівник для {c.name}
                            </label>
                            <select
                              id={`teacher-${c._id}`}
                              className={detailStyles.select}
                              value={selectedTeacherId}
                              onChange={(e) =>
                                setSelectedTeacherId(e.target.value)
                              }
                            >
                              <option value="">Без класного керівника</option>
                              {teachers.map((t) => {
                                const busyWith = busyTeachers.get(t._id);

                                return (
                                  <option
                                    key={t._id}
                                    value={t._id}
                                    disabled={Boolean(busyWith)}
                                  >
                                    {t.surname} {t.firstname} {t.patronymic}
                                    {busyWith ? ` (керує ${busyWith})` : ""}
                                  </option>
                                );
                              })}
                            </select>
                          </div>
                          <div className={detailStyles.actions}>
                            <Button_2
                              text="Зберегти"
                              onClick={() =>
                                handleAssignTeacher(c._id, selectedTeacherId)
                              }
                            />
                            <button
                              className={detailStyles.cancel}
                              onClick={closeDetails}
                            >
                              Закрити
                            </button>
                          </div>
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
          pluralize={pluralClasses}
        />
      </section>
    </div>
  );
};
