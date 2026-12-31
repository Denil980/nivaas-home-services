"use client";

import * as React from "react";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export interface BookingStep {
  id: string;
  label: string;
  shortLabel: string;
}

export const BOOKING_STEPS: BookingStep[] = [
  { id: "service", label: "Service and add-ons", shortLabel: "Service" },
  { id: "schedule", label: "Location and time", shortLabel: "Schedule" },
  { id: "confirm", label: "Contact and payment", shortLabel: "Confirm" },
];

export function BookingProgress({
  current,
  onStepClick,
  completed,
}: {
  current: number;
  onStepClick?: (index: number) => void;
  completed?: boolean;
}) {
  return (
    <nav aria-label="Booking progress" className="w-full">
      <ol className="flex items-center gap-1 sm:gap-2">
        {BOOKING_STEPS.map((step, index) => {
          const isCurrent = index === current;
          const isDone = index < current;
          const clickable = Boolean(onStepClick) && (isDone || isCurrent);

          return (
            <li key={step.id} className="flex min-w-0 flex-1 items-center gap-1 sm:gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className={cn(
                    "inline-flex size-7 shrink-0 items-center justify-center rounded-full text-[0.75rem] font-bold transition-colors duration-200",
                    isDone
                      ? "bg-brand-700 text-white"
                      : isCurrent
                        ? "border-2 border-brand-700 bg-white text-brand-700"
                        : "border border-line-strong bg-white text-ink-400",
                  )}
                  aria-current={isCurrent ? "step" : undefined}
                >
                  {isDone ? (
                    <Check className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block truncate text-[0.8125rem] font-semibold sm:text-[0.875rem]",
                      isCurrent
                        ? "text-ink-900"
                        : isDone
                          ? "text-ink-600"
                          : "text-ink-400",
                    )}
                  >
                    <span className="sm:hidden">{step.shortLabel}</span>
                    <span className="hidden sm:inline">{step.label}</span>
                  </span>
                </span>
              </div>
              {index < BOOKING_STEPS.length - 1 ? (
                <span
                  className={cn(
                    "h-px min-w-3 flex-1 transition-colors duration-200 sm:min-w-6",
                    index < current ? "bg-brand-600" : "bg-line",
                  )}
                  aria-hidden="true"
                />
              ) : null}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
