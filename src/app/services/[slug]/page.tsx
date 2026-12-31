import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  ChevronRight,
  Clock3,
  Info,
  MapPin,
  Minus,
  Package,
  Plus,
  ShieldCheck,
  Star,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { ServiceCard, RatingRow } from "@/components/services/service-card";
import { BookingPanel } from "@/components/services/booking-panel";
import { ReviewsList } from "@/components/services/reviews-list";
import { ServiceFaq } from "@/components/services/service-faq";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getPlatformConfig, getServiceBySlug, getServiceLocations, getServiceReviews } from "@/server/services-repo";
import { formatDuration, formatINR } from "@/lib/utils";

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
  if (!service) return { title: "Service not found" };

  const title = service.metaTitle ?? `${service.name} | Nivaas`;
  const description =
    service.metaDescription ??
    service.shortDescription ??
    `${service.name} at your doorstep. Transparent pricing from ${formatINR(service.basePriceMinor)}.`;

  return {
    title,
    description,
    alternates: { canonical: `/services/${service.slug}` },
    openGraph: {
      title,
      description,
      url: `/services/${service.slug}`,
      images: service.imageUrl ? [{ url: service.imageUrl }] : undefined,
    },
  };
}

export default async function ServiceDetailPage({
  params,
  searchParams,
}: PageProps) {
  const { slug } = await params;
  const sp = await searchParams;
  const locationSlug = typeof sp.location === "string" ? sp.location : null;

  const [locations, config] = await Promise.all([
    getServiceLocations(),
    getPlatformConfig(),
  ]);

  const activeLocation = locations.find((l) => l.slug === locationSlug);
  const service = await getServiceBySlug(slug, activeLocation?.id);

  if (!service) notFound();

  const reviews = await getServiceReviews(service.id, 8);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Service",
    name: service.name,
    description: service.description ?? service.shortDescription ?? "",
    serviceType: service.categoryName,
    provider: {
      "@type": "LocalBusiness",
      name: config.brandName,
      telephone: config.supportPhone,
    },
    areaServed: locations.map((l) => ({
      "@type": "City",
      name: l.city,
    })),
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: (service.basePriceMinor / 100).toFixed(2),
      availability: "https://schema.org/InStock",
    },
    aggregateRating:
      service.ratingCount > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: service.ratingAverage.toFixed(1),
            reviewCount: service.ratingCount,
          }
        : undefined,
  };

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
      {
        "@type": "ListItem",
        position: 3,
        name: service.categoryName,
        item: `https://nivaas.example/services?category=${service.categorySlug}`,
      },
      {
        "@type": "ListItem",
        position: 4,
        name: service.name,
        item: `https://nivaas.example/services/${service.slug}`,
      },
    ],
  };

  const gallery = service.gallery.length ? service.gallery : [service.imageUrl].filter(Boolean) as string[];

  return (
    <>
      <SiteHeader locations={locations} activeLocation={locationSlug} />

      <main className="flex-1">
        {/* Breadcrumb */}
        <div className="border-b border-brand-800/40 bg-green-fade py-4 text-white">
          <div className="container-page">
            <nav aria-label="Breadcrumb">
              <ol className="flex flex-wrap items-center gap-1.5 text-[0.8125rem] text-white/75">
                <li>
                  <Link href="/" className="transition-colors duration-150 hover:text-white">
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-white/40" />
                </li>
                <li>
                  <Link
                    href="/services"
                    className="transition-colors duration-150 hover:text-white"
                  >
                    Services
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-white/40" />
                </li>
                <li>
                  <Link
                    href={`/services?category=${service.categorySlug}`}
                    className="transition-colors duration-150 hover:text-white"
                  >
                    {service.categoryName}
                  </Link>
                </li>
                <li aria-hidden="true">
                  <ChevronRight className="size-3.5 text-white/40" />
                </li>
                <li className="font-medium text-white" aria-current="page">
                  {service.name}
                </li>
              </ol>
            </nav>
          </div>
        </div>

        <div className="container-page py-8 lg:py-12">
          <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-12 xl:gap-16">
            {/* Main column */}
            <div className="min-w-0">
              {/* Title block */}
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant="brand" size="sm">
                    {service.categoryName}
                  </Badge>
                  {service.isPopular ? (
                    <Badge variant="outline" size="sm">
                      Popular
                    </Badge>
                  ) : null}
                </div>
                <h1 className="mt-3 font-heading text-[1.75rem] font-extrabold leading-[1.15] tracking-[-0.025em] text-ink-900 sm:text-[2.125rem]">
                  {service.name}
                </h1>
                {service.shortDescription ? (
                  <p className="mt-3 max-w-2xl text-[1rem] leading-relaxed text-ink-600">
                    {service.shortDescription}
                  </p>
                ) : null}

                <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
                  <RatingRow
                    average={service.ratingAverage}
                    count={service.ratingCount}
                    className="text-[0.875rem]"
                  />
                  <span className="inline-flex items-center gap-1.5 text-[0.875rem] text-ink-500">
                    <Clock3 className="size-4 text-ink-400" strokeWidth={1.7} aria-hidden="true" />
                    {formatDuration(service.durationMinutes)} typical duration
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[0.875rem] text-ink-500">
                    <ShieldCheck className="size-4 text-ink-400" strokeWidth={1.7} aria-hidden="true" />
                    Verified professionals
                  </span>
                </div>
              </div>

              {/* Gallery */}
              {gallery.length ? (
                <div className="mt-8 grid gap-3 sm:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--radius-lg)] border border-line bg-canvas-3">
                    <Image
                      src={gallery[0]}
                      alt={`${service.name} being carried out by a Nivaas professional`}
                      fill
                      priority
                      sizes="(max-width: 640px) 100vw, 60vw"
                      className="object-cover"
                    />
                  </div>
                  {gallery.length > 1 ? (
                    <div className="grid grid-rows-2 gap-3">
                      {gallery.slice(1, 3).map((img, i) => (
                        <div
                          key={img}
                          className="relative overflow-hidden rounded-[var(--radius-lg)] border border-line bg-canvas-3"
                        >
                          <Image
                            src={img}
                            alt={`${service.name} — reference image ${i + 2}`}
                            fill
                            sizes="(max-width: 640px) 100vw, 30vw"
                            className="object-cover"
                          />
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ) : null}

              {/* Description */}
              {service.description ? (
                <section className="mt-10" aria-labelledby="about-heading">
                  <h2
                    id="about-heading"
                    className="font-heading text-[1.25rem] font-bold text-ink-900"
                  >
                    About this service
                  </h2>
                  <p className="mt-3 max-w-2xl text-[0.9375rem] leading-[1.75] text-ink-600">
                    {service.description}
                  </p>
                </section>
              ) : null}

              {/* Inclusions / exclusions */}
              <div className="mt-10 grid gap-8 md:grid-cols-2">
                {service.inclusions.length ? (
                  <section aria-labelledby="included-heading">
                    <h2
                      id="included-heading"
                      className="font-heading text-[1.0625rem] font-bold text-ink-900"
                    >
                      What is included
                    </h2>
                    <ul className="mt-4 space-y-2.5">
                      {service.inclusions.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-ink-600"
                        >
                          <span
                            className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500"
                            aria-hidden="true"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}

                {service.exclusions.length ? (
                  <section aria-labelledby="excluded-heading">
                    <h2
                      id="excluded-heading"
                      className="font-heading text-[1.0625rem] font-bold text-ink-900"
                    >
                      What is not included
                    </h2>
                    <ul className="mt-4 space-y-2.5">
                      {service.exclusions.map((item) => (
                        <li
                          key={item}
                          className="flex items-start gap-2.5 text-[0.9375rem] leading-relaxed text-ink-600"
                        >
                          <span
                            className="mt-2 size-1.5 shrink-0 rounded-full bg-ink-300"
                            aria-hidden="true"
                          />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </section>
                ) : null}
              </div>

              {/* Packages */}
              {service.packages.length ? (
                <section className="mt-12" aria-labelledby="packages-heading">
                  <h2
                    id="packages-heading"
                    className="font-heading text-[1.25rem] font-bold text-ink-900"
                  >
                    Service packages
                  </h2>
                  <p className="mt-1.5 text-[0.9375rem] text-ink-500">
                    Choose the depth of work you need. Prices shown are for a
                    standard home in our operating cities.
                  </p>
                  <div className="mt-5 grid gap-4 sm:grid-cols-2">
                    {service.packages.map((pkg) => (
                      <PackageCard key={pkg.id} pkg={pkg} serviceSlug={service.slug} />
                    ))}
                  </div>
                </section>
              ) : null}

              {/* Instructions */}
              {service.instructions.length ? (
                <section className="mt-12" aria-labelledby="instructions-heading">
                  <h2
                    id="instructions-heading"
                    className="font-heading text-[1.25rem] font-bold text-ink-900"
                  >
                    Before the professional arrives
                  </h2>
                  <ol className="mt-4 space-y-3">
                    {service.instructions.map((item, i) => (
                      <li key={item} className="flex gap-3">
                        <span className="inline-flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[0.6875rem] font-bold text-brand-700">
                          {i + 1}
                        </span>
                        <span className="text-[0.9375rem] leading-relaxed text-ink-600">
                          {item}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              ) : null}

              {/* Cancellation policy */}
              <section
                className="mt-12 rounded-[var(--radius-lg)] border border-line bg-canvas-2 p-6"
                aria-labelledby="policy-heading"
              >
                <h2
                  id="policy-heading"
                  className="font-heading text-[1.0625rem] font-bold text-ink-900"
                >
                  Cancellation and reschedule policy
                </h2>
                <ul className="mt-3 space-y-2 text-[0.875rem] leading-relaxed text-ink-600">
                  <li className="flex items-start gap-2.5">
                    <Info
                      className="mt-0.5 size-4 shrink-0 text-ink-400"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                    Free cancellation or reschedule up to {config.cancellationWindowHours} hours before the scheduled slot.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Info
                      className="mt-0.5 size-4 shrink-0 text-ink-400"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                    Within {config.cancellationWindowHours} hours of the slot, a visit charge may apply.
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Info
                      className="mt-0.5 size-4 shrink-0 text-ink-400"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                    Refunds are processed to the original payment method within five to seven working days.
                  </li>
                </ul>
                <Link
                  href="/cancellation-policy"
                  className="mt-4 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand-700 transition-colors duration-150 hover:text-brand-800"
                >
                  Read the full cancellation policy
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </section>

              {/* FAQ */}
              {service.faqs.length ? (
                <section className="mt-12" aria-labelledby="service-faq-heading">
                  <h2
                    id="service-faq-heading"
                    className="font-heading text-[1.25rem] font-bold text-ink-900"
                  >
                    Questions about this service
                  </h2>
                  <div className="mt-4">
                    <ServiceFaq faqs={service.faqs} />
                  </div>
                </section>
              ) : null}

              {/* Reviews */}
              <section className="mt-12" aria-labelledby="reviews-heading">
                <h2
                  id="reviews-heading"
                  className="font-heading text-[1.25rem] font-bold text-ink-900"
                >
                  Customer reviews
                </h2>
                <div className="mt-4">
                  <ReviewsList reviews={reviews} ratingAverage={service.ratingAverage} ratingCount={service.ratingCount} />
                </div>
              </section>

              {/* Related */}
              {service.relatedServices.length ? (
                <section className="mt-14" aria-labelledby="related-heading">
                  <h2
                    id="related-heading"
                    className="font-heading text-[1.25rem] font-bold text-ink-900"
                  >
                    Related services
                  </h2>
                  <div className="mt-5 grid gap-5 sm:grid-cols-2">
                    {service.relatedServices.map((rel) => (
                      <ServiceCard key={rel.id} service={rel} showCategory={false} />
                    ))}
                  </div>
                </section>
              ) : null}
            </div>

            {/* Sticky booking panel */}
            <aside className="mt-10 lg:mt-0">
              <BookingPanel
                service={{
                  id: service.id,
                  slug: service.slug,
                  name: service.name,
                  pricingModel: service.pricingModel,
                  basePriceMinor: service.basePriceMinor,
                  maxPriceMinor: service.maxPriceMinor,
                  durationMinutes: service.durationMinutes,
                  packages: service.packages,
                  addons: service.addons,
                }}
                locations={locations}
                activeLocation={activeLocation}
                cashAfterServiceEnabled={config.cashAfterServiceEnabled}
                onlinePaymentEnabled={config.onlinePaymentEnabled}
                availableInLocation={service.availableInLocation}
              />
            </aside>
          </div>
        </div>
      </main>

      <SiteFooter config={config} locations={locations} />

      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
    </>
  );
}

function PackageCard({
  pkg,
  serviceSlug,
}: {
  pkg: {
    id: string;
    name: string;
    description: string | null;
    priceMinor: number;
    originalPriceMinor: number | null;
    durationMinutes: number | null;
    inclusions: string[];
    isRecommended: boolean;
  };
  serviceSlug: string;
}) {
  return (
    <div
      className={`flex flex-col rounded-[var(--radius-lg)] border bg-white p-5 ${
        pkg.isRecommended ? "border-brand-300" : "border-line"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="font-heading text-[1rem] font-bold text-ink-900">
            {pkg.name}
          </h3>
          {pkg.durationMinutes ? (
            <p className="mt-0.5 text-[0.75rem] text-ink-400">
              {formatDuration(pkg.durationMinutes)}
            </p>
          ) : null}
        </div>
        {pkg.isRecommended ? (
          <Badge variant="brand" size="sm">
            Recommended
          </Badge>
        ) : null}
      </div>

      {pkg.description ? (
        <p className="mt-2 text-[0.8125rem] leading-relaxed text-ink-500">
          {pkg.description}
        </p>
      ) : null}

      {pkg.inclusions.length ? (
        <ul className="mt-4 space-y-1.5">
          {pkg.inclusions.map((inc) => (
            <li
              key={inc}
              className="flex items-start gap-2 text-[0.8125rem] leading-snug text-ink-600"
            >
              <span
                className="mt-[0.4375rem] size-1 shrink-0 rounded-full bg-brand-400"
                aria-hidden="true"
              />
              {inc}
            </li>
          ))}
        </ul>
      ) : null}

      <div className="mt-5 flex items-end justify-between gap-3 border-t border-line pt-3.5">
        <div>
          <span className="font-heading text-[1.125rem] font-bold text-ink-900">
            {formatINR(pkg.priceMinor)}
          </span>
          {pkg.originalPriceMinor && pkg.originalPriceMinor > pkg.priceMinor ? (
            <span className="ml-2 text-[0.8125rem] text-ink-400 line-through">
              {formatINR(pkg.originalPriceMinor)}
            </span>
          ) : null}
        </div>
        <Button asChild size="sm" variant="secondary">
          <Link href={`/book/${serviceSlug}`}>Select</Link>
        </Button>
      </div>
    </div>
  );
}
