import type { Metadata } from "next";
import { ServicesManager } from "@/components/admin/services-manager";
import { EmptyState } from "@/components/ui/empty-state";
import { getAdminCategories, getAdminServices } from "@/server/admin-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Services",
};

export default async function AdminServicesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q.toLowerCase() : "";
  const [all, categories] = await Promise.all([
    getAdminServices(),
    getAdminCategories(),
  ]);

  const filtered = query
    ? all.filter(
        (service) =>
          service.name.toLowerCase().includes(query) ||
          service.categoryName.toLowerCase().includes(query),
      )
    : all;

  if (!all.length && !categories.length) {
    return (
      <div className="rounded-[var(--radius-lg)] border border-line bg-white">
        <EmptyState
          title="No services match this search"
          description="Try clearing the search query or create categories first."
          compact
        />
      </div>
    );
  }

  return (
    <ServicesManager
      services={filtered}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
      totalCount={all.length}
    />
  );
}
