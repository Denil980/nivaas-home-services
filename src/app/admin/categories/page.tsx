import type { Metadata } from "next";
import Image from "next/image";
import { GripVertical } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminCategories } from "@/server/admin-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Categories",
};

export default async function AdminCategoriesPage() {
  const categories = await getAdminCategories();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[0.875rem] text-ink-500">
          {categories.length} categories. Order and availability are managed
          here and apply across the public site immediately.
        </p>
      </div>

      {categories.length ? (
        <ul className="space-y-2">
          {categories.map((category) => (
            <li
              key={category.id}
              className="flex items-center gap-3 rounded-[var(--radius-lg)] border border-line bg-white p-3.5 transition-colors duration-150 hover:border-line-strong"
            >
              <span
                className="shrink-0 text-ink-300"
                aria-hidden="true"
                title="Drag to reorder"
              >
                <GripVertical className="size-4" strokeWidth={1.8} />
              </span>

              <div className="relative size-11 shrink-0 overflow-hidden rounded-[var(--radius-sm)] border border-line bg-canvas-3">
                {category.imageUrl ? (
                  <Image
                    src={category.imageUrl}
                    alt=""
                    fill
                    sizes="44px"
                    className="object-cover"
                  />
                ) : null}
              </div>

              <div className="min-w-0 flex-1">
                <p className="text-[0.9375rem] font-semibold text-ink-900">
                  {category.name}
                </p>
                <p className="truncate text-[0.8125rem] text-ink-500">
                  {category.description ?? "No description"}
                </p>
              </div>

              <div className="hidden shrink-0 sm:block">
                <Badge variant="neutral" size="sm">
                  {category.services}{" "}
                  {category.services === 1 ? "service" : "services"}
                </Badge>
              </div>

              <Badge
                variant={category.isActive ? "success" : "neutral"}
                size="sm"
                className="shrink-0"
              >
                {category.isActive ? "Active" : "Disabled"}
              </Badge>

              <span className="hidden w-8 shrink-0 text-right text-[0.75rem] tabular text-ink-400 lg:block">
                {category.displayOrder}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white">
          <EmptyState
            title="No categories yet"
            description="Add a category to organise the services offered on the marketplace."
          />
        </div>
      )}
    </div>
  );
}
