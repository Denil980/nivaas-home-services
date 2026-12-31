import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, ShieldCheck, Users } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";
import { getServiceLocations } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "About Nivaas",
  description:
    "Learn how Nivaas connects households across India with verified home service professionals and transparent pricing.",
};

const PILLARS = [
  {
    icon: ShieldCheck,
    title: "Verified professionals",
    body: "Every technician completes identity and contact verification before receiving customer bookings.",
  },
  {
    icon: CheckCircle2,
    title: "Upfront, itemised pricing",
    body: "Starting prices, package inclusions, and optional add-ons are published before you confirm a visit.",
  },
  {
    icon: Users,
    title: "Dedicated city operations",
    body: "Local support teams monitor dispatch windows, reschedules, and post-service quality checks.",
  },
];

export default async function AboutPage() {
  const locations = await getServiceLocations();

  return (
    <InfoPageShell
      eyebrow="Company"
      title="About Nivaas"
      description="Nivaas is a home services marketplace built to make everyday repairs, deep cleaning, and maintenance predictable and transparent."
    >
      <div className="grid gap-6 md:grid-cols-3">
        {PILLARS.map((pillar) => {
          const Icon = pillar.icon;
          return (
            <div
              key={pillar.title}
              className="rounded-[var(--radius-lg)] border border-line bg-white p-6"
            >
              <Icon className="size-6 text-brand-700" strokeWidth={1.8} />
              <h2 className="mt-4 font-heading text-[1.125rem] font-semibold text-ink-900">
                {pillar.title}
              </h2>
              <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-600">
                {pillar.body}
              </p>
            </div>
          );
        })}
      </div>

      <div className="mt-10 rounded-[var(--radius-lg)] border border-line bg-canvas-2 p-6 sm:p-8">
        <h2 className="font-heading text-[1.25rem] font-semibold text-ink-900">
          Where we operate
        </h2>
        <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-600">
          We currently serve {locations.length} cities across India:{" "}
          {locations.map((l) => l.city).join(", ")}.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <Button asChild>
            <Link href="/services">Browse services</Link>
          </Button>
          <Button variant="secondary" asChild>
            <Link href="/partner">Become a Partner</Link>
          </Button>
        </div>
      </div>
    </InfoPageShell>
  );
}
