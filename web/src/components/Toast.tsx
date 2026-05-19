"use client";

import {
  createContext,
  useCallback,
  useContext,
  useState,
  type ReactNode,
} from "react";
import { CheckCircle, XCircle, Info, X } from "lucide-react";

type ToastType = "success" | "error" | "info";

interface Toast {
  id: number;
  type: ToastType;
  message: string;
  exiting?: boolean;
}

interface ToastContextValue {
  toast: (opts: { type?: ToastType; message: string; duration?: number }) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

let toastId = 0;

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx.toast;
}

const ICONS: Record<ToastType, typeof CheckCircle> = {
  success: CheckCircle,
  error: XCircle,
  info: Info,
};

const COLORS: Record<ToastType, string> = {
  success: "text-[var(--accent-green)]",
  error: "text-[var(--accent-red)]",
  info: "text-[var(--accent-blue)]",
};

const BORDER_COLORS: Record<ToastType, string> = {
  success: "border-l-[var(--accent-green)]",
  error: "border-l-[var(--accent-red)]",
  info: "border-l-[var(--accent-blue)]",
};

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const removeToast = useCallback((id: number) => {
    setToasts((prev) =>
      prev.map((t) => (t.id === id ? { ...t, exiting: true } : t))
    );
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 200);
  }, []);

  const addToast = useCallback(
    ({
      type = "info",
      message,
      duration = 3000,
    }: {
      type?: ToastType;
      message: string;
      duration?: number;
    }) => {
      const id = ++toastId;
      setToasts((prev) => {
        const next = [...prev, { id, type, message }];
        return next.length > 3 ? next.slice(-3) : next;
      });
      setTimeout(() => removeToast(id), duration);
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ toast: addToast }}>
      {children}
      <div className="fixed top-4 right-4 left-4 z-50 flex flex-col items-end gap-2 pointer-events-none lg:left-auto">
        {toasts.map((t) => {
          const Icon = ICONS[t.type];
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-center gap-3 rounded-lg glass border-l-[3px] ${BORDER_COLORS[t.type]} px-4 py-3 text-sm shadow-lg ${t.exiting ? "toast-exit" : "toast-enter"}`}
            >
              <Icon size={16} className={COLORS[t.type]} />
              <span className="text-[var(--text-primary)]">{t.message}</span>
              <button
                onClick={() => removeToast(t.id)}
                className="ml-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors"
              >
                <X size={14} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}
