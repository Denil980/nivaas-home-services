"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { SlidersHorizontal, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn, formatINR } from "@/lib/utils";
import type { CategorySummary } from "@/lib/types";

const PRICE_BANDS = [
  { id: "0-49900", label: "Under ₹499", min: 0, max: 49900 },
  { id: "49900-99900", label: "₹499 – ₹999", min: 49900, max: 99900 },
  { id: "99900-199900", label: "₹999 – ₹1,999", min: 99900, max: 199900 },
  { id: "199900-499900", label: "₹1,999 – ₹4,999", min: 199900, max: 499900 },
  { id: "499900-", label: "Above ₹4,999", min: 499900, max: undefined },
];

const DURATION_BANDS = [
  { id: "60", label: "Up to 1 hour" },
  { id: "120", label: "Up to 2 hours" },
  { id: "240", label: "Up to 4 hours" },
];

const SORTS = [
  { id: "recommended", label: "Recommended" },
  { id: "price_low", label: "Price: low to high" },
  { id: "price_high", label: "Price: high to low" },
  { id: "rating", label: "Highest rated" },
  { id: "duration", label: "Quickest first" },
];

export interface FiltersPanelProps {
  categories: CategorySummary[];
  resultCount: number;
  onClose?: () => void;
}

export function FiltersPanel({
  categories,
  resultCount,
  onClose,
}: FiltersPanelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const selectedCategories = searchParams.getAll("category");
  const selectedPrice = searchParams.get("price") ?? "";
  const selectedDuration = searchParams.get("duration") ?? "";
  const sort = searchParams.get("sort") ?? "recommended";

  const update = (mutate: (params: URLSearchParams) => void) => {
    const params = new URLSearchParams(searchParams.toString());
    mutate(params);
    const query = params.toString();
    router.push(query ? `/services?${query}` : "/services", { scroll: false });
  };

  const toggleCategory = (slug: string) => {
    update((params) => {
      const current = params.getAll("category");
      params.delete("category");
      const next = current.includes(slug)
        ? current.filter((c) => c !== slug)
        : [...current, slug];
      next.forEach((c) => params.append("category", c));
    });
  };

  const setSingle = (key: string, value: string) => {
    update((params) => {
      if (value) params.set(key, value);
      else params.delete(key);
    });
  };

  const activeFilterCount =
    selectedCategories.length +
    (selectedPrice ? 1 : 0) +
    (selectedDuration ? 1 : 0);

  return (
    <div className="space-y-7">
      <div className="flex items-center justify-between">
        <h2 className="font-heading text-[0.9375rem] font-bold text-ink-900">
          Filters
          {activeFilterCount > 0 ? (
            <span className="ml-2 text-[0.8125rem] font-medium text-ink-400">
              ({activeFilterCount} active)
            </span>
          ) : null}
        </h2>
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="inline-flex size-8 items-center justify-center rounded-[var(--radius-sm)] text-ink-500 hover:bg-canvas-2"
            aria-label="Close filters"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      {/* Categories */}
      <fieldset>
        <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
          Category
        </legend>
        <div className="space-y-0.5">
          {categories.map((cat) => {
            const checked = selectedCategories.includes(cat.slug);
            return (
              <label
                key={cat.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-1 py-1.5 text-[0.875rem] text-ink-700 transition-colors duration-150 hover:text-ink-900"
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleCategory(cat.slug)}
                  className="size-4 shrink-0 rounded-[3px] border-line-strong text-brand-700 accent-brand-700 focus:ring-brand-600/30"
                />
                <span className="flex-1 truncate">{cat.name}</span>
                <span className="text-[0.75rem] text-ink-400 tabular">
                  {cat.serviceCount}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Price */}
      <fieldset>
        <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
          Starting price
        </legend>
        <div className="space-y-0.5">
          {PRICE_BANDS.map((band) => {
            const checked = selectedPrice === band.id;
            return (
              <label
                key={band.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-1 py-1.5 text-[0.875rem] text-ink-700 transition-colors duration-150 hover:text-ink-900"
              >
                <input
                  type="radio"
                  name="price"
                  checked={checked}
                  onChange={() =>
                    setSingle("price", checked ? "" : band.id)
                  }
                  className="size-4 shrink-0 border-line-strong text-brand-700 accent-brand-700 focus:ring-brand-600/30"
                />
                <span>{band.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Duration */}
      <fieldset>
        <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
          Time needed
        </legend>
        <div className="space-y-0.5">
          {DURATION_BANDS.map((band) => {
            const checked = selectedDuration === band.id;
            return (
              <label
                key={band.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-1 py-1.5 text-[0.875rem] text-ink-700 transition-colors duration-150 hover:text-ink-900"
              >
                <input
                  type="radio"
                  name="duration"
                  checked={checked}
                  onChange={() =>
                    setSingle("duration", checked ? "" : band.id)
                  }
                  className="size-4 shrink-0 border-line-strong text-brand-700 accent-brand-700 focus:ring-brand-600/30"
                />
                <span>{band.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {/* Sort */}
      <fieldset>
        <legend className="mb-3 text-[0.75rem] font-bold uppercase tracking-[0.1em] text-ink-400">
          Sort by
        </legend>
        <div className="space-y-0.5">
          {SORTS.map((option) => {
            const checked = sort === option.id;
            return (
              <label
                key={option.id}
                className="flex cursor-pointer items-center gap-2.5 rounded-[var(--radius-sm)] px-1 py-1.5 text-[0.875rem] text-ink-700 transition-colors duration-150 hover:text-ink-900"
              >
                <input
                  type="radio"
                  name="sort"
                  checked={checked}
                  onChange={() => setSingle("sort", option.id)}
                  className="size-4 shrink-0 border-line-strong text-brand-700 accent-brand-700 focus:ring-brand-600/30"
                />
                <span>{option.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {activeFilterCount > 0 ? (
        <Button
          variant="secondary"
          size="sm"
          className="w-full"
          onClick={() => {
            const params = new URLSearchParams();
            const q = searchParams.get("q");
            const loc = searchParams.get("location");
            if (q) params.set("q", q);
            if (loc) params.set("location", loc);
            const query = params.toString();
            router.push(query ? `/services?${query}` : "/services", {
              scroll: false,
            });
          }}
        >
          Clear all filters
        </Button>
      ) : null}

      {onClose ? (
        <Button variant="primary" className="w-full" onClick={onClose}>
          Show {resultCount} {resultCount === 1 ? "service" : "services"}
        </Button>
      ) : null}
    </div>
  );
}

export function ActiveFilterChips() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const categories = searchParams.getAll("category");
  const price = searchParams.get("price");
  const duration = searchParams.get("duration");

  const removeParam = (key: string, value?: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) {
      const current = params.getAll(key).filter((c) => c !== value);
      params.delete(key);
      current.forEach((c) => params.append(key, c));
    } else {
      params.delete(key);
    }
    const query = params.toString();
    router.push(query ? `/services?${query}` : "/services", { scroll: false });
  };

  const chips: { key: string; value?: string; label: string }[] = [];
  categories.forEach((c) =>
    chips.push({ key: "category", value: c, label: c.replace(/-/g, " ") }),
  );
  if (price) {
    const band = PRICE_BANDS.find((b) => b.id === price);
    chips.push({ key: "price", label: band?.label ?? price });
  }
  if (duration) {
    const band = DURATION_BANDS.find((b) => b.id === duration);
    chips.push({ key: "duration", label: band?.label ?? duration });
  }

  if (!chips.length) return null;

  return (
    <ul className="flex flex-wrap items-center gap-2">
      {chips.map((chip) => (
        <li key={`${chip.key}-${chip.value ?? chip.label}`}>
          <button
            type="button"
            onClick={() => removeParam(chip.key, chip.value)}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-sm)] border border-line-strong bg-white px-2.5",
              "text-[0.75rem] font-medium capitalize text-ink-700",
              "transition-[border-color,color] duration-150 hover:border-brand-300 hover:text-brand-700",
            )}
          >
            {chip.label}
            <X className="size-3.5" aria-hidden="true" />
            <span className="sr-only">Remove filter</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function MobileFilterButton({
  onClick,
  count,
}: {
  onClick: () => void;
  count: number;
}) {
  return (
    <Button
      variant="secondary"
      size="sm"
      onClick={onClick}
      className="lg:hidden"
    >
      <SlidersHorizontal className="size-4" aria-hidden="true" />
      Filters
      {count > 0 ? (
        <Badge variant="brand" size="sm" className="ml-0.5">
          {count}
        </Badge>
      ) : null}
    </Button>
  );
}
