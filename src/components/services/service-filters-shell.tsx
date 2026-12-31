"use client";

import { FiltersPanel } from "@/components/services/service-filters";
import type { CategorySummary } from "@/lib/types";

export function ServiceFiltersShell({
  categories,
  resultCount,
}: {
  categories: CategorySummary[];
  resultCount: number;
}) {
  return <FiltersPanel categories={categories} resultCount={resultCount} />;
}
