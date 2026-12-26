import { useEffect, useRef } from "react";
import {
  FaExclamationTriangle,
  FaQuestionCircle,
  FaTimes,
} from "react-icons/fa";
import styles from "./ConfirmModal.module.scss";

const ConfirmModal = ({
  isOpen,
  title,
  message,
  confirmText = "Підтвердити",
  cancelText = "Скасувати",
  variant = "primary",
  onConfirm,
  onCancel,
}) => {
  const cancelBtnRef = useRef(null);
  const confirmBtnRef = useRef(null);

  useEffect(() => {
    if (!isOpen) return undefined;

    const targetBtn =
      variant === "danger" ? cancelBtnRef.current : confirmBtnRef.current;
    targetBtn?.focus();

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onCancel();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, variant, onCancel]);

  if (!isOpen) return null;

  const isWarningStyle = variant === "danger" || variant === "warning";

  return (
    <div
      className={styles.backdrop}
      onClick={onCancel}
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-modal-title"
    >
      <div
        className={`${styles.modal} ${styles[`modal_${variant}`]}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.header}>
          <div className={`${styles.icon} ${styles[`icon_${variant}`]}`}>
            {isWarningStyle ? (
              <FaExclamationTriangle size={19} />
            ) : (
              <FaQuestionCircle size={20} />
            )}
          </div>

          <div className={styles.content}>
            <h3 id="confirm-modal-title" className={styles.title}>
              {title}
            </h3>
            {message && <p className={styles.message}>{message}</p>}
          </div>

          <button
            type="button"
            className={styles.closeBtn}
            onClick={onCancel}
            aria-label="Закрити"
          >
            <FaTimes size={15} />
          </button>
        </div>

        <div className={styles.actions}>
          <button
            ref={cancelBtnRef}
            type="button"
            className={`${styles.btn} ${styles.btnCancel}`}
            onClick={onCancel}
          >
            {cancelText}
          </button>

          <button
            ref={confirmBtnRef}
            type="button"
            className={`${styles.btn} ${styles.btnConfirm} ${styles[`btnConfirm_${variant}`]}`}
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
