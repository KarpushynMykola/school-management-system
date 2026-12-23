import { useEffect, useRef, useState } from "react";
import {
  FaCheckCircle,
  FaExclamationCircle,
  FaExclamationTriangle,
  FaInfoCircle,
  FaTimes,
} from "react-icons/fa";
import styles from "./ToastContainer.module.scss";

const ICONS = {
  success: FaCheckCircle,
  error: FaExclamationCircle,
  warning: FaExclamationTriangle,
  info: FaInfoCircle,
};

const EXIT_ANIMATION_MS = 180;

const ToastItem = ({ toast, onDismiss }) => {
  const [isPaused, setIsPaused] = useState(false);
  const [isClosing, setIsClosing] = useState(false);

  const remainingRef = useRef(toast.duration);
  const startedAtRef = useRef(Date.now());
  const closeTimerRef = useRef(null);
  const exitTimerRef = useRef(null);

  const triggerClose = () => {
    if (exitTimerRef.current) return;
    clearTimeout(closeTimerRef.current);
    setIsClosing(true);

    exitTimerRef.current = setTimeout(() => {
      onDismiss(toast.id);
    }, EXIT_ANIMATION_MS);
  };

  useEffect(() => {
    if (toast.duration <= 0 || isPaused || isClosing) return;

    startedAtRef.current = Date.now();
    closeTimerRef.current = setTimeout(triggerClose, remainingRef.current);

    return () => {
      clearTimeout(closeTimerRef.current);
      const elapsed = Date.now() - startedAtRef.current;
      remainingRef.current = Math.max(0, remainingRef.current - elapsed);
    };
  }, [isPaused, isClosing, toast.duration]);

  useEffect(() => {
    return () => {
      clearTimeout(closeTimerRef.current);
      clearTimeout(exitTimerRef.current);
    };
  }, []);

  const Icon = ICONS[toast.type] ?? FaInfoCircle;
  const isAlert = toast.type === "error" || toast.type === "warning";

  return (
    <div
      className={`${styles.toast} ${styles[`toast_${toast.type}`]} ${
        isClosing ? styles.toast_closing : ""
      }`}
      role={isAlert ? "alert" : "status"}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div className={styles.toast__icon}>
        <Icon size={20} />
      </div>

      <div className={styles.toast__message}>{toast.message}</div>

      <button
        type="button"
        className={styles.toast__close}
        onClick={triggerClose}
        aria-label="Закрити сповіщення"
      >
        <FaTimes size={14} />
      </button>

      {toast.duration > 0 && (
        <div
          className={styles.toast__progress}
          style={{
            animationDuration: `${toast.duration}ms`,
            animationPlayState: isPaused ? "paused" : "running",
          }}
        />
      )}
    </div>
  );
};

export const ToastContainer = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      className={styles.container}
      aria-live="polite"
      aria-relevant="additions"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} onDismiss={onDismiss} />
      ))}
    </div>
  );
};
