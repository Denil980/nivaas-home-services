import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, MapPin, Package, Search } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ServiceCard } from "@/components/services/service-card";
import { MobileFilterButton } from "@/components/services/service-filters";
import { ServiceFiltersShell } from "@/components/services/service-filters-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { Button } from "@/components/ui/button";
import { getCategories, getPlatformConfig, getServiceLocations } from "@/server/services-repo";
import { getServices } from "@/server/services-repo";
import { Suspense } from "react";

export const dynamic = "force-dynamic";

interface PageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  searchParams,
}: PageProps): Promise<Metadata> {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : null;
  const category =
    typeof params.category === "string" ? params.category : null;

  let title = "Home Services";
  let description =
    "Browse cleaning, repair, plumbing, electrical, pest control and maintenance services with transparent pricing.";

  if (query) {
    title = `Search results for "${query}"`;
    description = `Home services matching ${query}. Compare transparent starting prices, durations and verified customer ratings.`;
  } else if (category) {
    title = category.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    description = `${title} services across our operating cities with verified professionals and clear pricing.`;
  }

  return {
    title,
    description,
    alternates: { canonical: "/services" },
    robots: query ? { index: false, follow: true } : undefined,
  };
}

export default async function ServicesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const query = typeof params.q === "string" ? params.q : "";
  const categories = Array.isArray(params.category)
    ? params.category
    : typeof params.category === "string" && params.category
      ? [params.category]
      : [];
  const price = typeof params.price === "string" ? params.price : "";
  const duration = typeof params.duration === "string" ? params.duration : "";
  const sort =
    typeof params.sort === "string"
      ? (params.sort as
          | "recommended"
          | "price_low"
          | "price_high"
          | "rating"
          | "duration")
      : "recommended";

  const [allCategories, locations, config, result] = await Promise.all([
    getCategories(),
    getServiceLocations(),
    getPlatformConfig(),
    getServices({
      search: query,
      categorySlugs: categories,
      maxPriceMinor: price ? Number(price.split("-")[1]) : undefined,
      maxDuration: duration ? Number(duration) : undefined,
      sort,
    }),
  ]);

  const activeLocationSlug =
    typeof params.location === "string" ? params.location : null;
  const activeLocation = locations.find((l) => l.slug === activeLocationSlug);

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      {
        "@type": "ListItem",
        position: 1,
        name: "Home",
        item: "https://nivaas.example/",
      },
      {
        "@type": "ListItem",
        position: 2,
        name: "Services",
        item: "https://nivaas.example/services",
      },
    ],
  };

  return (
    <>
      <SiteHeader locations={locations} activeLocation={activeLocationSlug} />

      <main className="flex-1">
        {/* Page head */}
        <section className="border-b border-brand-800/40 bg-green-fade py-8 lg:py-10 text-white">
          <div className="container-page">
            <nav aria-label="Breadcrumb">
              <ol className="flex items-center gap-1.5 text-[0.8125rem] text-white/75">
                <li>
                  <Link
                    href="/"
                    className="transition-colors duration-150 hover:text-white"
                  >
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-white/40" />
                </li>
                <li className="font-medium text-white" aria-current="page">
                  Services
                </li>
              </ol>
            </nav>

            <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
              <div className="max-w-2xl">
                <h1 className="font-heading text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.025em] text-white sm:text-[2.125rem]">
                  {query
                    ? `Results for "${query}"`
                    : categories.length === 1
                      ? allCategories.find((c) => c.slug === categories[0])?.name ??
                        "Services"
                      : "All home services"}
                </h1>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-white/80">
                  {result.total}{" "}
                  {result.total === 1 ? "service" : "services"} available
                  {activeLocation ? ` in ${activeLocation.city}` : ""}. Prices
                  shown are starting prices and are confirmed before work begins.
                </p>
              </div>

              {activeLocation ? (
                <span className="inline-flex w-fit items-center gap-1.5 rounded-[var(--radius-sm)] border border-white/25 bg-white/15 backdrop-blur-md px-3 py-2 text-[0.8125rem] font-medium text-white">
                  <MapPin
                    className="size-4 shrink-0 text-brand-200"
                    strokeWidth={1.8}
                    aria-hidden="true"
                  />
                  {activeLocation.city}
                </span>
              ) : null}
            </div>
          </div>
        </section>

        <div className="container-page py-10 lg:py-12">
          <div className="lg:grid lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10">
            {/* Desktop filters */}
            <aside className="hidden lg:block">
              <div className="sticky top-28 max-h-[calc(100dvh-8rem)] overflow-y-auto pr-2">
                <Suspense fallback={<div className="h-96" />}>
                  <ServiceFiltersShell
                    categories={allCategories}
                    resultCount={result.total}
                  />
                </Suspense>
              </div>
            </aside>

            {/* Results */}
            <div>
              <div className="mb-5 flex items-center justify-between gap-3">
                <Suspense fallback={null}>
                  <MobileFilterWrapper
                    categories={allCategories}
                    resultCount={result.total}
                  />
                </Suspense>
                <p className="ml-auto text-[0.8125rem] text-ink-500">
                  Showing {result.services.length} of {result.total}
                </p>
              </div>

              {result.services.length ? (
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {result.services.map((service, i) => (
                    <ServiceCard
                      key={service.id}
                      service={service}
                      priority={i < 3}
                    />
                  ))}
                </div>
              ) : (
                <div className="rounded-[var(--radius-lg)] border border-line bg-canvas-2">
                  <EmptyState
                    icon={<Search className="size-5" strokeWidth={1.7} />}
                    title="No services match those filters"
                    description="Try removing a filter or broadening your search. You can also request service availability for your area."
                    action={
                      <Link href="/services">
                        <Button variant="secondary" size="md">
                          Clear all filters
                        </Button>
                      </Link>
                    }
                  />
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <SiteFooter config={config} locations={locations} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </>
  );
}

async function MobileFilterWrapper({
  categories,
  resultCount,
}: {
  categories: Awaited<ReturnType<typeof getCategories>>;
  resultCount: number;
}) {
  const { MobileFilterDrawer } = await import(
    "@/components/services/mobile-filter-drawer"
  );
  return (
    <MobileFilterDrawer
      categories={categories}
      resultCount={resultCount}
    />
  );
}
