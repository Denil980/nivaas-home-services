import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { BookingWizard } from "@/components/booking/booking-wizard";
import {
  getAvailableSlots,
  getPlatformConfig,
  getServiceBySlug,
  getServiceLocations,
} from "@/server/services-repo";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const service = await getServiceBySlug(slug);
  return {
    title: service ? `Book ${service.name}` : "Book a service",
    description: service
      ? `Choose a package, address and convenient time slot for ${service.name}.`
      : "Book a home service at your convenience.",
    robots: { index: false, follow: true },
  };
}

export default async function BookServicePage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const [locations, config] = await Promise.all([
    getServiceLocations(),
    getPlatformConfig(),
  ]);

  const requestedLocation =
    typeof sp.location === "string" ? sp.location : null;
  const activeLocation =
    locations.find((location) => location.slug === requestedLocation) ??
    locations[0];

  const service = await getServiceBySlug(slug, activeLocation?.id);
  if (!service) notFound();

  const slots = activeLocation
    ? await getAvailableSlots(activeLocation.id, 21)
    : [];

  const initialAddons: Record<string, number> = {};
  const addonsParam = typeof sp.addons === "string" ? sp.addons : "";
  for (const pair of addonsParam.split(",")) {
    const [id, quantity] = pair.split(":");
    const parsedQuantity = Number(quantity);
    if (id && Number.isInteger(parsedQuantity) && parsedQuantity > 0) {
      initialAddons[id] = Math.min(parsedQuantity, 5);
    }
  }

  const initialPackageId =
    typeof sp.package === "string" ? sp.package : null;

  return (
    <>
      <SiteHeader
        locations={locations}
        activeLocation={activeLocation?.slug ?? null}
      />

      <main className="flex-1 bg-canvas-2">
        <div className="border-b border-brand-800/40 bg-green-fade py-6 text-white">
          <div className="container-page">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-white/75">
                <li>
                  <Link href="/" className="hover:text-white">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-white/40" />
                </li>
                <li>
                  <Link
                    href={`/services/${service.slug}`}
                    className="hover:text-white"
                  >
                    {service.name}
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-white/40" />
                </li>
                <li className="font-medium text-white" aria-current="page">
                  Book service
                </li>
              </ol>
            </nav>
            <h1 className="mt-3 font-heading text-[1.5rem] font-extrabold tracking-[-0.02em] text-white sm:text-[1.75rem]">
              Book {service.name}
            </h1>
          </div>
        </div>

        <div className="container-page py-8 lg:py-10">
          <BookingWizard
            service={{
              id: service.id,
              slug: service.slug,
              name: service.name,
              pricingModel: service.pricingModel,
              basePriceMinor: service.basePriceMinor,
              maxPriceMinor: service.maxPriceMinor,
              durationMinutes: service.durationMinutes,
              categoryName: service.categoryName,
              packages: service.packages,
              addons: service.addons,
            }}
            locations={locations}
            savedAddresses={[]}
            slots={slots}
            initialLocationSlug={activeLocation?.slug}
            initialPackageId={initialPackageId}
            initialAddons={initialAddons}
            taxPercent={config.taxPercent}
            cashAfterServiceEnabled={config.cashAfterServiceEnabled}
            onlinePaymentEnabled={config.onlinePaymentEnabled}
            authenticatedCustomerId={null}
          />
        </div>
      </main>

      <SiteFooter config={config} locations={locations} />
    </>
  );
}
