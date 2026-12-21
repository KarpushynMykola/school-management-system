import { FaChevronLeft, FaChevronRight } from "react-icons/fa";
import styles from "./Pagination.module.scss";
import { pluralStudents } from "../../../utils/labels";

const getPageNumbers = (current, total) => {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }

  if (current <= 3) {
    return [1, 2, 3, 4, "...", total];
  }

  if (current >= total - 2) {
    return [1, "...", total - 3, total - 2, total - 1, total];
  }

  return [1, "...", current - 1, current, current + 1, "...", total];
};

export const Pagination = ({
  page,
  totalPages,
  total,
  limit,
  onPageChange,
  pluralize = pluralStudents,
}) => {
  if (total === 0) return null;

  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);
  const pages = getPageNumbers(page, totalPages);

  return (
    <div className={styles.pagination}>
      <span className={styles.info}>
        Показано {from}–{to} із {total} {pluralize(total)}
      </span>

      {totalPages > 1 && (
        <nav className={styles.controls} aria-label="Навігація сторінками">
          <button
            type="button"
            className={styles.btn}
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Попередня сторінка"
          >
            <FaChevronLeft size={12} />
          </button>

          {pages.map((item, index) =>
            item === "..." ? (
              <span className={styles.dots} key={`dots-${index}`}>
                …
              </span>
            ) : (
              <button
                type="button"
                key={item}
                className={`${styles.btn} ${item === page ? styles.btn_active : ""}`}
                onClick={() => onPageChange(item)}
                aria-current={item === page ? "page" : undefined}
              >
                {item}
              </button>
            ),
          )}

          <button
            type="button"
            className={styles.btn}
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Наступна сторінка"
          >
            <FaChevronRight size={12} />
          </button>
        </nav>
      )}
    </div>
  );
};
