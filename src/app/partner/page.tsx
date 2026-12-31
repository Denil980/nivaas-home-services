import type { Metadata } from "next";
import { BadgeCheck, CalendarCheck2, Wallet } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { PartnerApplyForm } from "@/components/partner/partner-apply-form";
import { getServiceLocations } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Become a Partner",
  description:
    "Join Nivaas as a verified home service professional and receive steady local bookings.",
};

const BENEFITS = [
  {
    icon: CalendarCheck2,
    title: "Confirmed local jobs",
    body: "Receive pre-scoped bookings in your preferred city and service category.",
  },
  {
    icon: Wallet,
    title: "Transparent payouts",
    body: "Clear job breakdowns and scheduled payouts directly to your bank account.",
  },
  {
    icon: BadgeCheck,
    title: "Verified partner badge",
    body: "Stand out to households once your identity and skill verification are approved.",
  },
];

export default async function PartnerPage() {
  const locations = await getServiceLocations();

  return (
    <InfoPageShell
      eyebrow="Partner Program"
      title="Become a Nivaas Partner"
      description="Grow your home services business with verified customer bookings and transparent payouts."
    >
      <div className="space-y-10">
        <div className="grid gap-6 md:grid-cols-3">
          {BENEFITS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-[var(--radius-lg)] border border-line bg-white p-6"
              >
                <Icon className="size-6 text-brand-700" strokeWidth={1.8} />
                <h2 className="mt-4 font-heading text-[1.125rem] font-semibold text-ink-900">
                  {item.title}
                </h2>
                <p className="mt-2 text-[0.9375rem] leading-relaxed text-ink-600">
                  {item.body}
                </p>
              </div>
            );
          })}
        </div>

        <PartnerApplyForm locations={locations} />
      </div>
    </InfoPageShell>
  );
}
