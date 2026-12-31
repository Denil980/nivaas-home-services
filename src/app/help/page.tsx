import type { Metadata } from "next";
import Link from "next/link";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Help Centre",
  description:
    "Answers to common questions about booking, pricing, cancellations, refunds, and service quality at Nivaas.",
};

const HELP_TOPICS = [
  {
    title: "Booking & scheduling",
    body: "Choose your city, select a service package, and pick an available time slot. Your booking confirmation lists the exact visit window and pricing breakdown.",
  },
  {
    title: "Rescheduling & cancellation",
    body: "You can review our free cancellation window and late-cancellation rules before confirming any visit.",
    link: { label: "Read Cancellation Policy", href: "/cancellation-policy" },
  },
  {
    title: "Payments & refunds",
    body: "Cash after service is available across all cities. Where a prepaid service is not delivered, full refunds are processed to the original payment method.",
    link: { label: "Read Refund Policy", href: "/refund-policy" },
  },
  {
    title: "Service quality & support",
    body: "If a professional does not arrive within the confirmed window or work falls short of the package checklist, contact our support desk for immediate re-dispatch.",
    link: { label: "Contact support", href: "/contact" },
  },
];

export default async function HelpPage() {
  return (
    <InfoPageShell
      eyebrow="Support"
      title="Help Centre"
      description="Find quick answers on bookings, cancellations, refunds, and service standards."
    >
      <div className="grid gap-6 md:grid-cols-2">
        {HELP_TOPICS.map((topic) => (
          <div
            key={topic.title}
            className="rounded-[var(--radius-lg)] border border-line bg-white p-6"
          >
            <h2 className="font-heading text-[1.125rem] font-semibold text-ink-900">
              {topic.title}
            </h2>
            <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-600">
              {topic.body}
            </p>
            {topic.link ? (
              <Link
                href={topic.link.href}
                className="mt-4 inline-block text-[0.875rem] font-semibold text-brand-700 hover:underline"
              >
                {topic.link.label} &rarr;
              </Link>
            ) : null}
          </div>
        ))}
      </div>

      <div className="mt-8">
        <Button asChild>
          <Link href="/services">Browse all services</Link>
        </Button>
      </div>
    </InfoPageShell>
  );
}
