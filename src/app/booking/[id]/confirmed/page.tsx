import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  MapPin,
  Phone,
  Receipt,
} from "lucide-react";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Button } from "@/components/ui/button";
import {
  BookingStatusBadge,
  PaymentStatusBadge,
} from "@/components/ui/status";
import { BOOKING_STATUS_LABELS } from "@/lib/booking-machine";
import { formatDateTime, formatINR } from "@/lib/utils";
import {
  getBookingDetail,
  getPlatformConfig,
  getServiceLocations,
} from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Booking received",
  robots: { index: false, follow: false },
};

function scheduleDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${date}T00:00:00`));
}

function slotLabel(time: string) {
  const [hourString, minute] = time.split(":");
  const hour = Number(hourString);
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${minute} ${suffix}`;
}

export default async function BookingConfirmedPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [booking, locations, config] = await Promise.all([
    getBookingDetail(id),
    getServiceLocations(),
    getPlatformConfig(),
  ]);

  if (!booking) notFound();

  return (
    <>
      <SiteHeader locations={locations} />

      <main className="flex-1 bg-canvas-2">
        <div className="container-page max-w-4xl py-10 lg:py-14">
          <section className="rounded-[var(--radius-lg)] border border-line bg-white p-6 sm:p-8">
            <div className="flex items-start gap-4">
              <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-success-50 text-success-600">
                <CheckCircle2 className="size-6" strokeWidth={1.8} aria-hidden="true" />
              </span>
              <div>
                <p className="eyebrow">Booking received</p>
                <h1 className="mt-1 font-heading text-[1.625rem] font-extrabold tracking-[-0.025em] text-ink-900 sm:text-[2rem]">
                  Thank you, {booking.addressSnapshot.contactName}
                </h1>
                <p className="mt-2 max-w-xl text-[0.9375rem] leading-relaxed text-ink-500">
                  Your booking reference is{" "}
                  <strong className="font-semibold text-ink-900">
                    {booking.reference}
                  </strong>
                  . Keep it for support or reschedule requests.
                </p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2">
              <BookingStatusBadge status={booking.status} />
              <PaymentStatusBadge status={booking.paymentStatus} />
            </div>

            <dl className="mt-7 grid gap-px overflow-hidden rounded-[var(--radius-md)] border border-line bg-line sm:grid-cols-2">
              <Detail icon={<CalendarDays />} label="Service date" value={scheduleDate(booking.scheduledDate)} />
              <Detail icon={<Clock3 />} label="Time slot" value={slotLabel(booking.scheduledSlot)} />
              <Detail
                icon={<MapPin />}
                label="Service address"
                value={`${booking.addressSnapshot.line1}, ${booking.addressSnapshot.city} ${booking.addressSnapshot.pinCode}`}
              />
              <Detail
                icon={<Phone />}
                label="Contact"
                value={`${booking.addressSnapshot.contactName} · ${booking.addressSnapshot.contactPhone}`}
              />
            </dl>
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
            <section className="rounded-[var(--radius-lg)] border border-line bg-white p-6">
              <h2 className="font-heading text-[1.0625rem] font-bold text-ink-900">
                Services booked
              </h2>
              <ul className="mt-4 divide-y divide-line">
                {booking.items.map((item) => (
                  <li key={item.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[0.9375rem] font-semibold text-ink-900">
                          {item.serviceName}
                        </p>
                        {item.addons.length ? (
                          <p className="mt-1 text-[0.8125rem] text-ink-500">
                            Add-ons: {item.addons.map((addon) => addon.name).join(", ")}
                          </p>
                        ) : null}
                      </div>
                      <span className="shrink-0 text-[0.875rem] font-semibold text-ink-900 tabular">
                        {formatINR(item.lineTotalMinor)}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>

              <h2 className="mt-7 font-heading text-[1.0625rem] font-bold text-ink-900">
                Status history
              </h2>
              <ol className="mt-4 space-y-4">
                {booking.timeline.map((entry) => (
                  <li key={entry.id} className="flex gap-3">
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-500" aria-hidden="true" />
                    <div>
                      <p className="text-[0.875rem] font-semibold text-ink-900">
                        {BOOKING_STATUS_LABELS[entry.toStatus]}
                      </p>
                      <p className="text-[0.75rem] text-ink-400">
                        {formatDateTime(entry.createdAt)}
                        {entry.note ? ` · ${entry.note}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            <aside className="space-y-6">
              <section className="rounded-[var(--radius-lg)] border border-line bg-white p-5">
                <h2 className="flex items-center gap-2 font-heading text-[0.9375rem] font-bold text-ink-900">
                  <Receipt className="size-4 text-brand-600" strokeWidth={1.8} aria-hidden="true" />
                  Payment summary
                </h2>
                <dl className="mt-4 space-y-2 text-[0.875rem]">
                  <PriceRow label="Services" value={booking.subtotalMinor} />
                  {booking.addonsTotalMinor > 0 ? (
                    <PriceRow label="Add-ons" value={booking.addonsTotalMinor} />
                  ) : null}
                  {booking.discountMinor > 0 ? (
                    <div className="flex justify-between gap-3">
                      <dt className="text-ink-500">Discount</dt>
                      <dd className="font-medium text-success-600 tabular">
                        &minus;{formatINR(booking.discountMinor)}
                      </dd>
                    </div>
                  ) : null}
                  <PriceRow label="GST" value={booking.taxMinor} />
                  <div className="flex justify-between gap-3 border-t border-line pt-2.5">
                    <dt className="font-semibold text-ink-900">Total</dt>
                    <dd className="font-heading text-[1.0625rem] font-bold text-ink-900 tabular">
                      {formatINR(booking.totalMinor)}
                    </dd>
                  </div>
                </dl>
                <p className="mt-4 border-t border-line pt-3 text-[0.75rem] leading-relaxed text-ink-500">
                  {booking.paymentMethod === "cash_after_service"
                    ? "Pay in cash after the service is completed. No online payment has been captured."
                    : booking.paymentStatus === "paid"
                      ? "Payment has been recorded against this booking."
                      : "Online payment is pending. No payment has been captured yet."}
                </p>
              </section>

              <div className="space-y-2">
                <Link href="/services" className="block">
                  <Button className="w-full">Book another service</Button>
                </Link>
                <Link href="/" className="block">
                  <Button variant="secondary" className="w-full">
                    Back to home
                  </Button>
                </Link>
              </div>
            </aside>
          </div>

          <p className="mt-6 text-center text-[0.8125rem] leading-relaxed text-ink-500">
            Need help? Call {config.supportPhone} or email {config.supportEmail} and
            quote booking reference {booking.reference}.
          </p>
        </div>
      </main>

      <SiteFooter config={config} locations={locations} />
    </>
  );
}

function Detail({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-3 bg-white p-4">
      <span className="mt-0.5 text-brand-600 [&_svg]:size-[1.125rem]" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0">
        <dt className="text-[0.6875rem] font-bold uppercase tracking-[0.1em] text-ink-400">
          {label}
        </dt>
        <dd className="mt-1 text-[0.875rem] font-medium leading-relaxed text-ink-900">
          {value}
        </dd>
      </div>
    </div>
  );
}

function PriceRow({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-ink-500">{label}</dt>
      <dd className="font-medium text-ink-900 tabular">{formatINR(value)}</dd>
    </div>
  );
}
