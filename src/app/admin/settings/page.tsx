import type { Metadata } from "next";
import {
  Building2,
  Clock3,
  CreditCard,
  Percent,
  ScrollText,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { getPlatformConfig } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage() {
  const config = await getPlatformConfig();

  const groups = [
    {
      title: "Brand",
      Icon: Building2,
      rows: [
        { label: "Brand name", value: config.brandName },
        { label: "Tagline", value: config.brandTagline },
        { label: "Support email", value: config.supportEmail },
        { label: "Support phone", value: config.supportPhone },
      ],
    },
    {
      title: "Billing",
      Icon: Percent,
      rows: [
        { label: "GST rate", value: `${config.taxPercent}%` },
        { label: "Currency", value: config.currency },
      ],
    },
    {
      title: "Payments",
      Icon: CreditCard,
      rows: [
        {
          label: "Cash after service",
          value: config.cashAfterServiceEnabled ? "Enabled" : "Disabled",
        },
        {
          label: "Online payment",
          value: config.onlinePaymentEnabled ? "Enabled" : "Disabled",
        },
      ],
    },
    {
      title: "Booking rules",
      Icon: Clock3,
      rows: [
        {
          label: "Free cancellation window",
          value: `${config.cancellationWindowHours} hours before the slot`,
        },
      ],
    },
  ];

  return (
    <div className="space-y-4">
      <p className="text-[0.875rem] text-ink-500">
        These values are read from the platform settings table and apply across
        the public site, the booking flow and the admin console.
      </p>

      <div className="grid gap-4 lg:grid-cols-2">
        {groups.map((group) => {
          const Icon = group.Icon;
          return (
            <section
              key={group.title}
              className="rounded-[var(--radius-lg)] border border-line bg-white p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-canvas-2 text-ink-600">
                  <Icon className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
                </span>
                <h2 className="font-heading text-[1rem] font-bold text-ink-900">
                  {group.title}
                </h2>
              </div>

              <dl className="mt-4 divide-y divide-line">
                {group.rows.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-start justify-between gap-4 py-2.5 first:pt-0 last:pb-0"
                  >
                    <dt className="text-[0.875rem] text-ink-500">{row.label}</dt>
                    <dd className="text-right text-[0.875rem] font-medium text-ink-900">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          );
        })}
      </div>

      <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-canvas-2 text-ink-600">
            <ShieldCheck className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <h2 className="font-heading text-[1rem] font-bold text-ink-900">
            Role permissions
          </h2>
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[34rem] text-left">
            <thead>
              <tr className="border-b border-line">
                <th
                  scope="col"
                  className="px-2 py-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400"
                >
                  Role
                </th>
                <th
                  scope="col"
                  className="px-2 py-2 text-[0.6875rem] font-bold uppercase tracking-[0.08em] text-ink-400"
                >
                  Scope
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {[
                {
                  role: "Customer",
                  scope:
                    "Own bookings, addresses, payments and reviews only",
                },
                {
                  role: "Service professional",
                  scope:
                    "Assigned jobs, own earnings and customer details for those jobs only",
                },
                {
                  role: "Support",
                  scope: "Tickets, booking lookup and customer contact details",
                },
                {
                  role: "Operations",
                  scope: "Bookings, assignments, refunds and catalogue management",
                },
                {
                  role: "Admin",
                  scope: "All operational modules and settings",
                },
                {
                  role: "Super admin",
                  scope: "Full access including role and permission management",
                },
              ].map((row) => (
                <tr key={row.role}>
                  <td className="px-2 py-2.5 text-[0.875rem] font-medium text-ink-900">
                    {row.role}
                  </td>
                  <td className="px-2 py-2.5 text-[0.875rem] text-ink-600">
                    {row.scope}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex size-9 items-center justify-center rounded-[var(--radius-sm)] bg-canvas-2 text-ink-600">
            <ScrollText className="size-[1.125rem]" strokeWidth={1.8} aria-hidden="true" />
          </span>
          <h2 className="font-heading text-[1rem] font-bold text-ink-900">
            Legal documents
          </h2>
        </div>

        <ul className="mt-4 space-y-2">
          {[
            { label: "Privacy Policy", href: "/privacy-policy" },
            { label: "Terms and Conditions", href: "/terms-and-conditions" },
            { label: "Cancellation Policy", href: "/cancellation-policy" },
            { label: "Refund Policy", href: "/refund-policy" },
          ].map((doc) => (
            <li key={doc.href}>
              <a
                href={doc.href}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-2 text-[0.875rem] font-medium text-brand-700 transition-colors duration-150 hover:text-brand-800"
              >
                {doc.label}
                <Badge variant="outline" size="sm">
                  Public
                </Badge>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
