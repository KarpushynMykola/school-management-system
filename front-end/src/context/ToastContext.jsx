import {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useRef,
} from "react";
import { ToastContainer } from "../components/ui/toast/ToastContainer";

const ToastContext = createContext(null);

const MAX_TOASTS = 4;

const DEFAULT_DURATIONS = {
  success: 3500,
  info: 3500,
  warning: 4500,
  error: 5000,
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idRef = useRef(0);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback((type, message, options = {}) => {
    const text = String(message ?? "").trim();
    if (!text) return null;

    idRef.current += 1;
    const id = idRef.current;
    const duration =
      typeof options.duration === "number"
        ? options.duration
        : (DEFAULT_DURATIONS[type] ?? 3500);

    setToasts((prev) => {
      const next = [...prev, { id, type, message: text, duration }];
      return next.length > MAX_TOASTS ? next.slice(-MAX_TOASTS) : next;
    });

    return id;
  }, []);

  const clear = useCallback(() => {
    setToasts([]);
  }, []);

  const api = useMemo(
    () => ({
      success: (message, options) => addToast("success", message, options),
      error: (message, options) => addToast("error", message, options),
      warning: (message, options) => addToast("warning", message, options),
      info: (message, options) => addToast("info", message, options),
      dismiss: removeToast,
      clear,
    }),
    [addToast, removeToast, clear],
  );

  return (
    <ToastContext.Provider value={api}>
      {children}
      <ToastContainer toasts={toasts} onDismiss={removeToast} />
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast має викликатися всередині <ToastProvider>");
  }
  return ctx;
};
