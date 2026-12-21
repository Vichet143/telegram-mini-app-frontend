import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { haptic } from "../lib/telegram";

type Kind = "info" | "error" | "success";
interface ToastState {
  message: string;
  kind: Kind;
  id: number;
}

const ToastContext = createContext<(message: string, kind?: Kind) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const show = useCallback((message: string, kind: Kind = "info") => {
    window.clearTimeout(timer.current);
    setToast({ message, kind, id: Date.now() });
    if (kind !== "info") haptic(kind === "error" ? "error" : "success");
    timer.current = window.setTimeout(() => setToast(null), 3200);
  }, []);

  return (
    <ToastContext.Provider value={show}>
      {children}
      {toast && (
        <div key={toast.id} className={`toast toast-${toast.kind}`} role="status">
          {toast.message}
        </div>
      )}
    </ToastContext.Provider>
  );
}
