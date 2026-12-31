import Image from "next/image";
import Link from "next/link";
import { Clock3, Star } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDuration, formatINR } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { ServiceSummary } from "@/lib/types";

const FALLBACK_IMAGE = "/images/services/photo-1581578731548-c64695cc6952.jpg";

export function PriceLabel({
  service,
  className,
}: {
  service: Pick<
    ServiceSummary,
    "pricingModel" | "basePriceMinor" | "maxPriceMinor"
  >;
  className?: string;
}) {
  if (service.pricingModel === "quotation") {
    return (
      <span className={cn("font-heading text-[1.0625rem] font-bold text-ink-900", className)}>
        On request
      </span>
    );
  }

  if (service.pricingModel === "inspection") {
    return (
      <span className={cn("font-heading text-[1.0625rem] font-bold text-ink-900", className)}>
        {formatINR(service.basePriceMinor)}{" "}
        <span className="text-[0.8125rem] font-medium text-ink-500">
          inspection fee
        </span>
      </span>
    );
  }

  if (service.pricingModel === "starting_from") {
    return (
      <span className={cn("font-heading text-[1.0625rem] font-bold text-ink-900", className)}>
        From {formatINR(service.basePriceMinor)}
      </span>
    );
  }

  return (
    <span className={cn("font-heading text-[1.0625rem] font-bold text-ink-900", className)}>
      {formatINR(service.basePriceMinor)}
    </span>
  );
}

export function RatingRow({
  average,
  count,
  className,
}: {
  average: number;
  count: number;
  className?: string;
}) {
  if (count === 0) {
    return (
      <span className={cn("text-[0.75rem] text-ink-400", className)}>
        No ratings yet
      </span>
    );
  }
  return (
    <span className={cn("inline-flex items-center gap-1 text-[0.75rem]", className)}>
      <Star
        className="size-3.5 fill-[#d79a6c] text-[#d79a6c]"
        strokeWidth={1.5}
        aria-hidden="true"
      />
      <span className="font-semibold text-ink-800 tabular">
        {average.toFixed(1)}
      </span>
      <span className="text-ink-400">({count.toLocaleString("en-IN")})</span>
    </span>
  );
}

export function ServiceCard({
  service,
  className,
  showCategory = true,
  priority = false,
}: {
  service: ServiceSummary;
  className?: string;
  showCategory?: boolean;
  priority?: boolean;
}) {
  return (
    <article
      className={cn(
        "glass-card group flex flex-col overflow-hidden rounded-[var(--radius-lg)]",
        "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_14px_30px_-12px_rgba(23,76,60,0.18)]",
        className,
      )}
    >
      <Link
        href={`/services/${service.slug}`}
        className="relative block aspect-[4/3] overflow-hidden bg-canvas-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
        tabIndex={-1}
        aria-hidden="true"
      >
        <Image
          src={service.imageUrl ?? FALLBACK_IMAGE}
          alt=""
          fill
          priority={priority}
          loading={priority ? undefined : "lazy"}
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
          className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-[1.03]"
        />
        {service.isPopular ? (
          <span className="absolute left-3 top-3">
            <Badge variant="solid" size="sm">
              Popular
            </Badge>
          </span>
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        {showCategory ? (
          <p className="mb-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-400">
            {service.categoryName}
          </p>
        ) : null}

        <h3 className="font-heading text-[1rem] font-bold leading-snug text-ink-900">
          <Link
            href={`/services/${service.slug}`}
            className="transition-colors duration-150 hover:text-brand-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600"
          >
            {service.name}
          </Link>
        </h3>

        {service.shortDescription ? (
          <p className="mt-1.5 line-clamp-2 text-[0.8125rem] leading-relaxed text-ink-500">
            {service.shortDescription}
          </p>
        ) : null}

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <RatingRow average={service.ratingAverage} count={service.ratingCount} />
          <span className="inline-flex items-center gap-1 text-[0.75rem] text-ink-400">
            <Clock3 className="size-3.5" strokeWidth={1.7} aria-hidden="true" />
            {formatDuration(service.durationMinutes)}
          </span>
        </div>

        <div className="mt-4 flex items-end justify-between gap-3 border-t border-line pt-3.5">
          <div className="min-w-0">
            <PriceLabel service={service} />
            {service.pricingModel === "starting_from" &&
            service.maxPriceMinor &&
            service.maxPriceMinor > service.basePriceMinor ? (
              <p className="mt-0.5 text-[0.6875rem] text-ink-400">
                up to {formatINR(service.maxPriceMinor)}
              </p>
            ) : null}
          </div>
          <Button asChild size="sm" variant="secondary">
            <Link href={`/services/${service.slug}`}>
              View
              <span className="sr-only"> {service.name}</span>
            </Link>
          </Button>
        </div>
      </div>
    </article>
  );
}
