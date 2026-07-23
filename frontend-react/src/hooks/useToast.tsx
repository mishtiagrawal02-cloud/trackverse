import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import type { ToastItem, ToastType } from "../types";

interface ToastContextValue {
  toast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const COLORS: Record<ToastType, string> = {
  success: "#219EBC",
  error: "#FB8500",
  info: "#8ECAE6",
  warn: "#FFB703",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  let nextId = 0;

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = Date.now() + nextId++;
    setItems((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setItems((prev) => prev.filter((i) => i.id !== id));
    }, 3200);
  }, []);

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="toasts">
        {items.map((i) => (
          <div className="toast" key={i.id}>
            <span className="tdot" style={{ background: COLORS[i.type], boxShadow: `0 0 7px ${COLORS[i.type]}` }} />
            {i.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used inside ToastProvider");
  return ctx;
}
