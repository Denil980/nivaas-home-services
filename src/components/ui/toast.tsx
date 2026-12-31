"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import { AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import { cn } from "@/lib/utils";

type ToastTone = "success" | "error" | "info";

interface ToastItem {
  id: number;
  title: string;
  description?: string;
  tone: ToastTone;
}

interface ToastContextValue {
  toast: (input: {
    title: string;
    description?: string;
    tone?: ToastTone;
  }) => void;
}

const ToastContext = React.createContext<ToastContextValue | null>(null);

export function useToast() {
  const ctx = React.useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast must be used within <ToastProvider>");
  }
  return ctx;
}

const toneConfig: Record<
  ToastTone,
  { Icon: typeof CheckCircle2; iconClass: string; ringClass: string }
> = {
  success: {
    Icon: CheckCircle2,
    iconClass: "text-success-600",
    ringClass: "border-success-50",
  },
  error: {
    Icon: AlertTriangle,
    iconClass: "text-danger-600",
    ringClass: "border-danger-50",
  },
  info: { Icon: Info, iconClass: "text-info-600", ringClass: "border-info-50" },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = React.useState<ToastItem[]>([]);
  const [mounted, setMounted] = React.useState(false);
  const counter = React.useRef(0);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  const dismiss = React.useCallback((id: number) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = React.useCallback(
    (input: { title: string; description?: string; tone?: ToastTone }) => {
      const id = ++counter.current;
      const item: ToastItem = {
        id,
        title: input.title,
        description: input.description,
        tone: input.tone ?? "success",
      };
      setItems((prev) => [...prev.slice(-3), item]);
      window.setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );

  const value = React.useMemo(() => ({ toast }), [toast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {mounted
        ? createPortal(
            <div
              className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:items-end sm:p-6"
              role="region"
              aria-label="Notifications"
            >
              {items.map((item) => {
                const cfg = toneConfig[item.tone];
                const Icon = cfg.Icon;
                return (
                  <div
                    key={item.id}
                    role="status"
                    aria-live="polite"
                    className={cn(
                      "pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[var(--radius-md)]",
                      "border bg-white p-4 shadow-lg",
                      "animate-[toast-in_200ms_cubic-bezier(0.25,1,0.5,1)]",
                      cfg.ringClass,
                    )}
                  >
                    <Icon
                      className={cn("mt-0.5 size-[1.125rem] shrink-0", cfg.iconClass)}
                      strokeWidth={2}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[0.875rem] font-semibold leading-snug text-ink-900">
                        {item.title}
                      </p>
                      {item.description ? (
                        <p className="text-[0.8125rem] leading-relaxed text-ink-500">
                          {item.description}
                        </p>
                      ) : null}
                    </div>
                    <button
                      type="button"
                      onClick={() => dismiss(item.id)}
                      className={cn(
                        "-m-1 inline-flex size-7 shrink-0 items-center justify-center rounded-[var(--radius-xs)]",
                        "text-ink-400 transition-colors duration-150 hover:bg-canvas-2 hover:text-ink-700",
                        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600",
                      )}
                    >
                      <X className="size-4" aria-hidden="true" />
                      <span className="sr-only">Dismiss notification</span>
                    </button>
                  </div>
                );
              })}
            </div>,
            document.body,
          )
        : null}
    </ToastContext.Provider>
  );
}
