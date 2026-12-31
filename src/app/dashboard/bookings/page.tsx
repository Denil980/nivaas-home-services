import type { Metadata } from "next";
import Link from "next/link";
import { desc, eq } from "drizzle-orm";
import { Bell, Calendar, HelpCircle } from "lucide-react";
import { InfoPageShell } from "@/components/layout/info-page-shell";
import { Button } from "@/components/ui/button";
import { BookingStatusBadge, PaymentStatusBadge } from "@/components/ui/status";
import { db } from "@/db";
import { bookings, customers, notifications } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";
import { formatDate, formatINR } from "@/lib/utils";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Bookings",
  description: "Track, reschedule, or manage your Nivaas home service bookings.",
};

export default async function DashboardBookingsPage() {
  const session = await getCurrentSession();

  const [userBookings, userNotifications] = session
    ? await Promise.all([
        db
          .select({
            id: bookings.id,
            reference: bookings.reference,
            scheduledDate: bookings.scheduledDate,
            scheduledSlot: bookings.scheduledSlot,
            status: bookings.status,
            cancellationReason: bookings.cancellationReason,
            paymentStatus: bookings.paymentStatus,
            totalMinor: bookings.totalMinor,
            city: bookings.addressSnapshot,
          })
          .from(bookings)
          .innerJoin(customers, eq(bookings.customerId, customers.id))
          .where(eq(customers.profileId, session.userId))
          .orderBy(desc(bookings.createdAt))
          .limit(20),
        db
          .select({
            id: notifications.id,
            title: notifications.title,
            body: notifications.body,
            actionUrl: notifications.actionUrl,
            isRead: notifications.isRead,
            createdAt: notifications.createdAt,
          })
          .from(notifications)
          .where(eq(notifications.profileId, session.userId))
          .orderBy(desc(notifications.createdAt))
          .limit(5),
      ])
    : [[], []];

  return (
    <InfoPageShell
      eyebrow="Customer Dashboard"
      title="Your Bookings"
      description={
        session
          ? `Signed in as ${session.fullName}. View your scheduled visits and confirmations below.`
          : "Sign in to view your saved bookings, or browse services to schedule a new visit."
      }
    >
      {userNotifications.length > 0 ? (
        <div className="mb-6 rounded-[var(--radius-lg)] border border-brand-200 bg-brand-50/70 p-4 sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Bell className="size-4 text-brand-700" aria-hidden="true" />
            <h2 className="font-heading text-[0.9375rem] font-bold text-brand-900">
              Booking Updates & Notifications
            </h2>
          </div>
          <div className="space-y-2">
            {userNotifications.map((n) => (
              <div
                key={n.id}
                className="flex flex-col justify-between gap-2 rounded-[var(--radius-md)] border border-brand-200/70 bg-white px-4 py-3 sm:flex-row sm:items-center"
              >
                <div>
                  <p className="text-[0.875rem] font-semibold text-ink-900">
                    {n.title}
                  </p>
                  <p className="text-[0.8125rem] text-ink-600">{n.body}</p>
                </div>
                {n.actionUrl ? (
                  <Link
                    href={n.actionUrl}
                    className="shrink-0 text-[0.8125rem] font-semibold text-brand-700 hover:underline"
                  >
                    View booking &rarr;
                  </Link>
                ) : null}
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {userBookings.length > 0 ? (
        <div className="space-y-4">
          {userBookings.map((b) => (
            <div
              key={b.id}
              className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-line bg-white p-5 sm:flex-row sm:items-center"
            >
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-heading text-[1rem] font-semibold text-ink-900">
                    {b.reference}
                  </span>
                  <BookingStatusBadge status={b.status} />
                  <PaymentStatusBadge status={b.paymentStatus} />
                </div>
                <p className="text-[0.875rem] text-ink-600">
                  {formatDate(b.scheduledDate)} · {b.scheduledSlot} ·{" "}
                  {b.city?.city ?? "India"}
                </p>
                {b.status === "cancelled" && b.cancellationReason ? (
                  <p className="text-[0.8125rem] text-danger-700">
                    Reason: {b.cancellationReason}
                  </p>
                ) : null}
              </div>
              <div className="flex items-center gap-4">
                <span className="font-heading text-[1.0625rem] font-semibold text-ink-900">
                  {formatINR(b.totalMinor)}
                </span>
                <Button variant="secondary" asChild>
                  <Link href={`/booking/${b.id}/confirmed`}>View details</Link>
                </Button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="rounded-[var(--radius-lg)] border border-line bg-white p-8 text-center">
          <Calendar className="mx-auto size-10 text-brand-700" strokeWidth={1.6} />
          <h2 className="mt-4 font-heading text-[1.25rem] font-semibold text-ink-900">
            {session
              ? "No bookings found for this account"
              : "Sign in or book a service"}
          </h2>
          <p className="mx-auto mt-2 max-w-md text-[0.9375rem] leading-relaxed text-ink-600">
            {session
              ? "Schedule a home service and it will appear here right away."
              : "Sign in with your customer email or phone to view past bookings, or book directly as a guest."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {!session ? (
              <Button asChild>
                <Link href="/login">Sign in</Link>
              </Button>
            ) : null}
            <Button variant={session ? "primary" : "secondary"} asChild>
              <Link href="/services">Browse services</Link>
            </Button>
            <Button variant="secondary" asChild>
              <Link href="/help">
                <HelpCircle className="size-4" />
                Booking help
              </Link>
            </Button>
          </div>
        </div>
      )}
    </InfoPageShell>
  );
}
