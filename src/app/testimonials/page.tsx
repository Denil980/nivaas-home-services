import type { Metadata } from "next";
import Link from "next/link";
import { and, desc, eq } from "drizzle-orm";
import { Star } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";
import { db } from "@/db";
import { customers, profiles, reviews, services, testimonials } from "@/db/schema";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Testimonials",
  description:
    "Read what homeowners across India say about Nivaas professionals and services.",
};

export default async function TestimonialsPage() {
  const [adminTestimonials, verifiedReviews] = await Promise.all([
    db
      .select()
      .from(testimonials)
      .where(eq(testimonials.status, "published"))
      .orderBy(desc(testimonials.createdAt)),
    db
      .select({
        id: reviews.id,
        customerName: profiles.fullName,
        serviceName: services.name,
        comment: reviews.comment,
        rating: reviews.rating,
        title: reviews.title,
      })
      .from(reviews)
      .innerJoin(customers, eq(customers.id, reviews.customerId))
      .innerJoin(profiles, eq(profiles.id, customers.profileId))
      .innerJoin(services, eq(services.id, reviews.serviceId))
      .where(and(eq(reviews.isPublished, true)))
      .orderBy(desc(reviews.createdAt))
      .limit(12),
  ]);

  const combined = [
    ...adminTestimonials.map((t) => ({
      id: t.id,
      customerName: t.customerName,
      subtitle: t.cityOrService ?? "Verified Customer",
      quote: t.quote,
      rating: t.rating,
      title: null as string | null,
    })),
    ...verifiedReviews.map((r) => ({
      id: r.id,
      customerName: r.customerName,
      subtitle: r.serviceName,
      quote: r.comment ?? "",
      rating: r.rating,
      title: r.title,
    })),
  ];

  return (
    <InfoPageShell
      eyebrow="Customer Stories"
      title="What Homeowners Say"
      description="Feedback from households across India after booking cleaning, repairs, and home maintenance with Nivaas."
    >
      {combined.length ? (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {combined.map((item) => (
            <figure
              key={item.id}
              className="flex flex-col rounded-[var(--radius-lg)] border border-line bg-white p-6"
            >
              <div className="flex items-center gap-1 text-amber-500" aria-label={`${item.rating} out of 5 stars`}>
                {Array.from({ length: 5 }).map((_, i) => (
                  <Star
                    key={i}
                    className={`size-4 ${i < item.rating ? "fill-current" : "text-ink-200"}`}
                  />
                ))}
              </div>

              {item.title ? (
                <figcaption className="mt-3 font-heading text-[1rem] font-bold text-ink-900">
                  {item.title}
                </figcaption>
              ) : null}

              <blockquote className="mt-3 flex-1 text-[0.9375rem] leading-relaxed text-ink-600">
                &ldquo;{item.quote}&rdquo;
              </blockquote>

              <figcaption className="mt-5 flex items-center gap-3 border-t border-line pt-4">
                <span className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-brand-50 font-heading text-[0.875rem] font-bold text-brand-700">
                  {item.customerName.charAt(0).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[0.875rem] font-semibold text-ink-900">
                    {item.customerName}
                  </p>
                  <p className="truncate text-[0.75rem] text-ink-500">
                    {item.subtitle}
                  </p>
                </div>
              </figcaption>
            </figure>
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-10 text-center">
          <p className="text-[0.9375rem] text-ink-500">
            No testimonials published yet.
          </p>
        </div>
      )}

      <div className="mt-10 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/services">Book a service</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/blog">Read home care guides</Link>
        </Button>
      </div>
    </InfoPageShell>
  );
}
