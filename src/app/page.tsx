import type { Metadata } from "next";
import Link from "next/link";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Hero } from "@/components/home/hero";
import {
  BlogStrip,
  CategoryGrid,
  HowItWorks,
  PackagesStrip,
  PolicyStrip,
  ReviewsStrip,
  SectionHeading,
  TrustSection,
} from "@/components/home/sections";
import { ServiceCard } from "@/components/services/service-card";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import {
  getCategories,
  getHomeSections,
  getPlatformConfig,
  getPopularServices,
  getServiceLocations,
  getServiceReviews,
  getFeaturedServices,
} from "@/server/services-repo";
import { db } from "@/db";
import { eq, and, desc } from "drizzle-orm";
import { blogPosts, servicePackages, services, testimonials } from "@/db/schema";
import { formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Nivaas — Expert Home Services at Your Convenience",
  description:
    "Book trusted home service professionals for cleaning, repairs, plumbing, electrical work and maintenance. Transparent pricing, verified technicians, doorstep service across India.",
  alternates: { canonical: "/" },
};

const FAQS = [
  {
    question: "How do I know what a service will cost before I book it?",
    answer:
      "Every service page shows a starting price, the full package breakdown and any optional add-ons. If a job needs inspection before a firm price can be given, we say so explicitly and charge only the inspection fee until you approve the quote.",
  },
  {
    question: "What happens if a professional does not turn up?",
    answer:
      "If nobody arrives within the confirmed window, raise it from your booking page. We re-dispatch the job and, where the service was not delivered, refund the service charge in full.",
  },
  {
    question: "Can I reschedule or cancel my booking?",
    answer:
      "Yes. You can reschedule or cancel from your customer dashboard. The applicable window and any cancellation charges are shown on the booking before you confirm, and the policy is published on every service page.",
  },
  {
    question: "Do I pay before the service is done?",
    answer:
      "Both options are available. You can pay online at the time of booking, or choose cash after service and pay the professional once the work is finished.",
  },
  {
    question: "Are the professionals background verified?",
    answer:
      "We verify identity documents and contact details before a professional is approved to receive bookings. Documents are reviewed by our operations team and are not shown publicly.",
  },
  {
    question: "What areas do you currently serve?",
    answer:
      "We operate in several cities, with coverage expanding area by area. Enter your PIN code on the services page to check whether your address is serviceable, and we will notify you when it is.",
  },
];

export default async function HomePage() {
  const [sections, categories, locations, config, popular, recommended] =
    await Promise.all([
      getHomeSections(),
      getCategories(),
      getServiceLocations(),
      getPlatformConfig(),
      getPopularServices(6),
      getFeaturedServices(6),
    ]);

  const sectionMap = new Map(sections.map((s) => [s.sectionKey, s]));
  const heroSection = sectionMap.get("hero");
  const trustSection = sectionMap.get("trust");
  const packagesSection = sectionMap.get("packages");
  const faqSection = sectionMap.get("faq");

  const recommendedServices = recommended.length ? recommended : popular;

  // Packages from the database
  const packageRows = await db
    .select({
      id: servicePackages.id,
      name: servicePackages.name,
      description: servicePackages.description,
      priceMinor: servicePackages.priceMinor,
      originalPriceMinor: servicePackages.originalPriceMinor,
      durationMinutes: servicePackages.durationMinutes,
      inclusions: servicePackages.inclusions,
      isRecommended: servicePackages.isRecommended,
      serviceSlug: services.slug,
      serviceName: services.name,
    })
    .from(servicePackages)
    .innerJoin(services, eq(services.id, servicePackages.serviceId))
    .where(
      and(
        eq(servicePackages.isActive, true),
        eq(services.isActive, true),
        eq(services.status, "published"),
      ),
    )
    .orderBy(desc(servicePackages.isRecommended), servicePackages.priceMinor)
    .limit(3);

  // Verified reviews + admin-curated testimonials
  const reviewServiceIds = popular.slice(0, 3).map((s) => s.id);
  const [adminTestimonials, ...collectedReviews] = await Promise.all([
    db
      .select()
      .from(testimonials)
      .where(eq(testimonials.status, "published"))
      .orderBy(desc(testimonials.createdAt))
      .limit(6),
    ...reviewServiceIds.map((id) => getServiceReviews(id, 1)),
  ]);

  const publishedBlogs = await db
    .select()
    .from(blogPosts)
    .where(eq(blogPosts.status, "published"))
    .orderBy(desc(blogPosts.publishedAt), desc(blogPosts.createdAt))
    .limit(3);

  const reviews = [
    ...adminTestimonials.map((t) => ({
      id: t.id,
      rating: t.rating,
      title: null,
      comment: t.quote,
      customerName: t.customerName,
      serviceName: t.cityOrService ?? "Verified Customer",
      isVerified: true,
      createdAt: t.createdAt.toISOString(),
    })),
    ...collectedReviews.flat(),
  ].slice(0, 6);

  const shortcuts =
    (heroSection?.settings?.popularShortcuts as
      | { label: string; href: string }[]
      | undefined) ?? [];

  return (
    <>
      <SiteHeader locations={locations} />

      <main className="flex-1">
        <Hero
          title={heroSection?.title ?? "Expert Home Services. At Your Convenience."}
          subtitle={heroSection?.subtitle}
          body={heroSection?.body}
          imageUrl={heroSection?.imageUrl}
          locations={locations}
          shortcuts={shortcuts}
        />

        {/* Popular categories */}
        <section className="section-y" aria-labelledby="categories-heading">
          <div className="container-page">
            <SectionHeading
              eyebrow="Browse by category"
              title="What does your home need?"
              id="categories-heading"
              action={{ label: "View all services", href: "/services" }}
            />
            <div className="mt-8">
              <CategoryGrid categories={categories} />
            </div>
          </div>
        </section>

        {/* Recommended services */}
        <section
          className="section-y border-y border-brand-800/40 bg-green-fade"
          aria-labelledby="recommended-heading"
        >
          <div className="container-page">
            <SectionHeading
              dark
              eyebrow="Recommended for you"
              title="Popular services in your city"
              id="recommended-heading"
              description="Transparent starting prices, typical duration and ratings from customers who actually booked these services."
              action={{ label: "Browse all services", href: "/services" }}
            />
            <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {recommendedServices.map((service, i) => (
                <ServiceCard key={service.id} service={service} priority={i < 3} />
              ))}
            </div>
          </div>
        </section>

        {/* How it works */}
        <section
          id="how-it-works"
          className="section-y scroll-mt-24"
          aria-labelledby="how-heading"
        >
          <div className="container-page">
            <SectionHeading
              eyebrow="How it works"
              title="Three steps to a resolved home"
              id="how-heading"
              description="Booking takes less than two minutes, and you can track the professional from assignment through to completion."
            />
            <div className="mt-8">
              <HowItWorks />
            </div>
          </div>
        </section>

        {/* Trust and safety */}
        <section
          className="section-y border-y border-brand-800/40 bg-green-fade text-white"
          aria-labelledby="trust-heading"
        >
          <div className="container-page">
            <TrustSection dark body={trustSection?.body ?? trustSection?.subtitle} />
            <div className="mt-10 border-t border-white/15 pt-8">
              <PolicyStrip dark />
            </div>
          </div>
        </section>

        {/* Packages */}
        {packageRows.length ? (
          <section className="section-y" aria-labelledby="packages-heading">
            <div className="container-page">
              <SectionHeading
                eyebrow="Packages"
                title={packagesSection?.title ?? "Service packages, priced clearly"}
                id="packages-heading"
                description={
                  packagesSection?.subtitle ??
                  "Every service is offered in tiers so you can choose the depth of work that suits your home."
                }
              />
              <div className="mt-8">
                <PackagesStrip
                  packages={packageRows.map((p) => ({
                    serviceSlug: p.serviceSlug,
                    serviceName: p.serviceName,
                    pkg: {
                      id: p.id,
                      name: p.name,
                      description: p.description,
                      priceMinor: p.priceMinor,
                      originalPriceMinor: p.originalPriceMinor,
                      durationMinutes: p.durationMinutes,
                      inclusions: p.inclusions ?? [],
                      isRecommended: p.isRecommended,
                    },
                  }))}
                />
              </div>
            </div>
          </section>
        ) : null}

        {/* Reviews */}
        <section
          className="section-y border-y border-brand-800/40 bg-green-fade"
          aria-labelledby="reviews-heading"
        >
          <div className="container-page">
            <SectionHeading
              dark
              eyebrow="Customer reviews"
              title="What customers say after the work is done"
              id="reviews-heading"
              description="Verified feedback and testimonials from households across India."
              action={{ label: "View all testimonials", href: "/testimonials" }}
            />
            <div className="mt-8">
              <ReviewsStrip reviews={reviews} />
            </div>
          </div>
        </section>

        {/* Blog */}
        {publishedBlogs.length ? (
          <section className="section-y" aria-labelledby="blog-heading">
            <div className="container-page">
              <SectionHeading
                eyebrow="Home care journal"
                title="Guides, checklists & maintenance tips"
                id="blog-heading"
                description="Practical advice from our verified technicians to keep your home running smoothly."
                action={{ label: "View all articles", href: "/blog" }}
              />
              <div className="mt-8">
                <BlogStrip posts={publishedBlogs} />
              </div>
            </div>
          </section>
        ) : null}

        {/* FAQ */}
        <section className="section-y" aria-labelledby="faq-heading">
          <div className="container-page">
            <div className="grid gap-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-16">
              <div>
                <p className="eyebrow">Support</p>
                <h2
                  id="faq-heading"
                  className="mt-2 font-heading text-[1.625rem] font-extrabold leading-[1.18] tracking-[-0.025em] text-ink-900 sm:text-[2rem]"
                >
                  {faqSection?.title ?? "Questions people ask before booking"}
                </h2>
                <p className="mt-3 text-[0.9375rem] leading-relaxed text-ink-500">
                  Still unsure about something? Our support desk is open from 8:00
                  AM to 8:00 PM, every day.
                </p>
                <Link href="/contact" className="mt-6 inline-block">
                  <Button variant="secondary" size="md">
                    Contact support
                  </Button>
                </Link>
              </div>

              <Accordion
                type="single"
                collapsible
                className="rounded-[var(--radius-lg)] border border-line bg-white px-5"
              >
                {FAQS.map((faq, i) => (
                  <AccordionItem key={faq.question} value={`faq-${i}`}>
                    <AccordionTrigger>{faq.question}</AccordionTrigger>
                    <AccordionContent>{faq.answer}</AccordionContent>
                  </AccordionItem>
                ))}
              </Accordion>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter config={config} locations={locations} />
    </>
  );
}
