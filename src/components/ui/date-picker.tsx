"use client";

import * as React from "react";
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(n: number) {
  return String(n).padStart(2, "0");
}

function toIsoDate(year: number, monthZero: number, day: number) {
  return `${year}-${pad2(monthZero + 1)}-${pad2(day)}`;
}

function parseIsoDate(iso?: string | null) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  return { year: y, month: m - 1, day: d };
}

function formatDisplayDate(iso?: string) {
  const parsed = parseIsoDate(iso);
  if (!parsed) return "";
  const dt = new Date(parsed.year, parsed.month, parsed.day);
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

export interface DatePickerProps {
  id?: string;
  name?: string;
  value?: string;
  defaultValue?: string;
  min?: string;
  max?: string;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
  className?: string;
  onChange?: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onValueChange?: (value: string) => void;
}

export function DatePicker({
  id,
  name,
  value,
  defaultValue,
  min,
  max,
  placeholder = "Select date",
  disabled,
  required,
  className,
  onChange,
  onValueChange,
}: DatePickerProps) {
  const isControlled = value !== undefined;
  const [internalValue, setInternalValue] = React.useState(defaultValue ?? "");
  const currentValue = isControlled ? value : internalValue;

  const today = React.useMemo(() => {
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
      iso: toIsoDate(now.getFullYear(), now.getMonth(), now.getDate()),
    };
  }, []);

  const initialView = parseIsoDate(currentValue) ?? {
    year: today.year,
    month: today.month,
    day: today.day,
  };

  const [open, setOpen] = React.useState(false);
  const [viewYear, setViewYear] = React.useState(initialView.year);
  const [viewMonth, setViewMonth] = React.useState(initialView.month);
  const containerRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    const parsed = parseIsoDate(currentValue);
    if (parsed) {
      setViewYear(parsed.year);
      setViewMonth(parsed.month);
    }
  }, [currentValue]);

  React.useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const onEscape = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const emitChange = (nextValue: string) => {
    if (!isControlled) setInternalValue(nextValue);
    setOpen(false);
    onValueChange?.(nextValue);
    if (onChange) {
      const synthetic = {
        target: { value: nextValue, name: name ?? "" },
        currentTarget: { value: nextValue, name: name ?? "" },
      } as unknown as React.ChangeEvent<HTMLInputElement>;
      onChange(synthetic);
    }
  };

  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const isDisabledDay = (iso: string) => {
    if (min && iso < min) return true;
    if (max && iso > max) return true;
    return false;
  };

  return (
    <div className="relative w-full" ref={containerRef}>
      {name ? (
        <input
          type="hidden"
          name={name}
          value={currentValue}
          required={required}
        />
      ) : null}
      <button
        id={id}
        type="button"
        disabled={disabled}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => !disabled && setOpen((v) => !v)}
        className={cn(
          "flex h-11 w-full items-center justify-between gap-2 rounded-[var(--radius-md)] border border-line-strong bg-white",
          "px-3.5 text-left text-[0.875rem] transition-[border-color,box-shadow] duration-150",
          "hover:border-brand-300 focus:outline-none focus:ring-2 focus:ring-brand-600/15 focus:border-brand-600",
          "disabled:cursor-not-allowed disabled:bg-canvas-2 disabled:text-ink-400",
          open && "border-brand-600 ring-2 ring-brand-600/15",
          className,
        )}
      >
        <span className={cn("truncate", currentValue ? "font-medium text-ink-900" : "text-ink-400")}>
          {currentValue ? formatDisplayDate(currentValue) : placeholder}
        </span>
        <CalendarDays
          className={cn(
            "size-4 shrink-0 transition-colors",
            open ? "text-brand-700" : "text-ink-400",
          )}
          strokeWidth={1.8}
          aria-hidden="true"
        />
      </button>

      {open ? (
        <div
          role="dialog"
          aria-label="Choose date"
          className="absolute left-0 z-50 mt-1.5 w-[17.5rem] rounded-[var(--radius-lg)] border border-line bg-white/95 p-3 shadow-[0_18px_40px_-12px_rgba(13,44,35,0.22)] backdrop-blur-xl"
        >
          <div className="mb-2.5 flex items-center justify-between">
            <button
              type="button"
              onClick={prevMonth}
              aria-label="Previous month"
              className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-800"
            >
              <ChevronLeft className="size-4" />
            </button>
            <span className="font-heading text-[0.875rem] font-bold text-ink-900">
              {MONTHS[viewMonth]} {viewYear}
            </span>
            <button
              type="button"
              onClick={nextMonth}
              aria-label="Next month"
              className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] text-ink-600 transition-colors hover:bg-brand-50 hover:text-brand-800"
            >
              <ChevronRight className="size-4" />
            </button>
          </div>

          <div className="mb-1 grid grid-cols-7 text-center">
            {WEEKDAYS.map((day) => (
              <span
                key={day}
                className="py-1 text-[0.6875rem] font-semibold uppercase tracking-wider text-ink-400"
              >
                {day}
              </span>
            ))}
          </div>

          <div className="grid grid-cols-7 gap-0.5">
            {Array.from({ length: firstWeekday }).map((_, i) => (
              <span key={`empty-${i}`} />
            ))}
            {Array.from({ length: daysInMonth }).map((_, idx) => {
              const day = idx + 1;
              const iso = toIsoDate(viewYear, viewMonth, day);
              const isSelected = iso === currentValue;
              const isToday = iso === today.iso;
              const isDisabled = isDisabledDay(iso);

              return (
                <button
                  key={iso}
                  type="button"
                  disabled={isDisabled}
                  onClick={() => !isDisabled && emitChange(iso)}
                  className={cn(
                    "flex h-8 w-full items-center justify-center rounded-[var(--radius-sm)] text-[0.8125rem] tabular-nums transition-colors",
                    isDisabled
                      ? "cursor-not-allowed text-ink-300"
                      : isSelected
                        ? "bg-brand-700 font-semibold text-white shadow-xs"
                        : isToday
                          ? "border border-brand-300 bg-brand-50 font-semibold text-brand-800 hover:bg-brand-100"
                          : "text-ink-700 hover:bg-brand-50 hover:text-brand-900",
                  )}
                >
                  {day}
                </button>
              );
            })}
          </div>

          <div className="mt-2.5 flex items-center justify-between border-t border-line pt-2">
            <button
              type="button"
              disabled={isDisabledDay(today.iso)}
              onClick={() => emitChange(today.iso)}
              className="rounded-[var(--radius-xs)] px-2 py-1 text-[0.75rem] font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:text-ink-300"
            >
              Today
            </button>
            {currentValue && !required ? (
              <button
                type="button"
                onClick={() => emitChange("")}
                className="inline-flex items-center gap-1 rounded-[var(--radius-xs)] px-2 py-1 text-[0.75rem] font-medium text-ink-500 transition-colors hover:bg-canvas-2 hover:text-ink-800"
              >
                <X className="size-3" />
                Clear
              </button>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
