import type { Metadata } from "next";
import Link from "next/link";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";
import { getPlatformConfig } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Contact Us",
  description:
    "Get in touch with Nivaas customer support for booking help, rescheduling, or partner enquiries.",
};

export default async function ContactPage() {
  const config = await getPlatformConfig();

  return (
    <InfoPageShell
      eyebrow="Support"
      title="Contact Nivaas"
      description="Reach our operations and customer support team for help with an active booking, pricing questions, or feedback."
    >
      <div className="grid gap-6 md:grid-cols-3">
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6">
          <Phone className="size-5 text-brand-700" strokeWidth={1.8} />
          <h2 className="mt-4 font-heading text-[1.0625rem] font-semibold text-ink-900">
            Phone support
          </h2>
          <p className="mt-2 text-[0.9375rem] text-ink-600">
            <a
              href={`tel:${config.supportPhone.replace(/\s/g, "")}`}
              className="font-medium text-brand-700 hover:underline"
            >
              {config.supportPhone}
            </a>
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6">
          <Mail className="size-5 text-brand-700" strokeWidth={1.8} />
          <h2 className="mt-4 font-heading text-[1.0625rem] font-semibold text-ink-900">
            Email support
          </h2>
          <p className="mt-2 text-[0.9375rem] text-ink-600">
            <a
              href={`mailto:${config.supportEmail}`}
              className="font-medium text-brand-700 hover:underline"
            >
              {config.supportEmail}
            </a>
          </p>
        </div>

        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-6">
          <Clock className="size-5 text-brand-700" strokeWidth={1.8} />
          <h2 className="mt-4 font-heading text-[1.0625rem] font-semibold text-ink-900">
            Operating hours
          </h2>
          <p className="mt-2 text-[0.9375rem] text-ink-600">
            Daily, 8:00 AM – 9:00 PM
          </p>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild>
          <Link href="/help">Visit Help Centre</Link>
        </Button>
        <Button variant="secondary" asChild>
          <Link href="/locations">
            <MapPin className="size-4" />
            Check service locations
          </Link>
        </Button>
      </div>
    </InfoPageShell>
  );
}
