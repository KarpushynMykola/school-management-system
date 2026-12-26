import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
} from "react";
import ConfirmModal from "../components/ui/confirmModal/ConfirmModal";

const ConfirmContext = createContext(null);

const DEFAULT_OPTIONS = {
  title: "Підтвердження дії",
  message: "",
  confirmText: "Підтвердити",
  cancelText: "Скасувати",
  variant: "primary",
};

export const ConfirmProvider = ({ children }) => {
  const [modalState, setModalState] = useState({
    isOpen: false,
    ...DEFAULT_OPTIONS,
  });

  const resolverRef = useRef(null);

  const closeWithResult = useCallback((result) => {
    setModalState((prev) => ({ ...prev, isOpen: false }));
    if (resolverRef.current) {
      resolverRef.current(result);
      resolverRef.current = null;
    }
  }, []);

  const confirm = useCallback((options) => {
    if (resolverRef.current) {
      resolverRef.current(false);
      resolverRef.current = null;
    }

    const normalized =
      typeof options === "string"
        ? { ...DEFAULT_OPTIONS, message: options }
        : { ...DEFAULT_OPTIONS, ...options };

    setModalState({
      isOpen: true,
      ...normalized,
    });

    return new Promise((resolve) => {
      resolverRef.current = resolve;
    });
  }, []);

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      <ConfirmModal
        isOpen={modalState.isOpen}
        title={modalState.title}
        message={modalState.message}
        confirmText={modalState.confirmText}
        cancelText={modalState.cancelText}
        variant={modalState.variant}
        onConfirm={() => closeWithResult(true)}
        onCancel={() => closeWithResult(false)}
      />
    </ConfirmContext.Provider>
  );
};

export const useConfirm = () => {
  const ctx = useContext(ConfirmContext);
  if (!ctx) {
    throw new Error("useConfirm має викликатися всередині ConfirmProvider");
  }
  return ctx;
};
