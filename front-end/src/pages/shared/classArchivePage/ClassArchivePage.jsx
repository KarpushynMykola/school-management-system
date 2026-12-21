import { useState, useEffect, useRef } from "react";
import { FaChevronDown } from "react-icons/fa";
import styles from "./ClassArchivePage.module.scss";
import detailStyles from "../../AdminPanel/shared/EntityDetails.module.scss";
import api from "../../../api/axios";
import { pluralStudents, pluralClasses } from "../../../utils/labels.js";
import { HeaderBlock } from "../../../components/ui/headerBlock/HeaderBlock.jsx";
import { Pagination } from "../../../components/ui/pagination/Pagination";

const PAGE_LIMIT = 15;
const SEARCH_DEBOUNCE_MS = 350;

const SORT_OPTIONS = [
  { value: "name_asc", label: "Назва: 1–11" },
  { value: "name_desc", label: "Назва: 11–1" },
  { value: "year_asc", label: "Спочатку старіші роки" },
  { value: "students_desc", label: "Учнів: спочатку більше" },
  { value: "students_asc", label: "Учнів: спочатку менше" },
];

export const ClassArchivePage = () => {
  const token = localStorage.getItem("token");

  // Дані
  const [classes, setClasses] = useState([]);
  const [academicYears, setAcademicYears] = useState([]);
  const [canViewStudents, setCanViewStudents] = useState(false);

  // Фільтри, пошук, сортування
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [academicYearFilter, setAcademicYearFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name_asc");

  // Пагінація та стан списку
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: PAGE_LIMIT,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const listRequestRef = useRef(0);
  const tableRef = useRef(null);

  // Деталі розгорнутого класу (лише для вчителя та директора)
  const [openId, setOpenId] = useState("");
  const [details, setDetails] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const requestRef = useRef(0);

  const closeDetails = () => {
    requestRef.current += 1;
    setOpenId("");
    setDetails(null);
    setDetailsError("");
  };

  const fetchClasses = async (
    targetPage = page,
    targetAcademicYear = academicYearFilter,
    targetSort = sortBy,
    targetSearch = debouncedSearch,
  ) => {
    listRequestRef.current += 1;
    const requestId = listRequestRef.current;
    setLoading(true);
    setError("");

    try {
      const params = {
        page: targetPage,
        limit: PAGE_LIMIT,
        sort: targetSort,
      };

      if (targetAcademicYear !== "all") {
        params.academicYear = targetAcademicYear;
      }

      if (targetSearch) {
        params.search = targetSearch;
      }

      const { data } = await api.get("/class/archived_classes", {
        headers: { Authorization: `Bearer ${token}` },
        params,
      });

      if (listRequestRef.current !== requestId) return;

      setClasses(Array.isArray(data.classes) ? data.classes : []);
      setAcademicYears(
        Array.isArray(data.academicYears) ? data.academicYears : [],
      );
      setCanViewStudents(Boolean(data.canViewStudents));
      setPagination(data.pagination);

      if (data.pagination.page !== targetPage) {
        setPage(data.pagination.page);
      }
    } catch (err) {
      if (listRequestRef.current !== requestId) return;

      setError(
        err.response?.data?.message || "Не вдалося завантажити архів класів",
      );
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
      closeDetails();
      setDebouncedSearch(trimmed);
      setPage(1);
    }, SEARCH_DEBOUNCE_MS);

    return () => clearTimeout(timer);
  }, [searchInput, debouncedSearch]);

  useEffect(() => {
    fetchClasses(page, academicYearFilter, sortBy, debouncedSearch);
  }, [page, academicYearFilter, sortBy, debouncedSearch]);

  const loadDetails = async (classId) => {
    requestRef.current += 1;
    const requestId = requestRef.current;

    setDetails(null);
    setDetailsError("");
    setDetailsLoading(true);

    try {
      const { data } = await api.get("/class/archived_class_details", {
        headers: { Authorization: `Bearer ${token}` },
        params: { classId },
      });

      if (requestRef.current === requestId) setDetails(data);
    } catch (err) {
      if (requestRef.current === requestId) {
        setDetailsError(
          err.response?.data?.message || "Не вдалося завантажити склад класу",
        );
      }
    } finally {
      if (requestRef.current === requestId) setDetailsLoading(false);
    }
  };

  const handleToggleItem = (classId) => {
    if (!canViewStudents) return;

    if (openId === classId) {
      closeDetails();
      return;
    }

    setOpenId(classId);
    loadDetails(classId);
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

  const showYearFilter =
    academicYears.length > 1 || academicYearFilter !== "all";

  const hasActiveFilters =
    searchInput.trim() !== "" ||
    debouncedSearch !== "" ||
    academicYearFilter !== "all" ||
    sortBy !== "name_asc";

  return (
    <div className={styles.container}>
      <HeaderBlock title="Архів класів" />

      <section className={styles.block} ref={tableRef}>
        <div className={detailStyles.listHead}>
          <h2>Архівні класи</h2>

          <div className={detailStyles.toolbar}>
            <input
              type="search"
              className={detailStyles.search}
              placeholder="Пошук за класом або керівником"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              aria-label="Пошук архівних класів за назвою або ПІБ класного керівника"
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
              value={sortBy}
              onChange={handleSortChange}
              aria-label="Сортування архівних класів"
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
            {canViewStudents && (
              <div className={styles.table__cell_button}></div>
            )}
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
            </div>
          </div>

          {error && (
            <div
              className={detailStyles.error}
              role="alert"
              style={{ marginTop: 12 }}
            >
              {error}
            </div>
          )}

          {loading && classes.length === 0 && (
            <div className={detailStyles.loading} style={{ padding: 16 }}>
              Завантаження…
            </div>
          )}

          {!loading && !error && classes.length === 0 && (
            <div className={detailStyles.emptyText} style={{ padding: 16 }}>
              {hasActiveFilters
                ? "Архівних класів за цими фільтрами немає"
                : "Архівних класів поки немає"}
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
              const isOpen = canViewStudents && openId === c._id;
              const students = isOpen ? (details?.students ?? []) : [];

              return (
                <div key={c._id}>
                  <div className={styles.table__row_button}>
                    {canViewStudents && (
                      <div className={styles.table__cell_button}>
                        <button
                          className={`${styles.button} ${
                            isOpen ? styles.button_open : ""
                          }`}
                          onClick={() => handleToggleItem(c._id)}
                          aria-label={
                            isOpen
                              ? "Сховати список учнів"
                              : "Показати список учнів"
                          }
                          aria-expanded={isOpen}
                        >
                          <FaChevronDown size={14} />
                        </button>
                      </div>
                    )}

                    <div className={styles.table__row}>
                      <div className={styles.table__cell}>{c.name}</div>
                      <div className={styles.table__cell}>{c.academicYear}</div>
                      <div className={styles.table__cell}>
                        {c.teacher_id ? (
                          `${c.teacher_id.surname} ${c.teacher_id.firstname} ${c.teacher_id.patronymic}`
                        ) : (
                          <span className={detailStyles.muted}>Не вказано</span>
                        )}
                      </div>
                      <div className={styles.table__cell}>
                        {c.studentsCount ?? 0}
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
                        <section className={detailStyles.panel}>
                          <h3 className={detailStyles.panel__title}>
                            Склад класу ({students.length}{" "}
                            {pluralStudents(students.length)})
                          </h3>
                          {students.length === 0 ? (
                            <p className={detailStyles.emptyText}>
                              Учнів, які завершили цей клас, немає
                            </p>
                          ) : (
                            <ol className={detailStyles.studentList}>
                              {students.map((s, index) => (
                                <li
                                  className={detailStyles.studentItem}
                                  key={s._id}
                                >
                                  <span
                                    className={detailStyles.studentItem__number}
                                  >
                                    {index + 1}
                                  </span>
                                  <span>
                                    {s.surname} {s.firstname} {s.patronymic}
                                  </span>
                                </li>
                              ))}
                            </ol>
                          )}
                        </section>
                      )}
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
