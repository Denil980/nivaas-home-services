import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BadgeIndianRupee,
  BookOpen,
  CalendarClock,
  ClipboardCheck,
  Headphones,
  Receipt,
  ShieldCheck,
  UserCheck,
  Wrench,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ServiceCard } from "@/components/services/service-card";
import { RatingRow } from "@/components/services/service-card";
import { cn, formatDate, formatINR } from "@/lib/utils";
import type {
  CategorySummary,
  ReviewSummary,
  ServicePackage,
  ServiceSummary,
} from "@/lib/types";

/* ==========================================================================
   Section heading
   ========================================================================== */

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = "left",
  id,
  dark = false,
}: {
  eyebrow?: string;
  title: string;
  description?: string | null;
  action?: { label: string; href: string } | null;
  align?: "left" | "center";
  id?: string;
  dark?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex flex-col gap-4 md:flex-row md:items-end md:justify-between",
        align === "center" && "md:flex-col md:items-center md:text-center",
      )}
    >
      <div className={cn("max-w-2xl", align === "center" && "mx-auto")}>
        {eyebrow ? (
          <p className={cn("eyebrow", dark && "!text-brand-200")}>{eyebrow}</p>
        ) : null}
        <h2
          id={id}
          className={cn(
            "mt-2 font-heading text-[1.625rem] font-extrabold leading-[1.18] tracking-[-0.025em] sm:text-[2rem]",
            dark ? "text-white" : "text-ink-900",
          )}
        >
          {title}
        </h2>
        {description ? (
          <p
            className={cn(
              "mt-3 text-[0.9375rem] leading-relaxed",
              dark ? "text-white/80" : "text-ink-500",
            )}
          >
            {description}
          </p>
        ) : null}
      </div>
      {action ? (
        <Link
          href={action.href}
          className={cn(
            "group inline-flex shrink-0 items-center gap-1.5 text-[0.875rem] font-semibold transition-colors duration-150",
            dark
              ? "text-brand-200 hover:text-white"
              : "text-brand-700 hover:text-brand-800",
          )}
        >
          {action.label}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" strokeWidth={2} aria-hidden="true" />
        </Link>
      ) : null}
    </div>
  );
}

/* ==========================================================================
   Popular categories
   ========================================================================== */

export function CategoryGrid({
  categories,
}: {
  categories: CategorySummary[];
}) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {categories.map((cat) => (
        <Link
          key={cat.id}
          href={`/services?category=${cat.slug}`}
          className={cn(
            "group relative flex overflow-hidden rounded-[var(--radius-lg)] border border-line bg-white",
            "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_14px_30px_-12px_rgba(23,76,60,0.22)]",
          )}
        >
          <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden bg-canvas-3">
            {cat.imageUrl ? (
              <Image
                src={cat.imageUrl}
                alt=""
                fill
                loading="lazy"
                sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                className="object-cover transition-transform duration-500 ease-[cubic-bezier(0.25,1,0.5,1)] group-hover:scale-[1.04]"
              />
            ) : null}
            <span className="absolute inset-0 bg-gradient-to-t from-ink-900/78 via-ink-900/25 to-transparent" />
          </div>

          <div className="absolute inset-x-0 bottom-0 p-3">
            <p className="font-heading text-[0.8125rem] font-bold leading-tight text-white sm:text-[0.9375rem]">
              {cat.name}
            </p>
            <p className="mt-0.5 text-[0.6875rem] text-white/75">
              {cat.serviceCount}{" "}
              {cat.serviceCount === 1 ? "service" : "services"}
            </p>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ==========================================================================
   How it works
   ========================================================================== */

const STEPS = [
  {
    number: "01",
    Icon: ClipboardCheck,
    title: "Choose your service",
    body: "Browse by category or search for what you need. Every service shows its starting price, typical duration and customer rating before you commit.",
  },
  {
    number: "02",
    Icon: CalendarClock,
    title: "Select a convenient time",
    body: "Pick a date and a two-hour slot that works for you. You will only see slots that are genuinely open, and you can change your choice up to the cut-off.",
  },
  {
    number: "03",
    Icon: Wrench,
    title: "Get service at your doorstep",
    body: "A verified professional carries out the work and updates the status as they go. Pay online or in cash once the job is done.",
  },
];

export function HowItWorks() {
  return (
    <div className="grid gap-px overflow-hidden rounded-[var(--radius-lg)] border border-line bg-line md:grid-cols-3">
      {STEPS.map((step) => {
        const Icon = step.Icon;
        return (
          <div key={step.number} className="group bg-white p-6 transition-colors duration-200 hover:bg-canvas-2/50 sm:p-8">
            <div className="flex items-center justify-between">
              <span className="inline-flex size-10 items-center justify-center rounded-[var(--radius-sm)] bg-brand-50 text-brand-700 transition-colors duration-200 group-hover:bg-brand-700 group-hover:text-white">
                <Icon className="size-5" strokeWidth={1.7} aria-hidden="true" />
              </span>
              <span className="font-heading text-[0.8125rem] font-bold tabular text-ink-300">
                {step.number}
              </span>
            </div>
            <h3 className="mt-5 font-heading text-[1.0625rem] font-bold leading-snug text-ink-900">
              {step.title}
            </h3>
            <p className="mt-2 text-[0.875rem] leading-relaxed text-ink-500">
              {step.body}
            </p>
          </div>
        );
      })}
    </div>
  );
}

/* ==========================================================================
   Trust and safety
   ========================================================================== */

const TRUST_POINTS = [
  {
    Icon: UserCheck,
    title: "Professional verification",
    body: "Identity documents are verified by our operations team before a professional is approved to receive bookings.",
  },
  {
    Icon: BadgeIndianRupee,
    title: "Transparent pricing",
    body: "The price is shown before you book and the invoice breaks down every line. Additional work is quoted and approved first.",
  },
  {
    Icon: Headphones,
    title: "Support that answers",
    body: "A support desk handles reschedules, disputes and refunds. Every ticket is tracked until it is resolved.",
  },
  {
    Icon: ShieldCheck,
    title: "Service policies",
    body: "Written inclusion, exclusion and cancellation terms on every service, so there is no ambiguity at the doorstep.",
  },
];

export function TrustSection({
  body,
  dark = false,
}: {
  body?: string | null;
  dark?: boolean;
}) {
  return (
    <div className="grid gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
      <div>
        <p
          className={cn(
            "eyebrow",
            dark && "!text-brand-200",
          )}
        >
          Trust and safety
        </p>
        <h2
          id="trust-heading"
          className={cn(
            "mt-2 font-heading text-[1.625rem] font-extrabold leading-[1.18] tracking-[-0.025em] sm:text-[2rem]",
            dark ? "text-white" : "text-ink-900",
          )}
        >
          How we earn your trust
        </h2>
        {body ? (
          <p
            className={cn(
              "mt-4 text-[0.9375rem] leading-relaxed",
              dark ? "text-white/80" : "text-ink-600",
            )}
          >
            {body}
          </p>
        ) : (
          <p
            className={cn(
              "mt-4 text-[0.9375rem] leading-relaxed",
              dark ? "text-white/80" : "text-ink-600",
            )}
          >
            Every professional on Nivaas goes through document verification
            before they are approved to take bookings. We publish the price
            before the work begins, and run a support desk that a real person
            answers.
          </p>
        )}
        <Link href="/about" className="mt-6 inline-block">
          <Button variant={dark ? "inverse" : "secondary"} size="md">
            Read about our standards
            <ArrowRight className="size-4" aria-hidden="true" />
          </Button>
        </Link>
      </div>

      <dl className="grid gap-5 sm:grid-cols-2">
        {TRUST_POINTS.map((point) => {
          const Icon = point.Icon;
          return (
            <div
              key={point.title}
              className={cn(
                "rounded-[var(--radius-lg)] p-5 transition-all duration-200",
                dark
                  ? "border border-white/20 bg-white/12 backdrop-blur-md hover:-translate-y-0.5 hover:border-white/35 hover:bg-white/18"
                  : "glass-card hover:-translate-y-0.5 hover:border-brand-300",
              )}
            >
              <dt
                className={cn(
                  "flex items-center gap-2.5 font-heading text-[0.9375rem] font-bold",
                  dark ? "text-white" : "text-ink-900",
                )}
              >
                <Icon
                  className={cn(
                    "size-[1.125rem] shrink-0",
                    dark ? "text-brand-200" : "text-brand-600",
                  )}
                  strokeWidth={1.7}
                  aria-hidden="true"
                />
                {point.title}
              </dt>
              <dd
                className={cn(
                  "mt-1.5 text-[0.875rem] leading-relaxed",
                  dark ? "text-white/75" : "text-ink-500",
                )}
              >
                {point.body}
              </dd>
            </div>
          );
        })}
      </dl>
    </div>
  );
}

/* ==========================================================================
   Packages
   ========================================================================== */

export function PackagesStrip({
  packages,
}: {
  packages: { serviceSlug: string; serviceName: string; pkg: ServicePackage }[];
}) {
  if (!packages.length) return null;

  return (
    <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
      {packages.map(({ serviceSlug, serviceName, pkg }) => (
        <Link
          key={pkg.id}
          href={`/services/${serviceSlug}`}
          className={cn(
            "group flex h-full min-w-0 flex-col rounded-[var(--radius-lg)] border bg-white p-5",
            "transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:shadow-[0_14px_30px_-12px_rgba(23,76,60,0.16)]",
            pkg.isRecommended
              ? "border-brand-500/70 shadow-sm ring-1 ring-brand-500/15 hover:border-brand-600"
              : "border-line hover:border-brand-300",
          )}
        >
          <div className="flex items-start justify-between gap-3">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-400">
              {serviceName}
            </p>
            {pkg.isRecommended ? (
              <Badge variant="brand" size="sm">
                Recommended
              </Badge>
            ) : null}
          </div>

          <h3 className="mt-2 font-heading text-[1.0625rem] font-bold leading-snug text-ink-900">
            {pkg.name}
          </h3>
          {pkg.description ? (
            <p className="mt-1.5 text-[0.8125rem] leading-relaxed text-ink-500">
              {pkg.description}
            </p>
          ) : null}

          <ul className="mt-4 flex-1 space-y-1.5">
            {pkg.inclusions.slice(0, 3).map((inc) => (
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

          <div className="mt-5 flex items-end justify-between border-t border-line pt-3.5">
            <div>
              <span className="font-heading text-[1.125rem] font-bold text-ink-900">
                {formatINR(pkg.priceMinor)}
              </span>
              {pkg.originalPriceMinor &&
              pkg.originalPriceMinor > pkg.priceMinor ? (
                <span className="ml-2 text-[0.8125rem] text-ink-400 line-through">
                  {formatINR(pkg.originalPriceMinor)}
                </span>
              ) : null}
            </div>
            <span className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-brand-700">
              View
              <ArrowRight
                className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </span>
          </div>
        </Link>
      ))}
    </div>
  );
}

/* ==========================================================================
   Reviews
   ========================================================================== */

export function ReviewsStrip({ reviews }: { reviews: ReviewSummary[] }) {
  if (!reviews.length) {
    return (
      <p className="rounded-[var(--radius-lg)] border border-line bg-canvas-2 px-5 py-8 text-center text-[0.875rem] text-ink-500">
        Customer reviews will appear here once bookings are completed and
        verified.
      </p>
    );
  }

  return (
    <div className="grid auto-rows-fr gap-4 md:grid-cols-3">
      {reviews.map((review) => (
        <figure
          key={review.id}
          className="glass-card flex h-full min-w-0 flex-col rounded-[var(--radius-lg)] p-5 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_12px_28px_-12px_rgba(17,24,39,0.12)]"
        >
          <RatingRow
            average={review.rating}
            count={1}
            className="[&_span:last-child]:hidden"
          />
          <figcaption className="mt-3 line-clamp-1 font-heading text-[0.9375rem] font-bold leading-snug text-ink-900">
            {review.title ?? "Verified customer review"}
          </figcaption>
          <blockquote className="mt-2 flex-1 line-clamp-4 text-[0.875rem] leading-relaxed text-ink-600">
            &ldquo;{review.comment}&rdquo;
          </blockquote>
          <figcaption className="mt-4 flex min-w-0 items-center gap-2.5 border-t border-line pt-3.5 text-[0.75rem] text-ink-400">
            <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[0.6875rem] font-bold text-brand-700">
              {review.customerName.charAt(0)}
            </span>
            <span className="truncate font-medium text-ink-700">
              {review.customerName}
            </span>
            <span aria-hidden="true" className="shrink-0">&middot;</span>
            <span className="truncate">{review.serviceName}</span>
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/* ==========================================================================
   Blog strip
   ========================================================================== */

export interface BlogStripPost {
  id: string;
  slug: string;
  title: string;
  excerpt: string | null;
  body: string;
  authorName: string;
  publishedAt: Date | null;
  createdAt: Date;
}

export function BlogStrip({ posts }: { posts: BlogStripPost[] }) {
  if (!posts.length) return null;

  return (
    <div className="grid gap-5 md:grid-cols-3">
      {posts.map((post) => (
        <article
          key={post.id}
          className="group flex min-w-0 flex-col rounded-[var(--radius-lg)] border border-line bg-white p-6 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-1 hover:border-brand-300 hover:shadow-[0_12px_28px_-12px_rgba(23,76,60,0.14)]"
        >
          <div className="flex items-center gap-2 text-[0.75rem] font-medium text-ink-400">
            <BookOpen className="size-3.5 text-brand-700" aria-hidden="true" />
            <span>{post.authorName}</span>
            <span aria-hidden="true">&middot;</span>
            <span>{formatDate(post.publishedAt ?? post.createdAt)}</span>
          </div>

          <h3 className="mt-3 font-heading text-[1.0625rem] font-bold leading-snug text-ink-900">
            <Link href={`/blog/${post.slug}`} className="transition-colors duration-150 group-hover:text-brand-700">
              {post.title}
            </Link>
          </h3>

          <p className="mt-2 flex-1 text-[0.875rem] leading-relaxed text-ink-600 line-clamp-3">
            {post.excerpt ?? post.body}
          </p>

          <Link
            href={`/blog/${post.slug}`}
            className="mt-4 inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand-700 hover:text-brand-800"
          >
            Read article
            <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" aria-hidden="true" />
          </Link>
        </article>
      ))}
    </div>
  );
}

/* ==========================================================================
   Policy guarantees strip
   ========================================================================== */

export function PolicyStrip({ dark = false }: { dark?: boolean }) {
  const items = [
    { Icon: Receipt, label: "Itemised invoices" },
    { Icon: UserCheck, label: "Document-verified professionals" },
    { Icon: ShieldCheck, label: "Written service policies" },
  ];
  return (
    <ul className="flex flex-wrap items-center gap-x-8 gap-y-3">
      {items.map((item) => {
        const Icon = item.Icon;
        return (
          <li
            key={item.label}
            className={cn(
              "inline-flex items-center gap-2 text-[0.8125rem] font-medium",
              dark ? "text-white/85" : "text-ink-500",
            )}
          >
            <Icon
              className={cn(
                "size-4 shrink-0",
                dark ? "text-brand-200" : "text-brand-600",
              )}
              strokeWidth={1.7}
              aria-hidden="true"
            />
            {item.label}
          </li>
        );
      })}
    </ul>
  );
}
