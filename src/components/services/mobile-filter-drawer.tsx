"use client";

import * as React from "react";
import { X } from "lucide-react";
import {
  ActiveFilterChips,
  FiltersPanel,
  MobileFilterButton,
} from "@/components/services/service-filters";
import type { CategorySummary } from "@/lib/types";

export function MobileFilterDrawer({
  categories,
  resultCount,
}: {
  categories: CategorySummary[];
  resultCount: number;
}) {
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <MobileFilterButton onClick={() => setOpen(true)} count={0} />

      {open ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close filters"
            onClick={() => setOpen(false)}
            className="absolute inset-0 bg-ink-900/45 backdrop-blur-[2px]"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Filters"
            className="absolute inset-y-0 right-0 flex w-[min(21rem,90vw)] flex-col bg-white shadow-xl"
          >
            <div className="flex h-14 shrink-0 items-center justify-between border-b border-line px-4">
              <p className="font-heading text-[0.9375rem] font-bold text-ink-900">
                Filter services
              </p>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] text-ink-500 hover:bg-canvas-2"
                aria-label="Close filters"
              >
                <X className="size-4.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-5">
              <FiltersPanel
                categories={categories}
                resultCount={resultCount}
                onClose={() => setOpen(false)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
