"use client";

import * as React from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import type { AvailableSlot } from "@/lib/types";

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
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

export function BookingCalendar({
  slots,
  selectedDate,
  onSelectDate,
}: {
  slots: AvailableSlot[];
  selectedDate: string;
  onSelectDate: (date: string) => void;
}) {
  const slotMap = React.useMemo(() => {
    const map = new Map<
      string,
      { label: string; hasAvailability: boolean }
    >();
    for (const day of slots) {
      map.set(day.date, {
        label: day.label,
        hasAvailability: day.slots.some((s) => s.available),
      });
    }
    return map;
  }, [slots]);

  const initialAnchor = React.useMemo(() => {
    const parsedSelected = parseIsoDate(selectedDate);
    if (parsedSelected) return parsedSelected;
    const firstAvailable = slots.find((d) => d.slots.some((s) => s.available));
    const parsedFirst = parseIsoDate(firstAvailable?.date ?? slots[0]?.date);
    if (parsedFirst) return parsedFirst;
    const now = new Date();
    return {
      year: now.getFullYear(),
      month: now.getMonth(),
      day: now.getDate(),
    };
  }, [selectedDate, slots]);

  const [viewYear, setViewYear] = React.useState(initialAnchor.year);
  const [viewMonth, setViewMonth] = React.useState(initialAnchor.month);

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

  const selectedEntry = selectedDate ? slotMap.get(selectedDate) : undefined;

  return (
    <div className="rounded-[var(--radius-lg)] border border-line bg-white p-4 sm:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={prevMonth}
            aria-label="Previous month"
            className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] border border-line text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
          >
            <ChevronLeft className="size-4" />
          </button>
          <span className="min-w-[8.5rem] text-center font-heading text-[0.9375rem] font-bold text-ink-900">
            {MONTHS[viewMonth]} {viewYear}
          </span>
          <button
            type="button"
            onClick={nextMonth}
            aria-label="Next month"
            className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] border border-line text-ink-600 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-800"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>

        {selectedEntry ? (
          <span className="inline-flex items-center rounded-full bg-brand-50 px-3 py-1 text-[0.75rem] font-semibold text-brand-800">
            Selected: {selectedEntry.label}
          </span>
        ) : (
          <span className="text-[0.75rem] text-ink-400">
            Pick an available date
          </span>
        )}
      </div>

      <div className="mb-1.5 grid grid-cols-7 text-center">
        {WEEKDAYS.map((wd) => (
          <span
            key={wd}
            className="py-1 text-[0.6875rem] font-bold uppercase tracking-wider text-ink-400"
          >
            {wd}
          </span>
        ))}
      </div>

      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: firstWeekday }).map((_, i) => (
          <span key={`empty-${i}`} className="h-10 sm:h-11" />
        ))}
        {Array.from({ length: daysInMonth }).map((_, idx) => {
          const dayNum = idx + 1;
          const iso = toIsoDate(viewYear, viewMonth, dayNum);
          const entry = slotMap.get(iso);
          const hasAvailability = Boolean(entry?.hasAvailability);
          const isSelected = selectedDate === iso;

          return (
            <button
              key={iso}
              type="button"
              disabled={!hasAvailability}
              aria-pressed={isSelected}
              aria-label={entry?.label ?? iso}
              onClick={() => hasAvailability && onSelectDate(iso)}
              className={cn(
                "flex h-10 flex-col items-center justify-center gap-0.5 rounded-[var(--radius-sm)] border text-[0.8125rem] font-semibold tabular-nums transition-colors duration-150 sm:h-11",
                isSelected
                  ? "border-brand-700 bg-brand-700 text-white shadow-xs"
                  : hasAvailability
                    ? "border-line-strong bg-white text-ink-900 hover:border-brand-400 hover:bg-brand-50/70"
                    : "cursor-not-allowed border-transparent bg-canvas-2/70 text-ink-300",
              )}
            >
              <span className="leading-none">{dayNum}</span>
              <span
                className={cn(
                  "size-1 rounded-full",
                  isSelected
                    ? "bg-white"
                    : hasAvailability
                      ? "bg-brand-600"
                      : "bg-transparent",
                )}
                aria-hidden="true"
              />
            </button>
          );
        })}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-4 border-t border-line pt-3 text-[0.75rem] text-ink-500">
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-brand-600" aria-hidden="true" />
          Available
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-brand-700 ring-2 ring-brand-200" aria-hidden="true" />
          Selected
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-2 rounded-full bg-ink-300" aria-hidden="true" />
          Unavailable
        </span>
      </div>
    </div>
  );
}
