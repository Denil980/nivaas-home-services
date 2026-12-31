import Link from "next/link";
import { Mail, MapPin, Phone } from "lucide-react";
import { BrandLogo } from "@/components/brand/logo";
import type { PlatformConfig, ServiceLocationSummary } from "@/lib/types";

const FOOTER_GROUPS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Services",
    links: [
      { label: "AC Service and Repair", href: "/services?category=ac-service-repair" },
      { label: "Electrician", href: "/services?category=electrician" },
      { label: "Plumbing", href: "/services?category=plumbing" },
      { label: "Home Cleaning", href: "/services?category=home-cleaning" },
      { label: "Pest Control", href: "/services?category=pest-control" },
      { label: "Painting", href: "/services?category=painting" },
      { label: "All services", href: "/services" },
    ],
  },
  {
    title: "Company",
    links: [
      { label: "About Nivaas", href: "/about" },
      { label: "Blog", href: "/blog" },
      { label: "Testimonials", href: "/testimonials" },
      { label: "Become a Partner", href: "/partner" },
      { label: "Service locations", href: "/locations" },
      { label: "Contact us", href: "/contact" },
    ],
  },
  {
    title: "Support",
    links: [
      { label: "Help Centre", href: "/help" },
      { label: "Track a booking", href: "/dashboard/bookings" },
      { label: "Cancel a booking", href: "/help" },
      { label: "Refunds", href: "/refund-policy" },
      { label: "Service quality", href: "/help" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/privacy-policy" },
      { label: "Terms and Conditions", href: "/terms-and-conditions" },
      { label: "Cancellation Policy", href: "/cancellation-policy" },
      { label: "Refund Policy", href: "/refund-policy" },
    ],
  },
];

export function SiteFooter({
  config,
  locations,
}: {
  config: PlatformConfig;
  locations: ServiceLocationSummary[];
}) {
  const year = new Date().getFullYear();

  return (
    <footer className="mt-auto border-t border-brand-800 bg-brand-900 text-white">
      <div className="container-page">
        {/* Locations strip */}
        <div className="flex flex-col gap-4 border-b border-white/15 py-8 md:flex-row md:items-center md:justify-between">
          <div className="flex items-start gap-2.5">
            <MapPin
              className="mt-0.5 size-4 shrink-0 text-brand-200"
              strokeWidth={1.8}
              aria-hidden="true"
            />
            <div>
              <p className="text-[0.875rem] font-semibold text-white">
                We currently operate in {locations.length} cities
              </p>
              <p className="mt-0.5 text-[0.8125rem] text-white/75">
                {locations.map((l) => l.city).join(" · ")}
              </p>
            </div>
          </div>
          <Link
            href="/locations"
            className="inline-flex items-center gap-1.5 text-[0.875rem] font-semibold text-brand-200 transition-colors duration-150 hover:text-white"
          >
            Check serviceability at your address
            <span aria-hidden="true">&rarr;</span>
          </Link>
        </div>

        {/* Main columns */}
        <div className="grid gap-10 py-12 lg:grid-cols-[minmax(0,1.3fr)_repeat(4,minmax(0,1fr))] lg:gap-8">
          <div className="space-y-4">
            <BrandLogo inverted />
            <p className="max-w-xs text-[0.875rem] leading-relaxed text-white/75">
              Nivaas connects households with trained home service professionals
              for cleaning, repair and maintenance work across India.
            </p>
            <div className="space-y-2 pt-1">
              <a
                href={`tel:${config.supportPhone.replace(/\s/g, "")}`}
                className="flex items-center gap-2.5 text-[0.875rem] text-white/80 transition-colors duration-150 hover:text-white"
              >
                <Phone className="size-4 shrink-0 text-brand-200" strokeWidth={1.8} aria-hidden="true" />
                {config.supportPhone}
              </a>
              <a
                href={`mailto:${config.supportEmail}`}
                className="flex items-center gap-2.5 text-[0.875rem] text-white/80 transition-colors duration-150 hover:text-white"
              >
                <Mail className="size-4 shrink-0 text-brand-200" strokeWidth={1.8} aria-hidden="true" />
                {config.supportEmail}
              </a>
            </div>
          </div>

          {FOOTER_GROUPS.map((group) => (
            <div key={group.title}>
              <h3 className="font-heading text-[0.8125rem] font-bold uppercase tracking-[0.1em] text-white">
                {group.title}
              </h3>
              <ul className="mt-4 space-y-2.5">
                {group.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="text-[0.875rem] leading-snug text-white/75 transition-colors duration-150 hover:text-white"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Bottom bar */}
        <div className="flex flex-col gap-3 border-t border-white/15 py-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-[0.8125rem] text-white/60">
            &copy; {year} Nivaas Home Services. All rights reserved.
          </p>
          <p className="text-[0.8125rem] text-white/60">
            Prices shown include applicable taxes where stated. Final amount is
            confirmed before work begins.
          </p>
        </div>
      </div>
    </footer>
  );
}
