import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { desc, eq } from "drizzle-orm";
import { CustomerProfileDashboard } from "@/components/customer/customer-profile-dashboard";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { db } from "@/db";
import { bookings, customers, notifications, profiles, refunds } from "@/db/schema";
import { getCurrentSession } from "@/lib/auth";
import { getPlatformConfig, getServiceLocations } from "@/server/services-repo";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Profile",
  description:
    "Manage your Nivaas profile settings, bookings, refunds, and support.",
};

export default async function CustomerProfilePage() {
  const session = await getCurrentSession();
  if (!session) {
    redirect("/login");
  }

  const [[profile], bookingRows, refundRows, notificationRows, config, locations] = await Promise.all([
    db
      .select({
        id: profiles.id,
        fullName: profiles.fullName,
        email: profiles.email,
        phone: profiles.phone,
        avatarUrl: profiles.avatarUrl,
        passwordHash: profiles.passwordHash,
      })
      .from(profiles)
      .where(eq(profiles.id, session.userId))
      .limit(1),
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
        addressSnapshot: bookings.addressSnapshot,
      })
      .from(bookings)
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(customers.profileId, session.userId))
      .orderBy(desc(bookings.createdAt))
      .limit(50),
    db
      .select({
        id: refunds.id,
        bookingId: refunds.bookingId,
        reference: bookings.reference,
        amountMinor: refunds.amountMinor,
        status: refunds.status,
        reason: refunds.reason,
        createdAt: refunds.createdAt,
      })
      .from(refunds)
      .innerJoin(bookings, eq(refunds.bookingId, bookings.id))
      .innerJoin(customers, eq(bookings.customerId, customers.id))
      .where(eq(customers.profileId, session.userId))
      .orderBy(desc(refunds.createdAt))
      .limit(50),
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
      .limit(10),
    getPlatformConfig(),
    getServiceLocations(),
  ]);

  if (!profile) {
    redirect("/login");
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <SiteHeader locations={locations} />
      <main className="flex-1 py-8 sm:py-10">
        <div className="mx-auto w-full max-w-[1440px] px-5 md:px-8 xl:px-12 space-y-6">
          <nav aria-label="Breadcrumb" className="text-[0.8125rem] text-ink-500">
            <Link href="/" className="hover:text-brand-700">
              Home
            </Link>
            <span className="mx-2 text-ink-300">/</span>
            <span className="text-ink-800">{profile.fullName}</span>
          </nav>

          <CustomerProfileDashboard
            initialProfile={{
              id: profile.id,
              fullName: profile.fullName,
              email: profile.email,
              phone: profile.phone,
              avatarUrl: profile.avatarUrl,
              hasPassword: Boolean(profile.passwordHash),
            }}
            bookings={bookingRows.map((b) => ({
              id: b.id,
              reference: b.reference,
              scheduledDate: b.scheduledDate,
              scheduledSlot: b.scheduledSlot,
              status: b.status,
              cancellationReason: b.cancellationReason,
              paymentStatus: b.paymentStatus,
              totalMinor: b.totalMinor,
              city: b.addressSnapshot?.city ?? "India",
            }))}
            refunds={refundRows.map((r) => ({
              id: r.id,
              bookingId: r.bookingId,
              reference: r.reference,
              amountMinor: r.amountMinor,
              status: r.status,
              reason: r.reason,
              createdAt: r.createdAt.toISOString(),
            }))}
            notifications={notificationRows.map((n) => ({
              id: n.id,
              title: n.title,
              body: n.body,
              actionUrl: n.actionUrl,
              isRead: n.isRead,
              createdAt: n.createdAt.toISOString(),
            }))}
            supportPhone={config.supportPhone}
            supportEmail={config.supportEmail}
          />
        </div>
      </main>
      <SiteFooter config={config} locations={locations} />
    </div>
  );
}
